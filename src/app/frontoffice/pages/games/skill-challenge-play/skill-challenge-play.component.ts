import {
  Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone
} from '@angular/core';
import { Router } from '@angular/router';
import {
  SkillChallengeService, SkillChallenge, ChallengeAttempt
} from '../../../../shared/services/skill-challenge.service';
import { AuthService } from '../../../../auth/services/auth.service';
import {
  SkillAiService, SkillPrediction, SkillAnalysis
} from '../../../../shared/services/skill-ai.service';

export type Phase = 'intro' | 'countdown' | 'aiming' | 'shooting' | 'result' | 'done';
export type KeeperSide = 'left' | 'center' | 'right';

const ZONE_COL: KeeperSide[] = ['left', 'center', 'right', 'left', 'center', 'right'];
const ZONE_NAMES = ['Top Left', 'Top Center', 'Top Right', 'Bot Left', 'Bot Center', 'Bot Right'];
const HISTORY_KEY = 'skill_shot_history';
const MAX_HISTORY = 60;

@Component({
  selector: 'app-skill-challenge-play',
  templateUrl: './skill-challenge-play.component.html',
  styleUrls: ['./skill-challenge-play.component.css']
})
export class SkillChallengePlayComponent implements OnInit, OnDestroy {

  @ViewChild('sceneEl')    sceneElRef?:  ElementRef<HTMLElement>;
  @ViewChild('ballEl')     ballElRef?:   ElementRef<HTMLElement>;
  @ViewChild('handVideoEl') handVideoRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('handCanvasEl') handCanvasRef?: ElementRef<HTMLCanvasElement>;

  challenge: SkillChallenge | null = null;

  // ── Core game ────────────────────────────────────────────────────────────
  // Use a setter so we can re-attach the webcam stream whenever the video
  // element is re-rendered (phase change swaps DOM sections).
  private _phase: Phase = 'intro';
  get phase(): Phase { return this._phase; }
  set phase(v: Phase) {
    this._phase = v;
    // After Angular renders the new DOM, re-attach stream to the video element
    if (this.handMode && this.webcamStream) {
      setTimeout(() => {
        const vid = this.handVideoRef?.nativeElement;
        if (vid && vid.srcObject !== this.webcamStream) {
          vid.srcObject = this.webcamStream!;
        }
      }, 60);
    }
  }
  totalShots = 5;
  currentShot = 0;
  score = 0;
  results: boolean[] = [];

  countdown = 3;
  private countdownTimer: any;

  shotZone: number | null = null;
  shotCol:  KeeperSide | null = null;
  keeperSide: KeeperSide = 'center';
  keeperIdle  = true;
  lastGoal    = false;
  showBall    = false;
  ballZone: number | null = null;
  aiBallZone: number | null = null;
  hoverZone:  number | null = null;

  private resultTimer: any;
  readonly zones = [0, 1, 2, 3, 4, 5];

  // ── Post-game ─────────────────────────────────────────────────────────────
  submitting = false;
  submitted  = false;
  submitError: string | null = null;
  leaderboard: ChallengeAttempt[] = [];
  leaderboardLoading = false;

  // ── AI Mode ───────────────────────────────────────────────────────────────
  aiMode = false;
  aiPrediction: SkillPrediction | null = null;
  aiAnalysis:   SkillAnalysis   | null = null;
  aiLoading = false;
  shotHistory: number[] = [];

  // ── Hand / Gesture Mode (MediaPipe Hands) ─────────────────────────────────
  handMode    = false;
  handReady   = false;
  handDetected = false;
  handError:  string | null = null;
  targetZone: number | null = null;   // zone currently aimed at
  targetProgress = 0;                 // 0–100 hold progress

  private readonly HAND_HOLD_MS = 1400;
  private handHoldStart: number | null = null;
  private handsDetector: any = null;
  private handAnimFrame: any = null;
  private handDisplayCtx: CanvasRenderingContext2D | null = null;
  private webcamStream: MediaStream | null = null;

  // ── Ball animation ────────────────────────────────────────────────────────
  ballFlying = false;
  ballTX = 0;  // pixels, set dynamically from DOM
  ballTY = 0;

  // ── Visual FX ─────────────────────────────────────────────────────────────
  goalFlash = false;
  saveFlash = false;

