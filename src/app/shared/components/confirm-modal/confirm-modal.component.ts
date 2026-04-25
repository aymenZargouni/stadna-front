import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertService, ConfirmOptions } from '../../services/alert.service';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="confirm" class="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all duration-300">
      <div class="relative w-full max-w-md transform overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl transition-all p-8 flex flex-col items-center">
        <!-- Question Icon Container -->
        <div class="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/10 border border-blue-500/20">
          <svg class="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <h2 class="text-2xl font-bold text-white mb-2 text-center">{{ confirm.title }}</h2>
        <p class="text-slate-400 text-center mb-8 leading-relaxed">
          {{ confirm.message }}
        </p>

        <div class="flex gap-4 w-full">
          <button 
            (click)="onCancel()"
            class="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {{ confirm.cancelText }}
          </button>
          <button 
            (click)="onConfirm()"
            class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-600/20"
          >
            {{ confirm.confirmText }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ConfirmModalComponent implements OnInit {
  confirm: ConfirmOptions | null = null;

  constructor(private alertService: AlertService) {}

  ngOnInit(): void {
    this.alertService.getConfirm().subscribe(options => {
      this.confirm = options;
    });
  }

  onConfirm(): void {
    this.alertService.resolveConfirm(true);
  }

  onCancel(): void {
    this.alertService.resolveConfirm(false);
  }
}
