import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { ForumService, ForumThread } from '../../../shared/services/forum.service';

@Component({
  selector: 'app-admin-forum',
  templateUrl: './admin-forum.component.html',
  styleUrl: './admin-forum.component.css'
})
export class AdminForumComponent implements OnInit {
  private readonly forumApi = inject(ForumService);

  forums: ForumThread[] = [];
  loading = false;
  deletingId: number | null = null;
  error: string | null = null;
  success: string | null = null;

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
        },
        error: (err) => {
          const msg = err?.error?.message || err?.statusText || 'Failed to load forums';
          this.error = String(msg);
        }
      });
  }

  deleteForum(f: ForumThread): void {
    this.success = null;
    if (!confirm(`Delete forum post #${f.id} “${f.title}”? This cannot be undone.`)) {
      return;
    }
    this.deletingId = f.id;
    this.forumApi
      .delete(f.id)
      .pipe(finalize(() => (this.deletingId = null)))
      .subscribe({
        next: () => {
          this.success = `Post #${f.id} deleted.`;
          this.forums = this.forums.filter((x) => x.id !== f.id);
        },
        error: (err) => {
          const msg = err?.error?.message || err?.statusText || 'Delete failed';
          this.error = String(msg);
        }
      });
  }

  formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    } catch {
      return iso;
    }
  }

  preview(content: string, max = 120): string {
    const t = content?.replace(/\s+/g, ' ').trim() ?? '';
    return t.length <= max ? t : `${t.slice(0, max)}…`;
  }
}