  // ── Web Audio ─────────────────────────────────────────────────────────────
  private audioCtx: AudioContext | null = null;

  constructor(
    private router: Router,
    private svc: SkillChallengeService,
    public auth: AuthService,
    private aiSvc: SkillAiService,
    private ngZone: NgZone
  ) {
    const nav = this.router.getCurrentNavigation();
    const state = nav?.extras?.state as { challenge?: SkillChallenge } | undefined;
    if (state?.challenge) {
      this.challenge = state.challenge;
      this.totalShots = Math.max(1, Math.floor(state.challenge.maxScore / 20));
    }
    this.shotHistory = this.loadHistory();
  }

  ngOnInit(): void {
    if (!this.challenge) this.router.navigate(['/games/skill-challenges']);
  }

  ngOnDestroy(): void {
    clearTimeout(this.resultTimer);
    clearInterval(this.countdownTimer);
    this.stopHandMode();
    this.audioCtx?.close();
  }

  // ── AI mode ───────────────────────────────────────────────────────────────

  toggleAiMode(): void {
    this.aiMode = !this.aiMode;
    if (this.aiMode && this.shotHistory.length > 0) this.refreshPrediction();
  }

  private refreshPrediction(): void {
    this.aiLoading = true;
    this.aiSvc.predict(this.shotHistory).subscribe(p => {
      this.aiPrediction = p;
      this.aiLoading = false;
    });
  }

  // ── Hand / Gesture mode ───────────────────────────────────────────────────

  toggleHandMode(): void {
    if (this.handMode) { this.handMode = false; this.stopHandMode(); }
    else this.startHandMode();
  }

