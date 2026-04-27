import {
  Component, Input, OnInit, OnDestroy,
  ViewChild, ElementRef, AfterViewChecked, ChangeDetectorRef, NgZone
} from '@angular/core';
import { Subject } from 'rxjs';
import { debounceTime, takeUntil } from 'rxjs/operators';
import { ChatService, ChatMessage, ChatReactions } from '../../../../../shared/services/chat-amine.service';

interface Toast {
  id: number;
  username: string;
  initials: string;
  preview: string;
  hasImage: boolean;
  hasAudio: boolean;
  dismissing: boolean;
}

type CallState = 'idle' | 'ringing' | 'outgoing' | 'connecting' | 'connected';

const REACTION_EMOJIS = ['👍','❤️','😂','😮','😢','🔥','⚽','🎉'];

@Component({
  selector: 'app-game-chat',
  templateUrl: './game-chat.component.html',
  styleUrls: ['./game-chat.component.css']
})
export class GameChatComponent implements OnInit, OnDestroy, AfterViewChecked {

  @Input() gameId!: number;
  @Input() userId!: number;
  @Input() username!: string;

  @ViewChild('messagesEnd')   messagesEnd!:   ElementRef;
  @ViewChild('fileInput')     fileInput!:     ElementRef<HTMLInputElement>;
  @ViewChild('localVideoEl')  localVideoEl?:  ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideoEl') remoteVideoEl?: ElementRef<HTMLVideoElement>;

  // ── Panel ──────────────────────────────────────────────────────────────────
  isOpen      = false;
  messages: ChatMessage[] = [];
  newMessage  = '';
  sending     = false;
  uploading   = false;
  unreadCount = 0;

  // ── Attachment ─────────────────────────────────────────────────────────────
  selectedFile:  File | null = null;
  imagePreview:  string | null = null;
  uploadError:   string | null = null;

  // ── Lightbox ───────────────────────────────────────────────────────────────
  lightboxUrl: string | null = null;

  // ── Notifications ──────────────────────────────────────────────────────────
  notificationsEnabled = true;
  toasts: Toast[] = [];

  // ── Typing ─────────────────────────────────────────────────────────────────
  typingUsers: string[] = [];
  private typingSubject = new Subject<void>();
  private typingPollInterval: any;

  // ── Edit / Delete / Context menu ───────────────────────────────────────────
  editingMsgId: number | null = null;
  editContent  = '';
  contextMsgId: number | null = null;
  contextX = 0;
  contextY = 0;
  deleteConfirmMsgId: number | null = null;
  editError: string | null = null;

  // ── Reactions ──────────────────────────────────────────────────────────────
  reactionPickerMsgId: number | null = null;
  readonly reactionEmojis = REACTION_EMOJIS;

  // ── Voice recording ────────────────────────────────────────────────────────
  isRecording = false;
  recordingSeconds = 0;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private recordingTimer: any;

  // ── Seen status ────────────────────────────────────────────────────────────
  seenStatus: { [userId: number]: number } = {};
  private seenPollInterval: any;

  // ── Video call ─────────────────────────────────────────────────────────────
  callState: CallState = 'idle';
  callerId: number | null = null;
  incomingCaller = '';
  ringError:  string | null = null;
  callError:  string | null = null;
  joiningInProgress = false;
  ringCountdown = 30;

  localStream:  MediaStream | null = null;
  remoteStream: MediaStream | null = null;
  isScreenSharing = false;
  isMuted         = false;
  isCamOff        = false;
  isAudioOnly     = false;    // true when camera busy → audio-only fallback

  private peerConnection: RTCPeerConnection | null = null;
  private screenStream:   MediaStream | null = null;
  private iceCandidateQueue: RTCIceCandidateInit[] = [];
  private signalPollInterval: any;
  private ringCountdownTimer: any;
  private processedSignalIds = new Set<number>();
  private audioCtx: AudioContext | null = null;
  private ringIntervalId: any;

  private readonly ICE_SERVERS: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  // ── Internals ──────────────────────────────────────────────────────────────
  private pollInterval: any;
  private shouldScroll  = false;
  private toastCounter  = 0;
  private destroy$      = new Subject<void>();

