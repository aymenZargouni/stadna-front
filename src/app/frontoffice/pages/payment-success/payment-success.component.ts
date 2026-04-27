import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { BookingService } from '../../../shared/services/booking.service';

@Component({
  selector: 'app-payment-success',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex items-center justify-center min-h-[60vh]">
      <div class="bg-slate-900/50 border border-slate-700 rounded-2xl p-8 max-w-md w-full text-center">
        
        @if (isLoading) {
          <div class="inline-block animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-emerald-500 mb-4"></div>
          <h2 class="text-2xl font-bold text-white mb-2">Verifying Payment...</h2>
          <p class="text-slate-400">Please wait while we confirm your transaction securely.</p>
        } @else if (isSuccess) {
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-500 mb-4">
            <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 class="text-2xl font-bold text-white mb-2">Payment Successful!</h2>
          <p class="text-slate-400 mb-6">Your booking has been officially confirmed. We have sent you a receipt.</p>
          <button (click)="goToBookings()" class="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors">
            Return to My Bookings
          </button>
        } @else {
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/20 text-red-500 mb-4">
             <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
             </svg>
          </div>
          <h2 class="text-2xl font-bold text-white mb-2">Verification Failed</h2>
          <p class="text-slate-400 mb-6">{{ errorMessage }}</p>
          <button (click)="goToBookings()" class="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">
            Return to My Bookings
          </button>
        }
      </div>
    </div>
  `
})
export class PaymentSuccessComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private bookingService = inject(BookingService);

  isLoading = true;
  isSuccess = false;
  errorMessage = 'We could not verify your payment session.';

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      const sessionId = params['session_id'];
      const bookingId = params['booking_id'];

      if (sessionId && bookingId) {
        this.verifyPayment(sessionId, Number(bookingId));
      } else {
        this.isLoading = false;
        this.errorMessage = 'Missing validation parameters. Your receipt may be lost.';
      }
    });
  }

  verifyPayment(sessionId: string, bookingId: number) {
    this.bookingService.verifyPaymentSession(sessionId, bookingId).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success) {
          this.isSuccess = true;
        } else {
          this.errorMessage = 'Stripe payment was not fully captured. Please try again.';
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.error || 'Verification failed. Contact support.';
      }
    });
  }

  goToBookings() {
    this.router.navigate(['/my-bookings']);
  }
}