  private loadHandsLib(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).Hands) { resolve(); return; }
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js';
      s.crossOrigin = 'anonymous';
      s.onload  = () => resolve();
      s.onerror = () => reject(new Error('MediaPipe load failed'));
      document.head.appendChild(s);
    });
  }

  private async startHandMode(): Promise<void> {
    this.handError = null;
    try {
      await this.loadHandsLib();
      this.webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' }
      });
      this.handMode = true;
      setTimeout(() => this.initHandDetector(), 120);
    } catch (e: any) {
      this.handError = e?.message?.includes('MediaPipe')
        ? 'Hand-detection library failed to load.'
        : 'Camera access denied or unavailable.';
      this.handMode = false;
    }
  }

  private initHandDetector(): void {
    const video  = this.handVideoRef?.nativeElement;
    const canvas = this.handCanvasRef?.nativeElement;
    if (!video || !canvas) return;

    video.srcObject = this.webcamStream!;
    canvas.width  = 320;
    canvas.height = 240;
    this.handDisplayCtx = canvas.getContext('2d')!;

    const Hands = (window as any).Hands;
    this.handsDetector = new Hands({
      locateFile: (f: string) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
    });
    this.handsDetector.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.5
    });
    this.handsDetector.onResults((r: any) => this.onHandResults(r));

    video.onloadeddata = () => {
      this.handReady = true;
      this.runHandLoop();
    };
  }

  private runHandLoop(): void {
    const video = this.handVideoRef?.nativeElement;
    if (!video || !this.handMode || !this.handsDetector) return;
    this.handsDetector.send({ image: video })
      .catch(() => {})
      .finally(() => {
        this.handAnimFrame = requestAnimationFrame(() => this.runHandLoop());
      });
  }

  private onHandResults(results: any): void {
    const canvas = this.handCanvasRef?.nativeElement;
    const ctx    = this.handDisplayCtx;
    const video  = this.handVideoRef?.nativeElement;
    if (!canvas || !ctx || !video) return;

    // Draw mirrored video frame onto display canvas
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
    ctx.restore();

    const landmarks = results.multiHandLandmarks?.[0];
    if (!landmarks) {
      this.ngZone.run(() => {
        this.handDetected  = false;
        this.targetZone    = null;
        this.targetProgress = 0;
        this.handHoldStart = null;
      });
      return;
    }

    // Draw skeleton over the mirrored frame
    this.drawHandSkeleton(ctx, landmarks, canvas.width, canvas.height);

    // Index finger tip = landmark 8
    const tip   = landmarks[8];
    const dispX = 1 - tip.x;   // flip for mirrored display: player left = left
    const dispY = tip.y;

    const col  = dispX < 1 / 3 ? 0 : dispX < 2 / 3 ? 1 : 2;
    const row  = dispY < 0.5   ? 0 : 1;
    const zone = row * 3 + col;

    this.ngZone.run(() => {
      this.handDetected = true;
      if (zone !== this.targetZone) {
        this.targetZone     = zone;
        this.handHoldStart  = Date.now();
        this.targetProgress = 0;
      } else if (this.phase === 'aiming') {
        const held = Date.now() - (this.handHoldStart ?? Date.now());
        this.targetProgress = Math.min(100, (held / this.HAND_HOLD_MS) * 100);
        if (held >= this.HAND_HOLD_MS) this.fireHandShot(zone);
      }
    });
  }

  private drawHandSkeleton(
    ctx: CanvasRenderingContext2D,
    lms: any[], w: number, h: number
  ): void {
    const CONNECTIONS = [
      [0,1],[1,2],[2,3],[3,4],
      [0,5],[5,6],[6,7],[7,8],
      [0,9],[9,10],[10,11],[11,12],
      [0,13],[13,14],[14,15],[15,16],
      [0,17],[17,18],[18,19],[19,20],
      [5,9],[9,13],[13,17]
    ];
    ctx.strokeStyle = 'rgba(16,185,129,0.85)';
    ctx.lineWidth   = 2;
    for (const [a, b] of CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo((1 - lms[a].x) * w, lms[a].y * h);
      ctx.lineTo((1 - lms[b].x) * w, lms[b].y * h);
      ctx.stroke();
    }
    lms.forEach((lm: any, i: number) => {
      const x = (1 - lm.x) * w, y = lm.y * h;
      ctx.fillStyle = i === 8 ? '#ef4444' : '#6ee7b7';
      ctx.beginPath();
      ctx.arc(x, y, i === 8 ? 7 : 3, 0, Math.PI * 2);
      ctx.fill();
    });
    // Draw zone grid overlay on camera
    this.drawCameraZoneGrid(ctx, w, h);
  }

  private drawCameraZoneGrid(
    ctx: CanvasRenderingContext2D, w: number, h: number
  ): void {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth   = 1;
    ctx.setLineDash([4, 4]);
    // 3 vertical columns
    ctx.beginPath();
    ctx.moveTo(w / 3, 0); ctx.lineTo(w / 3, h);
    ctx.moveTo(2 * w / 3, 0); ctx.lineTo(2 * w / 3, h);
    // 2 rows
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private fireHandShot(zone: number): void {
    if (this.phase !== 'aiming') return;
    this.targetZone     = null;
    this.targetProgress = 0;
    this.handHoldStart  = null;
    if (this.isGoalkeeper) this.dive(zone);
    else                   this.shoot(zone);
  }

  private stopHandMode(): void {
    if (this.handAnimFrame) { cancelAnimationFrame(this.handAnimFrame); this.handAnimFrame = null; }
    if (this.webcamStream)  { this.webcamStream.getTracks().forEach(t => t.stop()); this.webcamStream = null; }
    this.handReady    = false;
    this.handDetected = false;
    this.targetZone   = null;
    this.targetProgress = 0;
    this.handsDetector  = null;
  }

  // ── Ball animation (dynamic DOM position calculation) ─────────────────────

  private flyBall(zone: number): void {
    const scene = this.sceneElRef?.nativeElement;
    const ball  = this.ballElRef?.nativeElement;

    if (scene && ball) {
      const sR = scene.getBoundingClientRect();
      const bR = ball.getBoundingClientRect();
      const ballCX = bR.left + bR.width  / 2;
      const ballCY = bR.top  + bR.height / 2;

      // Goal occupies 8%–92% width, 0–72% height of scene
      const gL = sR.left + sR.width * 0.08;
      const gW = sR.width  * 0.84;
      const gT = sR.top;
      const gH = sR.height * 0.72;

      const col = zone % 3;
      const row = Math.floor(zone / 3);
      const zX  = gL + (col + 0.5) * (gW / 3);
      const zY  = gT + (row + 0.5) * (gH / 2);

      this.ballTX = Math.round(zX - ballCX);
      this.ballTY = Math.round(zY - ballCY);
    } else {
      // Fallback values (600×480 scene estimate)
      const offsets: [number, number][] = [
        [-168, -310], [0, -324], [168, -310],
        [-168, -150], [0, -162], [168, -150]
      ];
      [this.ballTX, this.ballTY] = offsets[zone] ?? [0, -200];
    }

    this.ballFlying = true;
  }

  // ── Start / Countdown ─────────────────────────────────────────────────────

  startGame(): void {
    this.currentShot = 0;
    this.score       = 0;
    this.results     = [];
    this.aiAnalysis  = null;
    this.beginCountdown();
  }

  private beginCountdown(): void {
    this.countdown = 3;
    this.phase = 'countdown';
    this.countdownTimer = setInterval(() => {
      this.countdown--;
      if (this.countdown <= 0) {
        clearInterval(this.countdownTimer);
        this.playGoTick();
        this.beginShot();
      } else {
        this.playCountdownTick();
      }
    }, 700);
  }

  get isGoalkeeper(): boolean { return this.challenge?.gameType === 'GOALKEEPER'; }

  private beginShot(): void {
    this.shotZone      = null;
    this.shotCol       = null;
    this.showBall      = false;
    this.ballZone      = null;
    this.aiBallZone    = null;
    this.keeperIdle    = true;
    this.targetZone    = null;
    this.targetProgress = 0;
    this.handHoldStart = null;
    this.ballFlying    = false;
    this.goalFlash     = false;
    this.saveFlash     = false;

    if (this.isGoalkeeper) this.aiBallZone = this.pickAiStrikerZone();
    else                   this.keeperSide = this.pickKeeperSide();

    this.phase = 'aiming';
  }

  private pickKeeperSide(): KeeperSide {
    const sides: KeeperSide[] = ['left', 'center', 'right'];
    if (!this.aiMode || !this.aiPrediction) return sides[Math.floor(Math.random() * 3)];
    const influence = Math.min(0.85, this.aiPrediction.confidence * (0.5 + this.shotHistory.length * 0.02));
    if (Math.random() < influence) return ZONE_COL[this.aiPrediction.predicted_zone];
    return sides[Math.floor(Math.random() * 3)];
  }

  private pickAiStrikerZone(): number {
    if (!this.aiMode || !this.aiPrediction) return Math.floor(Math.random() * 6);
    const inv  = this.aiPrediction.zone_probabilities.map(p => 1 - p);
    const sum  = inv.reduce((a, b) => a + b, 0) || 1;
    const norm = inv.map(v => v / sum);
    let rand = Math.random(), acc = 0;
    for (let z = 0; z < 6; z++) { acc += norm[z]; if (rand < acc) return z; }
    return 5;
  }

  // ── Penalty shot ──────────────────────────────────────────────────────────

  shoot(zone: number): void {
    if (this.phase !== 'aiming' || this.isGoalkeeper) return;

    this.playKickSound();

    this.shotZone  = zone;
    this.shotCol   = ZONE_COL[zone];
    this.keeperIdle = false;
    this.lastGoal  = this.shotCol !== this.keeperSide;
    this.phase     = 'shooting';

    this.flyBall(zone);
    setTimeout(() => { this.showBall = true; this.ballZone = zone; }, 420);
    setTimeout(() => {
      if (this.lastGoal) { this.goalFlash = true; this.playGoalSound(); setTimeout(() => this.goalFlash = false, 700); }
      else               { this.saveFlash = true; this.playSaveSound(); setTimeout(() => this.saveFlash = false, 600); }
    }, 680);
    this.resultTimer = setTimeout(() => this.resolveShot(), 1300);
  }

  // ── Goalkeeper dive ───────────────────────────────────────────────────────

  dive(zone: number): void {
    if (this.phase !== 'aiming' || !this.isGoalkeeper) return;

    this.shotZone   = zone;
    this.shotCol    = ZONE_COL[zone];
    this.keeperSide = this.shotCol;
    this.keeperIdle  = false;
    this.lastGoal   = this.shotCol === ZONE_COL[this.aiBallZone!];
    this.phase      = 'shooting';

    this.flyBall(this.aiBallZone!);
    setTimeout(() => { this.showBall = true; this.ballZone = this.aiBallZone; }, 420);
    setTimeout(() => {
      if (this.lastGoal) { this.goalFlash = true; this.playGoalSound(); setTimeout(() => this.goalFlash = false, 700); }
      else               { this.saveFlash = true; this.playSaveSound(); setTimeout(() => this.saveFlash = false, 600); }
    }, 680);
    this.resultTimer = setTimeout(() => this.resolveShot(), 1300);
  }

  // ── Resolution ────────────────────────────────────────────────────────────

  private resolveShot(): void {
    const zone = this.isGoalkeeper ? this.aiBallZone! : this.shotZone!;
    this.recordShot(zone);
    this.results.push(this.lastGoal);
    this.currentShot++;
    this.phase = 'result';

    if (this.lastGoal) {
      this.score += 20;
      this.resultTimer = setTimeout(() => {
        if (this.currentShot >= this.totalShots) this.finishGame();
        else this.beginShot();
      }, 1500);
    } else {
      this.resultTimer = setTimeout(() => this.finishGame(), 1600);
    }
  }

  private recordShot(zone: number): void {
    this.shotHistory.push(zone);
    if (this.shotHistory.length > MAX_HISTORY) this.shotHistory = this.shotHistory.slice(-MAX_HISTORY);
    this.saveHistory();
    if (this.aiMode) this.refreshPrediction();
  }

  private finishGame(): void {
    this.phase = 'done';
    this.submitScore();
    if (this.aiMode) this.aiSvc.analyze(this.shotHistory).subscribe(a => this.aiAnalysis = a);
  }

  // ── Post-game ─────────────────────────────────────────────────────────────

  private submitScore(): void {
    const userId = this.auth.session?.userId;
    if (!userId || !this.challenge) return;
    this.submitting = true;
    this.svc.submitAttempt(this.challenge.id, userId, this.score).subscribe({
      next:  () => { this.submitting = false; this.submitted = true; this.loadLeaderboard(); },
      error: () => { this.submitting = false; this.submitError = 'Could not save score.'; this.loadLeaderboard(); }
    });
  }

  private loadLeaderboard(): void {
    if (!this.challenge) return;
    this.leaderboardLoading = true;
    this.svc.getLeaderboard(this.challenge.id).subscribe({
      next:  d => { this.leaderboard = d; this.leaderboardLoading = false; },
      error: () => this.leaderboardLoading = false
    });
  }

  playAgain(): void {
    this.phase = 'intro';
    this.submitted = false; this.submitError = null;
    this.leaderboard = []; this.aiAnalysis = null;
  }

  goBack(): void { this.router.navigate(['/games/skill-challenges']); }

  // ── localStorage ──────────────────────────────────────────────────────────

  private loadHistory(): number[] {
    try { const r = localStorage.getItem(HISTORY_KEY); return r ? JSON.parse(r) : []; }
    catch { return []; }
  }
  private saveHistory(): void {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(this.shotHistory)); } catch {}
  }
  clearHistory(): void {
    this.shotHistory = []; this.aiPrediction = null;
    localStorage.removeItem(HISTORY_KEY);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  isBallZone(z: number): boolean { return this.showBall && this.ballZone === z; }
  isTopRow(z: number):   boolean { return z < 3; }
  zoneName(z: number):   string  { return ZONE_NAMES[z]; }

  keeperClass(): string {
    if (this.phase === 'aiming') return 'keeper-idle';
    if (this.phase === 'shooting' || this.phase === 'result') return `keeper-dive-${this.keeperSide}`;
    return '';
  }

  zoneGoalState(z: number): boolean {
    return (this.phase === 'shooting' || this.phase === 'result')
      && this.showBall && this.ballZone === z && this.lastGoal;
  }
  zoneSavedState(z: number): boolean {
    return (this.phase === 'shooting' || this.phase === 'result')
      && this.showBall && this.ballZone === z && !this.lastGoal;
  }

  get scorePercent(): number {
    return this.challenge ? Math.round((this.score / this.challenge.maxScore) * 100) : 0;
  }
  get myRank(): number {
    const uid = this.auth.session?.userId;
    if (!uid) return 0;
    const i = this.leaderboard.findIndex(e => e.userId === uid);
    return i >= 0 ? i + 1 : 0;
  }

  get aiDiffColor(): string {
    if (!this.aiPrediction) return '#94a3b8';
    return this.aiPrediction.confidence >= 0.45 ? '#ef4444'
         : this.aiPrediction.confidence >= 0.28 ? '#f59e0b'
         : '#10b981';
  }
  get aiConfPct(): number { return Math.round((this.aiPrediction?.confidence ?? 0) * 100); }

  zoneBarWidth(z: number): number {
    if (!this.aiAnalysis) return 0;
    const f = this.aiAnalysis.zone_frequencies;
    const t = Object.values(f).reduce((s, v) => s + v, 0) || 1;
    return Math.round(((f[String(z)] ?? 0) / t) * 100);
  }

  get handZoneName(): string { return this.targetZone !== null ? ZONE_NAMES[this.targetZone] : ''; }
  readonly zoneAbbr = ['TL', 'TC', 'TR', 'BL', 'BC', 'BR'];

  get isGamePhase(): boolean {
    return this._phase === 'aiming' || this._phase === 'shooting' || this._phase === 'result';
  }

  holdRingOffset(): number {
    const r = 38;
    const circ = 2 * Math.PI * r;
    return circ * (1 - this.targetProgress / 100);
  }

  // ── Web Audio Engine ──────────────────────────────────────────────────────

  private getAudioCtx(): AudioContext {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioCtx();
    }
    return this.audioCtx;
  }

  private playKickSound(): void {
    try {
      const ctx = this.getAudioCtx();
      const now = ctx.currentTime;

      // Noise burst (0.08s)
      const bufSize = Math.floor(ctx.sampleRate * 0.08);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.5, now);
      noiseGain.gain.linearRampToValueAtTime(0, now + 0.08);
      noise.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);

      // Sine oscillator 200→50 Hz (0.12s)
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(50, now + 0.12);
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.5, now);
      oscGain.gain.linearRampToValueAtTime(0, now + 0.12);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {}
  }

  private playGoalSound(): void {
    try {
      const ctx = this.getAudioCtx();
      const now = ctx.currentTime;
      const notes = [523, 659, 784, 1047];

      // Ascending fanfare: 4 notes, each 0.35s, 0.12s apart
      notes.forEach((freq, i) => {
        const t = now + i * 0.12;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.3, t);
        g.gain.linearRampToValueAtTime(0, t + 0.35);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.35);
      });

      // Crowd-cheer: brown noise 0.7s, gain ramp 0→0.15→0
      const crowdBufSize = Math.floor(ctx.sampleRate * 0.7);
      const crowdBuf = ctx.createBuffer(1, crowdBufSize, ctx.sampleRate);
      const crowdData = crowdBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < crowdBufSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        crowdData[i] = lastOut * 3.5;
      }
      const crowdSrc = ctx.createBufferSource();
      crowdSrc.buffer = crowdBuf;
      const crowdGain = ctx.createGain();
      crowdGain.gain.setValueAtTime(0, now);
      crowdGain.gain.linearRampToValueAtTime(0.15, now + 0.2);
      crowdGain.gain.linearRampToValueAtTime(0, now + 0.7);
      crowdSrc.connect(crowdGain);
      crowdGain.connect(ctx.destination);
      crowdSrc.start(now);
    } catch {}
  }

  private playSaveSound(): void {
    try {
      const ctx = this.getAudioCtx();
      const now = ctx.currentTime;

      // Sawtooth 280→60 Hz (0.45s)
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(60, now + 0.45);
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.4, now);
      oscGain.gain.linearRampToValueAtTime(0, now + 0.45);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);

      // Short noise burst (0.12s)
      const bufSize = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.4, now);
      noiseGain.gain.linearRampToValueAtTime(0, now + 0.12);
      noise.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
    } catch {}
  }

  private playCountdownTick(): void {
    try {
      const ctx = this.getAudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.linearRampToValueAtTime(0, now + 0.07);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {}
  }

  private playGoTick(): void {
    try {
      const ctx = this.getAudioCtx();
      const now = ctx.currentTime;
      [1200, 1500].forEach(freq => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.25, now);
        g.gain.linearRampToValueAtTime(0, now + 0.12);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      });
    } catch {}
  }
}