  private readonly NOTIF_KEY      = 'chat_notifications_enabled';
  private readonly MAX_TOASTS     = 3;
  private readonly TOAST_DURATION = 4500;

  constructor(
    private chatService: ChatService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    const saved = localStorage.getItem(this.NOTIF_KEY);
    this.notificationsEnabled = saved !== 'false';
    this.loadMessages();
    this.pollInterval = setInterval(() => this.loadMessages(), 2000);

    this.typingSubject.pipe(debounceTime(400), takeUntil(this.destroy$)).subscribe(() => {
      this.chatService.setTyping(this.gameId, this.userId, this.username).subscribe();
    });
    this.typingPollInterval = setInterval(() => this.pollTyping(), 2000);
    this.seenPollInterval   = setInterval(() => this.loadSeenStatus(), 4000);
  }

  ngOnDestroy(): void {
    clearInterval(this.pollInterval);
    clearInterval(this.typingPollInterval);
    clearInterval(this.signalPollInterval);
    clearInterval(this.ringCountdownTimer);
    clearInterval(this.seenPollInterval);
    this.destroy$.next();
    this.destroy$.complete();
    this.stopRingTone();
    this.endCall(false);
    this.audioCtx?.close().catch(() => {});
    this.stopRecording();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) { this.scrollToBottom(); this.shouldScroll = false; }
  }

  // ── Panel ──────────────────────────────────────────────────────────────────
  toggleChat(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.unreadCount = 0;
      this.shouldScroll = true;
      this.toasts.forEach(t => this.startDismiss(t.id));
      this.closeContextMenu();
      this.closeReactionPicker();
      this.markAllSeen();
    }
  }

  // ── Notifications ──────────────────────────────────────────────────────────
  toggleNotifications(): void {
    this.notificationsEnabled = !this.notificationsEnabled;
    localStorage.setItem(this.NOTIF_KEY, String(this.notificationsEnabled));
    if (!this.notificationsEnabled) this.toasts.forEach(t => this.startDismiss(t.id));
  }

  // ── Typing ─────────────────────────────────────────────────────────────────
  onInputChange(): void { this.typingSubject.next(); }

  private pollTyping(): void {
    if (!this.isOpen) return;
    this.chatService.getTypingUsers(this.gameId, this.userId).subscribe({
      next: (users) => { this.typingUsers = users; this.cdr.markForCheck(); },
      error: () => {}
    });
  }

  get typingLabel(): string {
    if (!this.typingUsers.length) return '';
    if (this.typingUsers.length === 1) return `${this.typingUsers[0]} is typing…`;
    if (this.typingUsers.length === 2) return `${this.typingUsers[0]} and ${this.typingUsers[1]} are typing…`;
    return 'Several people are typing…';
  }

  // ── Seen status ────────────────────────────────────────────────────────────
  private loadSeenStatus(): void {
    this.chatService.getSeenStatus(this.gameId).subscribe({
      next: (status) => { this.seenStatus = status; this.cdr.markForCheck(); },
      error: () => {}
    });
  }

  private markAllSeen(): void {
    const lastMsg = this.messages.filter(m => m.id).slice(-1)[0];
    if (!lastMsg?.id) return;
    this.chatService.markSeen(this.gameId, this.userId, lastMsg.id).subscribe();
  }

  isMsgSeen(msg: ChatMessage): boolean {
    if (!msg.id) return false;
    // seen = any other user's lastSeenMsgId >= this message's id
    return Object.entries(this.seenStatus).some(([uid, lastId]) =>
      Number(uid) !== this.userId && lastId >= msg.id!
    );
  }

  isLastOwnMsg(i: number): boolean {
    if (!this.isOwn(this.messages[i])) return false;
    for (let j = i + 1; j < this.messages.length; j++) {
      if (this.isOwn(this.messages[j])) return false;
    }
    return true;
  }

  // ── Messages ───────────────────────────────────────────────────────────────
  loadMessages(): void {
    this.chatService.getMessages(this.gameId, this.userId).subscribe({
      next: (msgs) => {
        const signalMsgs  = msgs.filter(m => m.type === 'signal');
        const visibleMsgs = msgs.filter(m => m.type !== 'signal');

        // Merge: preserve local edit state, use server as source of truth
        const editingId = this.editingMsgId;
        const prevIds = new Set(this.messages.map(m => m.id));

        this.messages = visibleMsgs.map(serverMsg => {
          // If currently editing this message, keep local content in input but show server bubble
          if (editingId === serverMsg.id) {
            const local = this.messages.find(m => m.id === serverMsg.id);
            return local ?? serverMsg;
          }
          return serverMsg;
        });

        const newVisible = visibleMsgs.filter(m => !prevIds.has(m.id));

        signalMsgs.forEach(m => {
          if (m.id && this.processedSignalIds.has(m.id)) return;
          if (m.id) this.processedSignalIds.add(m.id);
          this.handleSignalMessage(m);
        });

        if (newVisible.length === 0) return;
        if (this.isOpen) {
          this.shouldScroll = true;
          this.markAllSeen();
        } else {
          this.unreadCount += newVisible.filter(m => m.userId !== this.userId).length;
          if (this.notificationsEnabled && prevIds.size > 0) {
            newVisible.filter(m => m.userId !== this.userId).forEach(m => this.pushToast(m));
          }
        }
      },
      error: () => {}
    });
  }

  // ── Message grouping ───────────────────────────────────────────────────────
  isGroupStart(i: number): boolean {
    if (i === 0) return true;
    return this.messages[i].userId !== this.messages[i - 1].userId;
  }
  isGroupEnd(i: number): boolean {
    if (i === this.messages.length - 1) return true;
    return this.messages[i].userId !== this.messages[i + 1].userId;
  }

  // ── Toasts ─────────────────────────────────────────────────────────────────
  private pushToast(msg: ChatMessage): void {
    if (this.toasts.length >= this.MAX_TOASTS) this.startDismiss(this.toasts[0].id);
    const id = ++this.toastCounter;
    const preview = msg.content?.trim()
      ? msg.content.length > 70 ? msg.content.slice(0, 70) + '…' : msg.content : '';
    this.toasts.push({
      id, username: msg.username,
      initials: this.getInitials(msg.username),
      preview, hasImage: !!msg.imageUrl,
      hasAudio: msg.type === 'audio',
      dismissing: false
    });
    setTimeout(() => this.startDismiss(id), this.TOAST_DURATION);
  }
  startDismiss(id: number): void {
    const toast = this.toasts.find(t => t.id === id);
    if (!toast || toast.dismissing) return;
    toast.dismissing = true;
    setTimeout(() => { this.toasts = this.toasts.filter(t => t.id !== id); }, 350);
  }
  openFromToast(id: number): void { this.startDismiss(id); if (!this.isOpen) this.toggleChat(); }

  // ── Attachment ─────────────────────────────────────────────────────────────
  triggerFileInput(): void { this.fileInput.nativeElement.click(); }
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file  = input.files?.[0];
    if (!file) return;
    this.uploadError = null;
    if (!file.type.startsWith('image/')) { this.uploadError = 'Only image files are allowed.'; return; }
    if (file.size > 5 * 1024 * 1024) { this.uploadError = 'Image must be under 5 MB.'; return; }
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => { this.imagePreview = e.target?.result as string; };
    reader.readAsDataURL(file);
    input.value = '';
  }
  removeAttachment(): void { this.selectedFile = null; this.imagePreview = null; this.uploadError = null; }

  // ── Voice recording ────────────────────────────────────────────────────────
  async startRecording(): Promise<void> {
    if (this.isRecording || this.sending) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioChunks = [];
      this.mediaRecorder = new MediaRecorder(stream);
      this.mediaRecorder.ondataavailable = e => { if (e.data.size > 0) this.audioChunks.push(e.data); };
      this.mediaRecorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
        this.sendAudioMessage(blob);
      };
      this.mediaRecorder.start();
      this.isRecording = true;
      this.recordingSeconds = 0;
      this.recordingTimer = setInterval(() => {
        this.recordingSeconds++;
        if (this.recordingSeconds >= 60) this.stopRecording();
        this.cdr.markForCheck();
      }, 1000);
    } catch {
      this.uploadError = 'Microphone access denied.';
    }
  }

  stopRecording(): void {
    if (!this.isRecording) return;
    clearInterval(this.recordingTimer);
    this.isRecording = false;
    this.mediaRecorder?.stop();
    this.mediaRecorder = null;
  }

  cancelRecording(): void {
    if (!this.isRecording) return;
    clearInterval(this.recordingTimer);
    this.isRecording = false;
    this.mediaRecorder?.stream?.getTracks().forEach(t => t.stop());
    this.mediaRecorder = null;
    this.audioChunks = [];
  }

  private sendAudioMessage(blob: Blob): void {
    this.uploading = true;
    this.chatService.uploadAudio(blob).subscribe({
      next: ({ url }) => {
        this.uploading = false;
        const msg: ChatMessage = {
          fantasyGameId: this.gameId,
          userId: this.userId,
          username: this.username,
          content: '',
          imageUrl: url,
          type: 'audio'
        };
        this.chatService.sendMessage(this.gameId, msg).subscribe({
          next: (saved) => {
            this.messages.push(saved);
            this.shouldScroll = true;
            this.cdr.markForCheck();
          },
          error: () => { this.uploadError = 'Failed to send voice message.'; }
        });
      },
      error: () => { this.uploading = false; this.uploadError = 'Audio upload failed.'; }
    });
  }

  get recordingDuration(): string {
    const m = Math.floor(this.recordingSeconds / 60);
    const s = this.recordingSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // ── Send ───────────────────────────────────────────────────────────────────
  send(): void {
    const content = this.newMessage.trim();
    if (!content && !this.selectedFile) return;
    if (this.sending || this.uploading) return;
    if (this.selectedFile) {
      this.uploading = true;
      this.chatService.uploadImage(this.selectedFile).subscribe({
        next: ({ url }) => { this.uploading = false; this.dispatchMessage(content, url); },
        error: () => { this.uploading = false; this.uploadError = 'Image upload failed.'; }
      });
    } else {
      this.dispatchMessage(content, undefined);
    }
  }
  private dispatchMessage(content: string, imageUrl: string | undefined): void {
    this.sending = true;
    const msg: ChatMessage = {
      fantasyGameId: this.gameId, userId: this.userId, username: this.username,
      content, imageUrl, type: imageUrl ? 'image' : 'text'
    };
    this.chatService.sendMessage(this.gameId, msg).subscribe({
      next: (saved) => {
        this.messages.push(saved);
        this.newMessage = '';
        this.selectedFile = null;
        this.imagePreview = null;
        this.sending = false;
        this.shouldScroll = true;
        this.markAllSeen();
      },
      error: () => { this.sending = false; this.uploadError = 'Failed to send message.'; }
    });
  }
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); this.send(); }
  }

  // ── Edit ───────────────────────────────────────────────────────────────────
  startEdit(msg: ChatMessage): void {
    this.editingMsgId = msg.id ?? null;
    this.editContent = msg.content ?? '';
    this.editError = null;
    this.closeContextMenu();
  }
  cancelEdit(): void { this.editingMsgId = null; this.editContent = ''; this.editError = null; }
  confirmEdit(msg: ChatMessage): void {
    const content = this.editContent.trim();
    if (!content || !msg.id) return;
    this.editError = null;
    this.chatService.editMessage(this.gameId, msg.id, this.userId, content).subscribe({
      next: (updated) => {
        const idx = this.messages.findIndex(m => m.id === msg.id);
        if (idx !== -1) this.messages[idx] = { ...this.messages[idx], content: updated.content, editedAt: updated.editedAt };
        this.cancelEdit();
      },
      error: (err) => {
        this.editError = err?.error?.message ?? 'Could not save edit. Try again.';
        this.cdr.detectChanges();
      }
    });
  }
  onEditKeydown(event: KeyboardEvent, msg: ChatMessage): void {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); this.confirmEdit(msg); }
    if (event.key === 'Escape') this.cancelEdit();
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  requestDelete(msg: ChatMessage): void { this.deleteConfirmMsgId = msg.id ?? null; this.closeContextMenu(); }
  cancelDelete(): void { this.deleteConfirmMsgId = null; }
  confirmDelete(msg: ChatMessage): void {
    if (!msg.id) return;
    this.chatService.deleteMessage(this.gameId, msg.id, this.userId).subscribe({
      next: () => {
        const idx = this.messages.findIndex(m => m.id === msg.id);
        if (idx !== -1) this.messages[idx] = { ...this.messages[idx], deleted: true, content: '' };
      },
      error: () => {
        // Optimistic: assume deleted and let next poll correct if needed
        const idx = this.messages.findIndex(m => m.id === msg.id);
        if (idx !== -1) this.messages[idx] = { ...this.messages[idx], deleted: true, content: '' };
      }
    });
    this.deleteConfirmMsgId = null;
  }
  deleteForMe(msg: ChatMessage): void {
    this.messages = this.messages.filter(m => m.id !== msg.id);
    this.deleteConfirmMsgId = null;
    this.closeContextMenu();
  }

  // ── Reactions ──────────────────────────────────────────────────────────────
  openReactionPicker(msgId: number | undefined, event: MouseEvent): void {
    event.stopPropagation();
    this.reactionPickerMsgId = msgId ?? null;
    this.closeContextMenu();
  }
  closeReactionPicker(): void { this.reactionPickerMsgId = null; }

  addReaction(msg: ChatMessage, emoji: string): void {
    if (!msg.id) return;
    this.closeReactionPicker();
    this.chatService.reactToMessage(this.gameId, msg.id, this.userId, emoji).subscribe({
      next: (updated) => {
        const idx = this.messages.findIndex(m => m.id === msg.id);
        if (idx !== -1) this.messages[idx] = { ...this.messages[idx], reactions: updated.reactions };
        this.cdr.markForCheck();
      },
      error: () => {}
    });
  }

  parseReactions(reactionsJson: string | undefined): Array<{ emoji: string; count: number; hasMe: boolean }> {
    if (!reactionsJson) return [];
    try {
      const map: { [e: string]: number[] } = JSON.parse(reactionsJson);
      return Object.entries(map)
        .filter(([, users]) => users.length > 0)
        .map(([emoji, users]) => ({ emoji, count: users.length, hasMe: users.includes(this.userId) }));
    } catch { return []; }
  }

  copyMessage(msg: ChatMessage): void {
    if (msg.content) navigator.clipboard.writeText(msg.content).catch(() => {});
    this.closeContextMenu();
  }

  // ── Context menu ───────────────────────────────────────────────────────────
  openContextMenu(event: MouseEvent, msg: ChatMessage): void {
    event.preventDefault();
    this.contextMsgId = msg.id ?? null;
    this.contextX = event.clientX;
    this.contextY = Math.min(event.clientY, window.innerHeight - 180);
    this.closeReactionPicker();
  }
  closeContextMenu(): void { this.contextMsgId = null; }

  // ── Lightbox ───────────────────────────────────────────────────────────────
  openLightbox(url: string): void { this.lightboxUrl = url; }
  closeLightbox(): void           { this.lightboxUrl = null; }

  // ── Helpers ────────────────────────────────────────────────────────────────
  isOwn(msg: ChatMessage): boolean { return Number(msg.userId) === Number(this.userId); }
  canSend(): boolean { return (!!this.newMessage.trim() || !!this.selectedFile) && !this.sending && !this.uploading && !this.isRecording; }
  formatTime(sentAt: string | undefined): string {
    if (!sentAt) return '';
    const d = new Date(sentAt);
    const diff = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diff < 60) return 'now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
  getInitials(name: string): string {
    return name.split(/[\s_\-]+/).filter(w => w.length > 0).map(w => w[0].toUpperCase()).join('').slice(0, 2);
  }
  getAvatarColor(name: string): string {
    const colors = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#06b6d4','#84cc16'];
    let hash = 0;
    for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) & 0xffffffff;
    return colors[Math.abs(hash) % colors.length];
  }
  private scrollToBottom(): void {
    try { this.messagesEnd?.nativeElement.scrollIntoView({ behavior: 'smooth' }); } catch {}
  }

  // ═══════════════════════════════════════════════════════════
  //   VIDEO CALL — WebRTC with broadcast ring
  // ═══════════════════════════════════════════════════════════

  async startCall(audioOnly = false): Promise<void> {
    if (this.callState !== 'idle') return;
    this.callError  = null;
    this.isAudioOnly = audioOnly;
    this.localStream = await this.acquireMedia(audioOnly);
    if (!this.localStream) return;
    this.callState = 'outgoing';
    this.callerId  = this.userId;
    this.cdr.detectChanges();
    this.attachLocalVideo();
    await this.sendSignal({ action: 'ring', callerName: this.username, callerId: this.userId, audioOnly: this.isAudioOnly });
    this.startSignalPolling();
    this.startRingTone();
  }

  async joinCall(audioOnly = false): Promise<void> {
    if (this.joiningInProgress) return;
    this.joiningInProgress = true;
    this.ringError   = null;
    this.isAudioOnly = audioOnly;
    this.stopRingTone();
    clearInterval(this.ringCountdownTimer);
    this.localStream = await this.acquireMedia(audioOnly);
    if (!this.localStream) {
      this.joiningInProgress = false;
      this.cdr.detectChanges();
      return;
    }
    this.callState = 'connecting';
    this.joiningInProgress = false;
    this.cdr.detectChanges();
    this.attachLocalVideo();
    await this.sendSignal({ action: 'join-request', joiningUserId: this.userId, joiningUsername: this.username, targetUserId: this.callerId, audioOnly: this.isAudioOnly });
    this.startSignalPolling();
  }

  /** Try video+audio, auto-fall back to audio-only when camera is busy. */
  private async acquireMedia(forceAudioOnly: boolean): Promise<MediaStream | null> {
    if (!forceAudioOnly) {
      try {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch (err: any) {
        const isCamBusy = err?.name === 'NotReadableError' || err?.name === 'TrackStartError'
                       || err?.name === 'NotFoundError'   || err?.name === 'DevicesNotFoundError';
        if (isCamBusy) {
          // Auto-retry audio only
          this.isAudioOnly = true;
          this.callError   = null;
          this.ringError   = null;
          this.cdr.detectChanges();
          try {
            return await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          } catch (audioErr: any) {
            this.callError = this.mediaErrorMessage(audioErr);
            this.ringError = this.callError;
            this.cdr.detectChanges();
            return null;
          }
        }
        this.callError = this.mediaErrorMessage(err);
        this.ringError = this.callError;
        this.cdr.detectChanges();
        return null;
      }
    }
    // Explicitly audio-only
    try {
      return await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
    } catch (err: any) {
      this.callError = this.mediaErrorMessage(err);
      this.ringError = this.callError;
      this.cdr.detectChanges();
      return null;
    }
  }

  private mediaErrorMessage(err: any): string {
    const name = err?.name ?? '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError')
      return 'Camera / mic access denied. Allow access in browser settings.';
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError')
      return 'No camera or microphone found on this device.';
    if (name === 'NotReadableError' || name === 'TrackStartError')
      return 'Camera or mic is already in use by another application.';
    if (name === 'OverconstrainedError')
      return 'Camera does not meet the required constraints.';
    if (name === 'SecurityError')
      return 'Media access requires a secure (HTTPS) connection.';
    return err?.message ? `Could not start camera: ${err.message}` : 'Camera / microphone unavailable.';
  }

  dismissRing(): void {
    this.stopRingTone();
    clearInterval(this.ringCountdownTimer);
    const prevCallerId = this.callerId;
    this.callState      = 'idle';
    this.incomingCaller = '';
    this.callerId       = null;
    this.ringCountdown  = 30;
    this.ringError      = null;
    this.joiningInProgress = false;
    if (prevCallerId) this.sendSignal({ action: 'decline', userId: this.userId, targetUserId: prevCallerId });
  }

  retryJoin(): void { this.ringError = null; this.joinCall(); }

  private async respondToJoin(joiningUserId: number, joiningUsername: string): Promise<void> {
    this.stopRingTone();
    this.callError = null;
    if (!this.localStream) {
      this.localStream = await this.acquireMedia(this.isAudioOnly);
      if (!this.localStream) { this.callState = 'outgoing'; this.cdr.detectChanges(); return; }
      this.cdr.detectChanges();
      this.attachLocalVideo();
    }
    this.callState = 'connecting';
    this.cdr.detectChanges();
    this.setupPeerConnection(joiningUserId);
    const offer = await this.peerConnection!.createOffer();
    await this.peerConnection!.setLocalDescription(offer);
    await this.sendSignal({ action: 'offer', sdp: offer, targetUserId: joiningUserId });
  }

  async endCall(sendSignalMsg = true): Promise<void> {
    if (sendSignalMsg && this.callState !== 'idle') {
      await this.sendSignal({ action: 'end', callerId: this.callerId });
    }
    this.stopRingTone();
    clearInterval(this.ringCountdownTimer);
    clearInterval(this.signalPollInterval);
    this.peerConnection?.close();
    this.peerConnection = null;
    this.localStream?.getTracks().forEach(t => t.stop());
    this.localStream = null;
    this.remoteStream = null;
    this.screenStream?.getTracks().forEach(t => t.stop());
    this.screenStream = null;
    this.callState = 'idle';
    this.callerId  = null;
    this.incomingCaller = '';
    this.callError = null;
    this.ringError = null;
    this.ringCountdown = 30;
    this.joiningInProgress = false;
    this.isMuted = false;
    this.isCamOff = false;
    this.isScreenSharing = false;
    this.isAudioOnly = false;
    this.iceCandidateQueue = [];
    this.cdr.detectChanges();
  }

  toggleMute(): void {
    this.isMuted = !this.isMuted;
    this.localStream?.getAudioTracks().forEach(t => t.enabled = !this.isMuted);
  }

  toggleCamera(): void {
    this.isCamOff = !this.isCamOff;
    this.localStream?.getVideoTracks().forEach(t => t.enabled = !this.isCamOff);
  }

  async toggleScreenShare(): Promise<void> {
    if (this.isScreenSharing) {
      this.screenStream?.getTracks().forEach(t => t.stop());
      this.screenStream = null;
      this.isScreenSharing = false;
      if (this.localStream) {
        const videoTrack = this.localStream.getVideoTracks()[0];
        this.peerConnection?.getSenders().find(s => s.track?.kind === 'video')?.replaceTrack(videoTrack);
        this.attachLocalVideo();
      }
    } else {
      try {
        this.screenStream = await (navigator.mediaDevices as any).getDisplayMedia({ video: true });
        const screenTrack = this.screenStream!.getVideoTracks()[0];
        this.peerConnection?.getSenders().find(s => s.track?.kind === 'video')?.replaceTrack(screenTrack);
        if (this.localVideoEl?.nativeElement) {
          const screenStream = new MediaStream([screenTrack]);
          this.localVideoEl.nativeElement.srcObject = screenStream;
        }
        this.isScreenSharing = true;
        screenTrack.onended = () => { this.ngZone.run(() => this.toggleScreenShare()); };
      } catch {}
    }
  }

  private attachLocalVideo(): void {
    setTimeout(() => {
      if (this.localVideoEl?.nativeElement && this.localStream) {
        this.localVideoEl.nativeElement.srcObject = this.localStream;
      }
    }, 100);
  }

  private setupPeerConnection(remoteUserId: number): void {
    this.peerConnection = new RTCPeerConnection(this.ICE_SERVERS);
    this.localStream?.getTracks().forEach(t => this.peerConnection!.addTrack(t, this.localStream!));
    this.peerConnection.ontrack = (e) => {
      this.ngZone.run(() => {
        this.remoteStream = e.streams[0];
        setTimeout(() => {
          if (this.remoteVideoEl?.nativeElement) this.remoteVideoEl.nativeElement.srcObject = this.remoteStream;
        }, 100);
      });
    };
    this.peerConnection.onicecandidate = (e) => {
      if (e.candidate) this.sendSignal({ action: 'ice', candidate: e.candidate, targetUserId: remoteUserId });
    };
    this.peerConnection.onconnectionstatechange = () => {
      this.ngZone.run(() => {
        if (this.peerConnection?.connectionState === 'connected') {
          this.callState = 'connected';
          this.cdr.detectChanges();
        } else if (this.peerConnection?.connectionState === 'failed' || this.peerConnection?.connectionState === 'disconnected') {
          this.endCall(false);
        }
      });
    };
  }

  private flushIceCandidateQueue(): void {
    this.iceCandidateQueue.forEach(c => this.peerConnection?.addIceCandidate(new RTCIceCandidate(c)).catch(() => {}));
    this.iceCandidateQueue = [];
  }

  private async sendSignal(payload: object): Promise<void> {
    const msg: ChatMessage = {
      fantasyGameId: this.gameId, userId: this.userId, username: this.username,
      content: JSON.stringify(payload), type: 'signal'
    };
    try { await this.chatService.sendMessage(this.gameId, msg).toPromise(); } catch {}
  }

  private startSignalPolling(): void {
    clearInterval(this.signalPollInterval);
    this.signalPollInterval = setInterval(() => {
      this.chatService.getMessages(this.gameId).subscribe({
        next: (msgs) => {
          msgs.filter(m => m.type === 'signal').forEach(m => {
            if (m.id && this.processedSignalIds.has(m.id)) return;
            if (m.id) this.processedSignalIds.add(m.id);
            this.handleSignalMessage(m);
          });
        },
        error: () => {}
      });
    }, 800);
  }

  private handleSignalMessage(msg: ChatMessage): void {
    if (msg.userId === this.userId) return;
    let payload: any;
    try { payload = JSON.parse(msg.content); } catch { return; }

    switch (payload.action) {
      case 'ring':
        if (this.callState === 'idle') {
          this.ngZone.run(() => {
            this.callerId       = payload.callerId ?? msg.userId;
            this.incomingCaller = payload.callerName ?? msg.username;
            this.isAudioOnly    = !!payload.audioOnly;
            this.callState      = 'ringing';
            this.ringCountdown  = 30;
            this.ringError      = null;
            this.joiningInProgress = false;
            this.startRingTone();
            this.startRingCountdown();
            this.cdr.detectChanges();
            this.startSignalPolling();
          });
        }
        break;

      case 'join-request':
        if (payload.targetUserId === this.userId && this.callState === 'outgoing') {
          this.ngZone.run(() => { this.respondToJoin(payload.joiningUserId, payload.joiningUsername); });
        }
        break;

      case 'offer':
        if (payload.targetUserId === this.userId && this.callState === 'connecting') {
          this.ngZone.run(async () => {
            this.setupPeerConnection(msg.userId);
            await this.peerConnection!.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            this.flushIceCandidateQueue();
            const answer = await this.peerConnection!.createAnswer();
            await this.peerConnection!.setLocalDescription(answer);
            await this.sendSignal({ action: 'answer', sdp: answer, targetUserId: msg.userId });
          });
        }
        break;

      case 'answer':
        if (payload.targetUserId === this.userId && this.peerConnection && this.callState === 'connecting') {
          this.ngZone.run(async () => {
            await this.peerConnection!.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            this.callState = 'connected';
            this.cdr.detectChanges();
          });
        }
        break;

      case 'ice':
        if (payload.targetUserId === this.userId) {
          const candidate = new RTCIceCandidate(payload.candidate);
          if (this.peerConnection?.remoteDescription) {
            this.peerConnection.addIceCandidate(candidate).catch(() => {});
          } else {
            this.iceCandidateQueue.push(payload.candidate);
          }
        }
        break;

      case 'end':
        this.ngZone.run(() => { this.endCall(false); });
        break;

      case 'decline':
        if (payload.targetUserId === this.userId) {
          this.ngZone.run(() => {
            this.callError = `${msg.username} declined the call.`;
            setTimeout(() => { this.endCall(false); }, 2500);
            this.cdr.detectChanges();
          });
        }
        break;
    }
  }

  private startRingTone(): void {
    this.stopRingTone();
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const playChime = () => {
      [880, 660].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        const t = ctx.currentTime + i * 0.15;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.start(t); osc.stop(t + 0.5);
      });
    };
    playChime();
    this.ringIntervalId = setInterval(playChime, 1600);
  }

  private stopRingTone(): void {
    clearInterval(this.ringIntervalId);
    this.ringIntervalId = null;
  }

  private startRingCountdown(): void {
    clearInterval(this.ringCountdownTimer);
    this.ringCountdown = 30;
    this.ringCountdownTimer = setInterval(() => {
      this.ringCountdown--;
      if (this.ringCountdown <= 0) {
        clearInterval(this.ringCountdownTimer);
        this.ngZone.run(() => this.dismissRing());
      }
      this.cdr.markForCheck();
    }, 1000);
  }

  private getAudioCtx(): AudioContext | null {
    if (!this.audioCtx) {
      try { this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { return null; }
    }
    return this.audioCtx;
  }
}
