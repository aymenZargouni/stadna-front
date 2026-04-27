import {
  Component,
  OnInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  ChangeDetectorRef
} from '@angular/core';
import { Subscription } from 'rxjs';
import { VarProService } from '../../../shared/services/var-pro.service';
import { AuthService } from '../../../auth/services/auth.service';
import {
  VarAnalysis,
  VarAnalysisResult,
  ChatMessage,
  DecisionType,
  VERDICT_COLORS,
  VERDICT_ICONS
} from '../../../shared/models/var-analysis.model';

type ViewMode = 'upload' | 'analyzing' | 'results' | 'history';

@Component({
  selector: 'app-var-pro',
  templateUrl: './var-pro.component.html',
  styleUrls: ['./var-pro.component.css']
})
export class VarProComponent implements OnInit, OnDestroy {
  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;
  @ViewChild('chatContainer') chatContainerRef!: ElementRef<HTMLDivElement>;
  @ViewChild('videoPlayer') videoPlayerRef!: ElementRef<HTMLVideoElement>;

  // ── View State ─────────────────────────────────────────────────────────
  view: ViewMode = 'upload';
  showChat = false;
  show3D = false;
  showOriginal = false;

  // ── Upload ─────────────────────────────────────────────────────────────
  selectedFile: File | null = null;
  dragOver = false;
  selectedDecisionType: DecisionType = 'auto';
  decisionTypes: { value: DecisionType; label: string; icon: string }[] = [
    { value: 'auto', label: 'Auto-Detect', icon: '🤖' },
    { value: 'offside', label: 'Offside', icon: '🚩' },
    { value: 'foul', label: 'Foul / Tackle', icon: '🟨' },
    { value: 'goal', label: 'Goal Line', icon: '⚽' },
    { value: 'handball', label: 'Handball', icon: '🤚' }
  ];

  // ── Analysis ──────────────────────────────────────────────────────────
  currentAnalysis: VarAnalysis | null = null;
  analysisResult: VarAnalysisResult | null = null;
  pollSubscription?: Subscription;

  // ── Progress stages ───────────────────────────────────────────────────
  stages = [
    { key: 'analyzing_video', label: 'Player & Ball Detection', icon: '👁️' },
    { key: 'decision_engine', label: 'Decision Engine', icon: '⚖️' },
    { key: 'annotating_video', label: 'Video Annotation', icon: '🎬' },
    { key: 'generating_3d', label: '3D Scene Reconstruction', icon: '🌐' },
    { key: 'finalizing', label: 'Finalizing', icon: '✅' }
  ];

  // ── Chat ───────────────────────────────────────────────────────────────
  chatMessages: ChatMessage[] = [];
  chatInput = '';
  chatLoading = false;
  sessionId: string;
  isRecording = false;
  mediaRecorder?: MediaRecorder;
  recordedChunks: Blob[] = [];
  currentAudio?: HTMLAudioElement;

  // ── History ────────────────────────────────────────────────────────────
  history: VarAnalysis[] = [];
  historyLoading = false;

  // ── Error ──────────────────────────────────────────────────────────────
  errorMessage = '';

  // ── Lookups ───────────────────────────────────────────────────────────
  verdictColors = VERDICT_COLORS;
  verdictIcons = VERDICT_ICONS;

  private subs: Subscription[] = [];

  constructor(
    public varProService: VarProService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {
    this.sessionId = varProService.generateSessionId();
  }

  ngOnInit(): void {}

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
    this.pollSubscription?.unsubscribe();
    if (this.mediaRecorder?.state === 'recording') {
      this.mediaRecorder.stop();
    }
  }

