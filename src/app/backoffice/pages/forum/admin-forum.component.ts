import { Component, OnInit, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { ForumService, ForumThread } from '../../../shared/services/forum.service';
import { httpErrorMessage } from '../../../shared/utils/http-error.util';

@Component({
  selector: 'app-admin-forum',
  templateUrl: './admin-forum.component.html',
  styleUrl: './admin-forum.component.css'
})
export class AdminForumComponent implements OnInit {
  private readonly forumApi = inject(ForumService);

  forums: ForumThread[] = [];
  rows: ForumThread[] = [];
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
            const sa = (a.likeCount ?? 0) - (a.dislikeCount ?? 0);
            const sb = (b.likeCount ?? 0) - (b.dislikeCount ?? 0);
            if (sb !== sa) return sb - sa;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });
          this.rows = this.flatten(this.forums).sort((a, b) => {
            const ta = new Date(a.createdAt).getTime();
            const tb = new Date(b.createdAt).getTime();
            return tb - ta;
          });
        },
        error: (err) => {
          this.error = httpErrorMessage(err, 'Failed to load forums.');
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
          this.error = null;
          this.success = `Post #${f.id} deleted.`;
          this.rows = this.rows.filter((x) => x.id !== f.id);
          this.forums = this.forums.filter((x) => x.id !== f.id);
          this.load();
        },
        error: (err) => {
          this.error = httpErrorMessage(err, 'Delete failed.');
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

  authorLabel(f: ForumThread): string {
    return f.authorUsername?.trim() || `#${f.authorId}`;
  }

  replyLabel(f: ForumThread): string {
    if (!f.parentId) return 'Thread';
    return `Reply to ${f.replyToAuthorUsername?.trim() || `#${f.replyToAuthorId}`}`;
  }

  moodLabel(f: ForumThread): string {
    const m = f.sentimentMood?.trim();
    if (!m) return '—';
    return m.charAt(0) + m.slice(1).toLowerCase();
  }

  moodBadgeClass(f: ForumThread): string {
    const m = (f.sentimentMood ?? '').toUpperCase();
    if (m === 'HAPPY') return 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100';
    if (m === 'NEUTRAL') return 'border-slate-400/30 bg-slate-500/15 text-slate-200';
    if (m === 'SAD') return 'border-sky-400/35 bg-sky-500/15 text-sky-100';
    if (m === 'MAD') return 'border-rose-400/35 bg-rose-500/15 text-rose-100';
    return 'border-white/10 bg-white/5 text-slate-300/70';
  }

  private flatten(nodes: ForumThread[]): ForumThread[] {
    return nodes.flatMap((node) => [node, ...this.flatten(node.replies)]);
  }
}
