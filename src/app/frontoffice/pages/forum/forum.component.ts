import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../auth/services/auth.service';
import { ForumService, ForumThread } from '../../../shared/services/forum.service';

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
  loading = false;
  saving = false;
  error: string | null = null;
  success: string | null = null;

  searchTerm = '';
  selected: ForumThread | null = null;
  composerOpen = false;
  editingId: number | null = null;

  readonly composeForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    content: ['', [Validators.required]]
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
          this.forums = [...list].sort((a, b) => {
            const ta = new Date(a.createdAt).getTime();
            const tb = new Date(b.createdAt).getTime();
            return tb - ta;
          });
          if (this.selected) {
            const fresh = this.forums.find((f) => f.id === this.selected!.id);
            this.selected = fresh ?? null;
          }
        },
        error: (err) => {
          const msg = err?.error?.message || err?.statusText || 'Failed to load forum';
          this.error = String(msg);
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
    if (!this.auth.isAuthenticated) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/forum' } });
      return;
    }
    this.editingId = null;
    this.composeForm.reset();
    this.composerOpen = true;
    this.selected = null;
  }

  closeComposer(): void {
    this.composerOpen = false;
    this.editingId = null;
    this.composeForm.reset();
  }

  selectThread(f: ForumThread): void {
    this.composerOpen = false;
    this.editingId = null;
    this.forumApi.getById(f.id).subscribe({
      next: (detail) => (this.selected = detail),
      error: () => (this.selected = f)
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
    this.selected = null;
    this.editingId = f.id;
    this.composerOpen = true;
    this.composeForm.patchValue({ title: f.title, content: f.content });
  }

  submitCompose(): void {
    this.success = null;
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
      const existing = this.forums.find((x) => x.id === this.editingId);
      authorId = existing?.authorId ?? s.userId;
    }
    const payload = { title: title.trim(), content: content.trim(), authorId };

    this.saving = true;
    const req =
      this.editingId != null
        ? this.forumApi.update(this.editingId, payload)
        : this.forumApi.create(payload);

    req.pipe(finalize(() => (this.saving = false))).subscribe({
      next: () => {
        this.success = this.editingId != null ? 'Post updated.' : 'Post published.';
        this.closeComposer();
        this.load();
      },
      error: (err) => {
        const msg = err?.error?.message || err?.statusText || 'Save failed';
        this.error = String(msg);
      }
    });
  }

  deleteThread(f: ForumThread): void {
    if (!this.canEdit(f)) return;
    if (!confirm(`Delete “${f.title}”? This cannot be undone.`)) return;
    this.forumApi.delete(f.id).subscribe({
      next: () => {
        if (this.selected?.id === f.id) this.selected = null;
        this.load();
        this.success = 'Post deleted.';
      },
      error: (err) => {
        const msg = err?.error?.message || err?.statusText || 'Delete failed';
        this.error = String(msg);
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
    return `User #${f.authorId}`;
  }
}
