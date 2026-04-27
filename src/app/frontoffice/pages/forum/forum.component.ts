import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../auth/services/auth.service';
import {
  ForumService,
  ForumThread,
  ForumVoteResult
} from '../../../shared/services/forum.service';
import { httpErrorMessage } from '../../../shared/utils/http-error.util';

@Component({
  selector: 'app-forum',
  templateUrl: './forum.component.html',
  styleUrl: './forum.component.css'
})
export class ForumComponent implements OnInit {
  private readonly forumApi = inject(ForumService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  forums: ForumThread[] = [];
  /** Optimistic lock while POST /vote is in flight */
  votingId: number | null = null;
  loading = false;
  saving = false;
  error: string | null = null;
  success: string | null = null;
  /** API errors for the compose form (kept separate from global `error` when list loaded ok). */
  composeError: string | null = null;
  composeSubmitted = false;

  searchTerm = '';
  selected: ForumThread | null = null;
  composerOpen = false;
  editingId: number | null = null;
  replyParentId: number | null = null;

  readonly composeForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    content: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(20000)]]
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = null;
    this.forumApi
      .getAll()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (list) => {
          // Server sorts threads by likes (then recency)
          this.forums = [...list];
          if (this.selected) {
            const fresh = this.forums.find((f) => f.id === this.selected!.id);
            this.selected = fresh ?? null;
          }
        },
        error: (err) => {
          this.error = httpErrorMessage(err, 'Failed to load forum.');
        }
      });
  }

  get filteredForums(): ForumThread[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.forums;
    return this.forums.filter(
      (f) => f.title.toLowerCase().includes(q) || f.content.toLowerCase().includes(q)
    );
  }

  openComposer(): void {
    this.success = null;
    this.composeError = null;
    this.composeSubmitted = false;
    if (!this.auth.isAuthenticated) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/forum' } });
      return;
    }
    this.editingId = null;
    this.replyParentId = null;
    this.composeForm.reset();
    this.composerOpen = true;
    this.selected = null;
  }

  /** Replies always attach to the thread root (selected post), not to another reply. */
  openReplyToThread(): void {
    const thread = this.selected;
    if (!thread) return;
    this.success = null;
    this.composeError = null;
    this.composeSubmitted = false;
    if (!this.auth.isAuthenticated) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/forum' } });
      return;
    }
    this.editingId = null;
    this.replyParentId = thread.id;
    this.composeForm.reset({
      title: thread.title,
      content: ''
    });
    this.composerOpen = true;
  }

  closeComposer(): void {
    this.composerOpen = false;
    this.editingId = null;
    this.replyParentId = null;
    this.composeSubmitted = false;
    this.composeError = null;
    this.composeForm.reset();
  }

  selectThread(f: ForumThread): void {
    this.composerOpen = false;
    this.editingId = null;
    this.error = null;
    this.forumApi.getById(f.id).subscribe({
      next: (detail) => (this.selected = detail),
      error: (err) => {
        this.selected = f;
        this.error = httpErrorMessage(err, 'Could not refresh this post from the server.');
      }
    });
  }

  clearSelection(): void {
    this.selected = null;
  }

  canEdit(f: ForumThread): boolean {
    const s = this.auth.session;
    if (!s) return false;
    if (f.authorId === s.userId) return true;
    return s.role === 'ADMIN' || s.role === 'STADIUM_OWNER';
  }

  startEdit(f: ForumThread): void {
    if (!this.canEdit(f)) return;
    this.editingId = f.id;
    this.replyParentId = f.parentId ?? null;
    this.composerOpen = true;
    this.composeSubmitted = false;
    this.composeError = null;
    this.composeForm.patchValue({ title: f.title, content: f.content });
  }

  submitCompose(): void {
    this.success = null;
    this.composeError = null;
    this.composeSubmitted = true;
    if (this.composeForm.invalid) {
      this.composeForm.markAllAsTouched();
      return;
    }
    const s = this.auth.session;
    if (!s) {
      void this.router.navigate(['/login']);
      return;
    }
    const { title, content } = this.composeForm.getRawValue();
    let authorId = s.userId;
    if (this.editingId != null) {
      const existing = this.findById(this.editingId);
      authorId = existing?.authorId ?? s.userId;
    }
    const payload = {
      title: this.replyParentId != null ? (title.trim() || null) : title.trim(),
      content: content.trim(),
      authorId,
      parentId: this.replyParentId
    };

    this.saving = true;
    const req =
      this.editingId != null
        ? this.forumApi.update(this.editingId, payload)
        : this.forumApi.create(payload);

    req.pipe(finalize(() => (this.saving = false))).subscribe({
      next: () => {
        const wasEdit = this.editingId != null;
        const wasReply = this.replyParentId != null;
        this.error = null;
        this.composeError = null;
        this.success = wasEdit ? 'Post updated.' : wasReply ? 'Reply posted.' : 'Post published.';
        this.closeComposer();
        this.load();
      },
      error: (err) => {
        this.composeError = httpErrorMessage(err, 'Could not save the post.');
      }
    });
  }

  deleteThread(f: ForumThread): void {
    if (!this.canEdit(f)) return;
    if (!confirm(`Delete “${f.title}”? This cannot be undone.`)) return;
    this.forumApi.delete(f.id).subscribe({
      next: () => {
        this.error = null;
        if (this.selected?.id === f.id) this.selected = null;
        this.load();
        this.success = 'Post deleted.';
      },
      error: (err) => {
        this.error = httpErrorMessage(err, 'Delete failed.');
      }
    });
  }

  formatDate(iso: string): string {
    try {
      const d = new Date(iso);
      return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    } catch {
      return iso;
    }
  }

  authorLabel(f: ForumThread): string {
    const s = this.auth.session;
    if (s && f.authorId === s.userId) return 'You';
    return f.authorUsername?.trim() || `User #${f.authorId}`;
  }

  isReplyMode(): boolean {
    return this.replyParentId != null;
  }

  threadReplyCount(f: ForumThread): number {
    return f.replies?.length ?? 0;
  }

  isAdminPost(f: ForumThread): boolean {
    return f.authorRole === 'ADMIN';
  }

  replyCardClass(reply: ForumThread): string {
    const base =
      'rounded-xl border p-4 transition-colors';
    if (this.isAdminPost(reply)) {
      return `${base} border-amber-400/45 bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-transparent shadow-[inset_0_1px_0_0_rgba(251,191,36,0.12)] ring-1 ring-amber-400/25`;
    }
    return `${base} border-white/10 bg-black/10`;
  }

  trackByForumId(_: number, forum: ForumThread): number {
    return forum.id;
  }

  netScore(f: ForumThread): number {
    return (f.likeCount ?? 0) - (f.dislikeCount ?? 0);
  }

  /** Avoid `>` in templates (breaks HTML parsing around `<div ...>`). */
  scorePositive(f: ForumThread): boolean {
    return this.netScore(f) > 0;
  }

  scoreNegative(f: ForumThread): boolean {
    return this.netScore(f) < 0;
  }

  scoreNeutral(f: ForumThread): boolean {
    return this.netScore(f) === 0;
  }

  castVote(target: ForumThread, next: 'LIKE' | 'DISLIKE' | 'NONE'): void {
    if (!this.auth.isAuthenticated) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/forum' } });
      return;
    }
    this.votingId = target.id;
    this.forumApi.vote(target.id, next).subscribe({
      next: (r) => {
        this.applyVoteResult(r);
        this.votingId = null;
      },
      error: (err) => {
        this.votingId = null;
        this.error = httpErrorMessage(err, 'Vote failed.');
      }
    });
  }

  /** Reddit-style: same arrow again clears the vote */
  toggleLike(f: ForumThread): void {
    const next: 'LIKE' | 'DISLIKE' | 'NONE' = f.userVote === 'LIKE' ? 'NONE' : 'LIKE';
    this.castVote(f, next);
  }

  toggleDislike(f: ForumThread): void {
    const next: 'LIKE' | 'DISLIKE' | 'NONE' = f.userVote === 'DISLIKE' ? 'NONE' : 'DISLIKE';
    this.castVote(f, next);
  }

  private applyVoteResult(r: ForumVoteResult): void {
    const uv = r.userVote === 'LIKE' || r.userVote === 'DISLIKE' ? r.userVote : undefined;
    const patch = (n: ForumThread | null | undefined): void => {
      if (!n) return;
      if (n.id === r.id) {
        n.likeCount = r.likeCount;
        n.dislikeCount = r.dislikeCount;
        n.userVote = uv;
      }
      for (const c of n.replies ?? []) patch(c);
    };
    for (const root of this.forums) patch(root);
    patch(this.selected);
  }

  private findById(id: number): ForumThread | null {
    const stack = [...this.forums];
    while (stack.length) {
      const current = stack.pop()!;
      if (current.id === id) return current;
      stack.push(...current.replies);
    }
    return null;
  }
}
