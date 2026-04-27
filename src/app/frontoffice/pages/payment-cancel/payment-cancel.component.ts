import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-payment-cancel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center justify-center min-h-[60vh]">
      <div class="bg-slate-900/50 border border-slate-700 rounded-2xl p-8 max-w-md w-full text-center">
        
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/20 text-amber-500 mb-4">
          <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        
        <h2 class="text-2xl font-bold text-white mb-2">Payment Cancelled</h2>
        <p class="text-slate-400 mb-6">You cancelled the checkout process. Your booking is still saved as PENDING until the 1-hour expiration timer runs out.</p>
        
        <button (click)="goToBookings()" class="px-6 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors">
          Return to My Bookings
        </button>
        
      </div>
    </div>
  `
})
export class PaymentCancelComponent {
  private router = inject(Router);

  goToBookings() {
    this.router.navigate(['/my-bookings']);
  }
}
