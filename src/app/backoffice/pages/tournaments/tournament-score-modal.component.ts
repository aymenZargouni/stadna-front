import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-tournament-score-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all duration-300">
      <div class="relative w-full max-w-md transform overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl transition-all p-8 flex flex-col items-center animate-in zoom-in-95 duration-200">
        
        <!-- Icon (Trophy/Goal) -->
        <div class="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <svg class="h-8 w-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>

        <h2 class="text-2xl font-bold text-white mb-2 text-center">Update Match Score</h2>
        <p class="text-slate-400 text-center mb-8 text-sm">Enter the final result for this tournament game.</p>

        <!-- Score Inputs -->
        <div class="flex items-center justify-between gap-6 w-full mb-8">
            <!-- Home Team -->
            <div class="flex-1 text-center">
              <label class="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 truncate">{{ homeTeamName }}</label>
              <input type="number" [(ngModel)]="homeScore" min="0"
                     class="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-4 text-center text-3xl font-black text-white focus:border-emerald-500/50 outline-none transition-all shadow-inner">
            </div>

            <div class="text-2xl font-black text-slate-700 mt-6">:</div>

            <!-- Away Team -->
            <div class="flex-1 text-center">
              <label class="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 truncate">{{ awayTeamName }}</label>
              <input type="number" [(ngModel)]="awayScore" min="0"
                     class="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-4 text-center text-3xl font-black text-white focus:border-emerald-500/50 outline-none transition-all shadow-inner">
            </div>
        </div>

        <!-- Buttons (Matching your ConfirmModal) -->
        <div class="flex gap-4 w-full">
          <button 
            (click)="onCancel()"
            class="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Cancel
          </button>
          <button 
            (click)="onConfirm()"
            class="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-emerald-600/20"
          >
            Save Result
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    input::-webkit-outer-spin-button,
    input::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
  `]
})
export class TournamentScoreModalComponent implements OnInit {
  @Input() homeTeamName: string = '';
  @Input() awayTeamName: string = '';
  @Input() initialHomeScore: number | null = null;
  @Input() initialAwayScore: number | null = null;

  @Output() confirm = new EventEmitter<{homeScore: number, awayScore: number}>();
  @Output() cancel = new EventEmitter<void>();

  homeScore: number = 0;
  awayScore: number = 0;

  ngOnInit() {
    this.homeScore = this.initialHomeScore || 0;
    this.awayScore = this.initialAwayScore || 0;
  }

  onConfirm() {
    this.confirm.emit({
      homeScore: this.homeScore,
      awayScore: this.awayScore
    });
  }

  onCancel() {
    this.cancel.emit();
  }
}
