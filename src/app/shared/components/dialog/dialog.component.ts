import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogService } from '../../services/dialog.service';
import { DialogState } from '../../models/dialog.model';
import { animate, style, transition, trigger } from '@angular/animations';

@Component({
  selector: 'app-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="state && state.show" 
         class="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-hidden"
         [@backdrop]>
      <!-- Backdrop -->
      <div class="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" (click)="onCancel()"></div>

      <!-- Dialog Modal -->
      <div class="relative w-full max-w-md rounded-2xl border border-white/10 bg-slate-950/90 p-6 shadow-2xl"
           [@modal]>
        <!-- Decorative Glow -->
        <div class="absolute -top-12 -right-12 h-24 w-24 rounded-full opacity-20 blur-2xl"
             [ngClass]="{
               'bg-emerald-500': state.type === 'success' || state.type === 'info',
               'bg-red-500': state.type === 'error',
               'bg-orange-500': state.type === 'warning' || state.type === 'confirm'
             }"></div>

        <!-- Header with Icon -->
        <div class="mb-4 flex flex-col items-center text-center">
          <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-full border"
               [ngClass]="{
                 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400': state.type === 'success' || state.type === 'info',
                 'border-red-500/20 bg-red-500/10 text-red-400': state.type === 'error',
                 'border-orange-500/20 bg-orange-500/10 text-orange-400': state.type === 'warning' || state.type === 'confirm'
               }">
            <!-- Icons mapping -->
            <ng-container [ngSwitch]="state.type">
              <!-- Success -->
              <svg *ngSwitchCase="'success'" class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
              </svg>
              <!-- Error -->
              <svg *ngSwitchCase="'error'" class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <!-- Warning/Confirm -->
              <svg *ngSwitchCase="'warning'" class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <svg *ngSwitchCase="'confirm'" class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <!-- Default Info -->
              <svg *ngDefault class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </ng-container>
          </div>
          
          <h3 class="text-xl font-bold text-slate-50">{{ state.title }}</h3>
          <p class="mt-2 text-sm text-slate-200/70 leading-relaxed">{{ state.message }}</p>
        </div>

        <!-- Actions -->
        <div class="mt-6 flex flex-col gap-2">
          <button (click)="onConfirm()"
                  class="w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-all shadow-lg active:scale-95"
                  [ngClass]="{
                    'bg-emerald-500 text-slate-950 hover:bg-emerald-400 hover:shadow-emerald-500/25': state.type === 'success' || state.type === 'info',
                    'bg-red-500 text-slate-50 hover:bg-red-400 hover:shadow-red-500/25': state.type === 'error',
                    'bg-orange-500 text-slate-950 hover:bg-orange-400 hover:shadow-orange-500/25': state.type === 'warning' || state.type === 'confirm'
                  }">
            {{ state.confirmText || 'OK' }}
          </button>
          
          <button *ngIf="state.cancelText"
                  (click)="onCancel()"
                  class="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-medium text-slate-200 transition-all hover:bg-white/10 active:scale-95">
            {{ state.cancelText }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `],
  animations: [
    trigger('backdrop', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('200ms ease-out', style({ opacity: 1 }))
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ opacity: 0 }))
      ])
    ]),
    trigger('modal', [
      transition(':enter', [
        style({ transform: 'scale(0.95) translateY(10px)', opacity: 0 }),
        animate('250ms cubic-bezier(0.16, 1, 0.3, 1)', style({ transform: 'scale(1) translateY(0)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ transform: 'scale(0.95) translateY(5px)', opacity: 0 }))
      ])
    ])
  ]
})
export class DialogComponent {
  state?: DialogState;

  constructor(private dialogService: DialogService) {
    this.dialogService.dialogState$.subscribe(state => {
      this.state = state;
    });
  }

  onConfirm() {
    this.dialogService.close(true);
  }

  onCancel() {
    this.dialogService.close(false);
  }
}
