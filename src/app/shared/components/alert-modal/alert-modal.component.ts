import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertService, AlertOptions } from '../../services/alert.service';

@Component({
  selector: 'app-alert-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="alert" class="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all duration-300">
      <div class="relative w-full max-w-md transform overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl transition-all p-8 flex flex-col items-center">
        <!-- Dynamic Icon Container -->
        <div [ngClass]="getIconBgClass()" class="mb-6 flex h-16 w-16 items-center justify-center rounded-full border">
          <svg [ngClass]="getIconColorClass()" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
            <path *ngIf="alert.type === 'error' || alert.type === 'warning'" stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            <path *ngIf="alert.type === 'success'" stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            <path *ngIf="alert.type === 'info'" stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <h2 class="text-2xl font-bold text-white mb-2 text-center">{{ alert.title }}</h2>
        <p class="text-slate-400 text-center mb-8 leading-relaxed">
          {{ alert.message }}
        </p>

        <button 
          (click)="close()"
          [ngClass]="getButtonClass()"
          class="w-full text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg"
        >
          OK
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class AlertModalComponent implements OnInit {
  alert: AlertOptions | null = null;

  constructor(private alertService: AlertService) {}

  ngOnInit(): void {
    this.alertService.getAlert().subscribe(alert => {
      this.alert = alert;
    });
  }

  getIconBgClass(): string {
    switch (this.alert?.type) {
      case 'success': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'warning': return 'bg-amber-500/10 border-amber-500/20';
      case 'info': return 'bg-blue-500/10 border-blue-500/20';
      default: return 'bg-red-500/10 border-red-500/20';
    }
  }

  getIconColorClass(): string {
    switch (this.alert?.type) {
      case 'success': return 'text-emerald-500';
      case 'warning': return 'text-amber-500';
      case 'info': return 'text-blue-500';
      default: return 'text-red-500';
    }
  }

  getButtonClass(): string {
    switch (this.alert?.type) {
      case 'success': return 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20';
      case 'warning': return 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20';
      case 'info': return 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20';
      default: return 'bg-red-600 hover:bg-red-700 shadow-red-600/20';
    }
  }

  close(): void {
    this.alertService.clearAlert();
  }
}
