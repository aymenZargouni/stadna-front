// Route to add in frontoffice-routing.module.ts:
// { path: 'games/freekick/:id/play', component: FreekickPlayComponent }
// Also add FreekickPlayComponent to FrontofficeModule declarations

import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FreekickService, FreekickChallenge, FreekickAttempt } from '../../../../shared/services/freekick.service';
import { AuthService } from '../../../../auth/services/auth.service';

type Phase = 'intro' | 'aiming' | 'shooting' | 'result' | 'done';
type KeeperSide = 'left' | 'center' | 'right';

const ZONE_NAMES = ['Top Left', 'Top Center', 'Top Right', 'Bot Left', 'Bot Center', 'Bot Right'];
const ZONE_COL: KeeperSide[] = ['left', 'center', 'right', 'left', 'center', 'right'];

@Component({
  selector: 'app-freekick-play',
  templateUrl: './freekick-play.component.html',
  styleUrls: ['./freekick-play.component.css']
})
export class FreekickPlayComponent implements OnInit, OnDestroy {

  challenge: FreekickChallenge | null = null;
  phase: Phase = 'intro';

  // Game state
  totalShots = 5;
  currentShot = 0;
  score = 0;
  results: boolean[] = [];   // true=goal, false=blocked/saved

  // Shot outcome
  shotZone: number | null = null;
  wallBlocked = false;
  keeperSaved = false;
  keeperSide: KeeperSide = 'center';
  lastGoal = false;
  showBall = false;

  readonly zones = [0, 1, 2, 3, 4, 5];

  // Post game
  leaderboard: FreekickAttempt[] = [];
  submitting = false;
  submitted  = false;

  // Auth
  userId   = 1;
  username = 'Player';

  private countdown = 3;
  private countdownTimer: any;
  private resultTimer: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fkService: FreekickService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const user = this.authService.session;
    if (user) { this.userId = user.userId; this.username = user.username ?? 'Player'; }

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.fkService.getChallengeById(id).subscribe({
        next: (c) => {
          this.challenge = c;
          this.totalShots = c.maxAttempts;
        },
        error: () => this.router.navigate(['/games/freekick'])
      });
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.countdownTimer);
    clearTimeout(this.resultTimer);
  }

  // ── Navigation ──────────────────────────────────────────────────────────────
  goBack(): void { this.router.navigate(['/games/freekick']); }

  // ── Game flow ───────────────────────────────────────────────────────────────
  startGame(): void {
    this.phase = 'aiming';
    this.currentShot = 0;
    this.score = 0;
    this.results = [];
    this.keeperSide = 'center';
  }

  shoot(zone: number): void {
    if (this.phase !== 'aiming') return;
    this.shotZone = zone;
    this.phase = 'shooting';
    this.showBall = true;
    this.wallBlocked = false;
    this.keeperSaved = false;

    // Wall blocks bot-center zone always, and adjacent zones depending on wallSize
    const wallSize = this.challenge?.wallSize ?? 3;
    const blockedZones = this.getWallZones(wallSize);
    this.wallBlocked = blockedZones.includes(zone);

    // Keeper picks side
    const ks = this.challenge?.keeperSpeed ?? 0.5;
    this.keeperSide = this.pickKeeperSide(zone, ks);

    const isGoal = !this.wallBlocked && !this.isSaved(zone, this.keeperSide, ks);
    this.lastGoal = isGoal;

    if (isGoal) this.score += 10;
    this.currentShot++;
    this.results.push(isGoal);

    this.resultTimer = setTimeout(() => {
      this.showBall = false;
      this.phase = 'result';
      this.resultTimer = setTimeout(() => {
        if (this.currentShot >= this.totalShots) {
          this.phase = 'done';
          this.submitResult();
          this.loadLeaderboard();
        } else {
          this.phase = 'aiming';
          this.shotZone = null;
          this.keeperSide = 'center';
        }
      }, 1800);
    }, 1000);
  }

  private getWallZones(wallSize: number): number[] {
    // Zone 4 = bot-center, always blocked by wall
    // wallSize 4+ also blocks zone 3 (bot-left), wallSize 5 also blocks zone 5 (bot-right)
    const zones = [4];
    if (wallSize >= 4) zones.push(3);
    if (wallSize >= 5) zones.push(5);
    return zones;
  }

  private pickKeeperSide(zone: number, speed: number): KeeperSide {
    const sides: KeeperSide[] = ['left', 'center', 'right'];
    const targetSide = ZONE_COL[zone];
    // Fast keeper: 70% chance to pick correct side
    // Slow keeper: 40% chance
    const correctChance = 0.3 + speed * 0.5;
    if (Math.random() < correctChance) return targetSide;
    const others = sides.filter(s => s !== targetSide);
    return others[Math.floor(Math.random() * others.length)];
  }

  private isSaved(zone: number, keeperSide: KeeperSide, speed: number): boolean {
    const shotSide = ZONE_COL[zone];
    if (shotSide !== keeperSide) return false;
    const isTopRow = zone < 3;
    // Fast keepers can reach top zones; slow ones mainly bottom
    if (isTopRow) return speed > 0.65 && Math.random() < 0.55;
    return Math.random() < 0.75;
  }

  // ── Post-game ────────────────────────────────────────────────────────────────
  private submitResult(): void {
    if (!this.challenge?.id || this.submitted) return;
    this.submitting = true;
    const attempt: FreekickAttempt = {
      userId: this.userId, username: this.username,
      score: this.score, goals: this.results.filter(r => r).length,
      kicks: this.totalShots
    };
    this.fkService.submitAttempt(this.challenge.id, attempt).subscribe({
      next: () => { this.submitting = false; this.submitted = true; },
      error: () => { this.submitting = false; }
    });
  }

  private loadLeaderboard(): void {
    if (!this.challenge?.id) return;
    this.fkService.getLeaderboard(this.challenge.id).subscribe({
      next: (lb) => this.leaderboard = lb,
      error: () => {}
    });
  }

  playAgain(): void {
    this.phase = 'intro';
    this.results = [];
    this.score = 0;
    this.currentShot = 0;
    this.shotZone = null;
    this.showBall = false;
    this.submitted = false;
    this.leaderboard = [];
  }

  // ── Template helpers ────────────────────────────────────────────────────────
  get scorePct(): number { return this.totalShots > 0 ? (this.score / (this.totalShots * 10)) * 100 : 0; }
  get totalGoals(): number { return this.results.filter(r => r).length; }
  get zoneNames(): string[] { return ZONE_NAMES; }

  isWallZone(z: number): boolean { return this.getWallZones(this.challenge?.wallSize ?? 3).includes(z); }
  isShotZone(z: number): boolean { return this.shotZone === z; }
  get keeperClass(): string { return `keeper-${this.keeperSide}`; }

  difficultyLabel(c: FreekickChallenge): string {
    const ks = c.keeperSpeed;
    if (ks <= 0.4) return 'Easy';
    if (ks <= 0.6) return 'Medium';
    return 'Hard';
  }
  difficultyColor(c: FreekickChallenge): string {
    const ks = c.keeperSpeed;
    if (ks <= 0.4) return '#10b981';
    if (ks <= 0.6) return '#f59e0b';
    return '#ef4444';
  }

  rankSuffix(i: number): string {
    const n = i + 1;
    if (n === 1) return '1st'; if (n === 2) return '2nd'; if (n === 3) return '3rd'; return `${n}th`;
  }
}