  // ── File Selection ────────────────────────────────────────────────────

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.setFile(input.files[0]);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver = true;
  }

  onDragLeave(): void {
    this.dragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver = false;
    const file = event.dataTransfer?.files[0];
    if (file) this.setFile(file);
  }

  private setFile(file: File): void {
    const allowed = ['video/mp4', 'video/avi', 'video/quicktime',
                     'video/x-matroska', 'video/webm', 'video/x-m4v'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(mp4|avi|mov|mkv|webm|m4v)$/i)) {
      this.errorMessage = 'Please upload a valid video file (MP4, AVI, MOV, MKV, WEBM)';
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      this.errorMessage = 'Video file must be under 500MB';
      return;
    }
    this.selectedFile = file;
    this.errorMessage = '';
  }

  openFilePicker(): void {
    this.fileInputRef.nativeElement.click();
  }

  getFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // ── Upload & Start Analysis ───────────────────────────────────────────

  startAnalysis(): void {
    if (!this.selectedFile) return;
    this.errorMessage = '';

    const userId = this.authService.session?.userId ?? undefined;

    this.view = 'analyzing';

    const sub = this.varProService.uploadClip(
      this.selectedFile,
      this.selectedDecisionType,
      userId
    ).subscribe({
      next: (analysis) => {
        this.currentAnalysis = analysis;
        this.startPolling(analysis.jobId);
      },
      error: (err) => {
        this.errorMessage = 'Failed to upload video. Please ensure the AI service is running.';
        this.view = 'upload';
        console.error(err);
      }
    });
    this.subs.push(sub);
  }

  private startPolling(jobId: string): void {
    this.pollSubscription = this.varProService.pollUntilComplete(jobId).subscribe({
      next: (status) => {
        if (this.currentAnalysis) {
          this.currentAnalysis.status = status.status as any;
          this.currentAnalysis.progressPercent = status.progressPercent;
        }
        this.cdr.markForCheck();

        if (status.status === 'completed') {
          this.loadResult(jobId);
        } else if (status.status === 'failed') {
          this.errorMessage = 'Analysis failed. Please try again with a different clip.';
          this.view = 'upload';
        }
      },
      error: (err) => {
        console.error('Polling error:', err);
        this.errorMessage = 'Lost connection to analysis server.';
        this.view = 'upload';
      }
    });
  }

  private loadResult(jobId: string): void {
    const sub = this.varProService.getResult(jobId).subscribe({
      next: (analysis) => {
        this.currentAnalysis = analysis;
        // Result is embedded in the analysis object from backend
        // We'll reconstruct the result for display
        this.view = 'results';
        this.initChat();
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Failed to load result:', err);
        this.errorMessage = 'Failed to load analysis result.';
        this.view = 'upload';
      }
    });
    this.subs.push(sub);
  }

  // ── Results ───────────────────────────────────────────────────────────

  getVerdictColor(): string {
    const v = this.currentAnalysis?.verdict ?? '';
    return VERDICT_COLORS[v] ?? '#6b7280';
  }

  getVerdictIcon(): string {
    const v = this.currentAnalysis?.verdict ?? '';
    return VERDICT_ICONS[v] ?? '❓';
  }

  getVerdictLabel(): string {
    return this.varProService.getVerdictLabel(this.currentAnalysis?.verdict);
  }

  getConfidencePercent(): number {
    return Math.round((this.currentAnalysis?.confidence ?? 0) * 100);
  }

  getConfidenceClass(): string {
    const c = this.currentAnalysis?.confidence ?? 0;
    if (c >= 0.85) return 'text-green-400';
    if (c >= 0.65) return 'text-yellow-400';
    return 'text-red-400';
  }

  getAnnotatedVideoUrl(): string {
    if (!this.currentAnalysis) return '';
    const url = this.currentAnalysis.annotatedVideoUrl ?? '';
    if (url.startsWith('http')) return url;
    return `http://localhost:5000${url}`;
  }

  toggleOriginalVideo(): void {
    this.showOriginal = !this.showOriginal;
  }

  reAnalyze(decisionType: DecisionType): void {
    if (!this.currentAnalysis) return;
    this.errorMessage = '';
    this.view = 'analyzing';
    this.chatMessages = [];
    this.sessionId = this.varProService.generateSessionId();

    const sub = this.varProService.reAnalyze(
      this.currentAnalysis.jobId, decisionType
    ).subscribe({
      next: (newAnalysis) => {
        this.currentAnalysis = newAnalysis;
        this.startPolling(newAnalysis.jobId);
      },
      error: (err) => {
        this.errorMessage = 'Re-analysis failed.';
        this.view = 'results';
      }
    });
    this.subs.push(sub);
  }

  resetToUpload(): void {
    this.view = 'upload';
    this.selectedFile = null;
    this.currentAnalysis = null;
    this.analysisResult = null;
    this.chatMessages = [];
    this.showChat = false;
    this.show3D = false;
    this.errorMessage = '';
    this.sessionId = this.varProService.generateSessionId();
    this.pollSubscription?.unsubscribe();
  }

  // ── Stage Progress ───────────────────────────────────────────────────

  getStageStatus(stageKey: string): 'done' | 'active' | 'pending' {
    const stageOrder = ['analyzing_video', 'decision_engine',
                        'annotating_video', 'generating_3d', 'finalizing'];
    const currentStage = (this.currentAnalysis as any)?.stage ?? '';
    const currentIdx = stageOrder.indexOf(currentStage);
    const thisIdx = stageOrder.indexOf(stageKey);

    if (thisIdx < currentIdx) return 'done';
    if (thisIdx === currentIdx) return 'active';
    return 'pending';
  }

  // ── Chat ───────────────────────────────────────────────────────────────

  private initChat(): void {
    this.chatMessages = [{
      role: 'assistant',
      content: `Analysis complete! Verdict: **${this.getVerdictLabel()}** (${this.getConfidencePercent()}% confidence).
Ask me anything about this decision — I'll explain the Laws of the Game, measurements, and what I found frame by frame.`,
      timestamp: new Date()
    }];
  }

  toggleChat(): void {
    this.showChat = !this.showChat;
    if (this.showChat) {
      setTimeout(() => this.scrollChatToBottom(), 50);
    }
  }

  sendChatMessage(): void {
    const msg = this.chatInput.trim();
    if (!msg || this.chatLoading) return;

    this.chatMessages.push({
      role: 'user',
      content: msg,
      timestamp: new Date()
    });

    this.chatInput = '';
    this.chatLoading = true;
    this.scrollChatToBottom();

    const sub = this.varProService.sendMessage(
      this.sessionId, msg, this.currentAnalysis?.jobId
    ).subscribe({
      next: (response) => {
        this.chatMessages.push({
          role: 'assistant',
          content: response.message,
          timestamp: new Date(),
          toolCalls: response.tool_calls,
          audioUrl: response.audio_url
            ? `http://localhost:5000${response.audio_url}`
            : undefined
        });
        this.chatLoading = false;
        this.scrollChatToBottom();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.chatMessages.push({
          role: 'assistant',
          content: 'I\'m having trouble connecting to the AI service. Please try again.',
          timestamp: new Date()
        });
        this.chatLoading = false;
        this.scrollChatToBottom();
      }
    });
    this.subs.push(sub);
  }

  onChatKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendChatMessage();
    }
  }

  askQuickQuestion(question: string): void {
    this.chatInput = question;
    this.sendChatMessage();
  }

  private scrollChatToBottom(): void {
    setTimeout(() => {
      const el = this.chatContainerRef?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 50);
  }

  // ── Voice ──────────────────────────────────────────────────────────────

  toggleRecording(): void {
    if (this.isRecording) {
      this.stopRecording();
    } else {
      this.startRecording();
    }
  }

  private async startRecording(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.recordedChunks = [];
      this.mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data);
      };

      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.recordedChunks, { type: 'audio/webm' });
        this.sendVoiceMessage(audioBlob);
        stream.getTracks().forEach(t => t.stop());
      };

      this.mediaRecorder.start();
      this.isRecording = true;
    } catch (err) {
      this.errorMessage = 'Microphone access denied. Please allow microphone access.';
    }
  }

  private stopRecording(): void {
    if (this.mediaRecorder?.state === 'recording') {
      this.mediaRecorder.stop();
      this.isRecording = false;
    }
  }

  private sendVoiceMessage(audioBlob: Blob): void {
    this.chatLoading = true;

    const sub = this.varProService.sendVoice(
      this.sessionId, audioBlob, this.currentAnalysis?.jobId
    ).subscribe({
      next: (response) => {
        this.chatMessages.push({
          role: 'user',
          content: `🎤 "${response.transcription}"`,
          timestamp: new Date()
        });
        this.chatMessages.push({
          role: 'assistant',
          content: response.message,
          timestamp: new Date(),
          audioUrl: response.audio_url
            ? `http://localhost:5000${response.audio_url}`
            : undefined
        });

        // Auto-play TTS response
        if (response.audio_url) {
          this.playAudio(`http://localhost:5000${response.audio_url}`);
        }

        this.chatLoading = false;
        this.scrollChatToBottom();
        this.cdr.markForCheck();
      },
      error: () => {
        this.chatLoading = false;
        this.errorMessage = 'Voice processing failed. Please try typing instead.';
      }
    });
    this.subs.push(sub);
  }

  playAudio(url: string): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
    }
    this.currentAudio = new Audio(url);
    this.currentAudio.play().catch(() => {});
  }

  // ── History ────────────────────────────────────────────────────────────

  loadHistory(): void {
    const userId = this.authService.session?.userId;
    if (!userId) return;

    this.view = 'history';
    this.historyLoading = true;

    const sub = this.varProService.getUserHistory(userId).subscribe({
      next: (history) => {
        this.history = history;
        this.historyLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.historyLoading = false;
      }
    });
    this.subs.push(sub);
  }

  loadHistoryItem(item: VarAnalysis): void {
    this.currentAnalysis = item;
    this.view = 'results';
    this.initChat();
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'completed': return 'bg-green-900 text-green-300';
      case 'running': return 'bg-blue-900 text-blue-300';
      case 'failed': return 'bg-red-900 text-red-300';
      default: return 'bg-gray-700 text-gray-300';
    }
  }

  formatDate(date?: string): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }
}
