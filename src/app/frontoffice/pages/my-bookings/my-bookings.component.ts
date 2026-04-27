import { Component } from '@angular/core';
import { BookingService } from '../../../shared/services/booking.service';
import { Booking, CreateBookingRequest } from '../../../shared/models/booking.model';
import { StadiumService } from '../../../shared/services/stadium.service';
import { Stadium } from '../../../shared/models/stadium.model';
import { AuthService } from '../../../auth/services/auth.service';
import { BookingQueue } from '../../../shared/services/booking.service';
import { DialogService } from '../../../shared/services/dialog.service';

@Component({
  selector: 'app-my-bookings',
  templateUrl: './my-bookings.component.html',
  styleUrl: './my-bookings.component.css'
})
export class MyBookingsComponent {
  bookings: Booking[] = [];
  queueEntries: BookingQueue[] = [];
  stadiums: Stadium[] = [];
  isLoading = false;
  showEditForm = false;
  editingBooking: Booking | null = null;
  refreshInterval: any;

  // Edit form data
  editBookingData: CreateBookingRequest = {
    userId: 0,
    stadiumId: 0,
    bookingDate: '',
    startTime: '',
    endTime: '',
    totalPrice: 0
  };

  constructor(
    private bookingService: BookingService,
    private stadiumService: StadiumService,
    private authService: AuthService,
    private dialogService: DialogService
  ) {}

  ngOnInit() {
    this.loadMyBookings();
    this.loadStadiums();
    
    // Refresh UI every minute for accurate countdown timers
    this.refreshInterval = setInterval(() => {
      // Just trigger change detection for timers
    }, 60000);
  }

  ngOnDestroy() {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }

  get canManageBookings(): boolean {
    return this.authService.isAuthenticated;
  }

  loadMyBookings() {
    if (!this.canManageBookings) {
      return;
    }
    
    this.isLoading = true;
    const userId = this.authService.session?.userId;
    
    if (userId) {
      // Load both bookings and queue entries
      this.bookingService.getBookingsByUserId(userId).subscribe({
        next: (bookingsData) => {
          this.bookings = bookingsData;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading bookings:', error);
          this.isLoading = false;
        }
      });

      this.bookingService.getUserQueueEntries(userId).subscribe({
        next: (queueData) => {
          this.queueEntries = queueData;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading queue entries:', error);
          this.isLoading = false;
        }
      });
    }
  }

  loadStadiums() {
    this.stadiumService.getAllStadiums().subscribe({
      next: (data) => {
        this.stadiums = data;
      },
      error: (error) => {
        console.error('Error loading stadiums:', error);
      }
    });
  }

  getStadiumName(stadiumId: number): string {
    const stadium = this.stadiums.find(s => s.id === stadiumId);
    return stadium?.name || 'Unknown Stadium';
  }

  getStadiumLocation(stadiumId: number): string {
    const stadium = this.stadiums.find(s => s.id === stadiumId);
    return stadium?.location || '';
  }

  getStadium(stadiumId: number): Stadium | undefined {
    return this.stadiums.find(s => s.id === stadiumId);
  }

  openEditForm(booking: Booking) {
    this.editingBooking = booking;
    this.editBookingData = {
      userId: booking.userId,
      stadiumId: booking.stadiumId,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      totalPrice: booking.totalPrice
    };
    this.showEditForm = true;
  }

  closeEditForm() {
    this.showEditForm = false;
    this.editingBooking = null;
    this.resetEditForm();
  }

  resetEditForm() {
    this.editBookingData = {
      userId: this.authService.session?.userId || 0,
      stadiumId: 0,
      bookingDate: '',
      startTime: '',
      endTime: '',
      totalPrice: 0
    };
  }

  onEditTimeChange() {
    this.calculateEditTotalPrice();
  }

  calculateEditTotalPrice() {
    if (this.editingBooking) {
      const stadium = this.getStadium(this.editBookingData.stadiumId);
      if (stadium && this.editBookingData.startTime && this.editBookingData.endTime) {
        const start = this.parseTime(this.editBookingData.startTime);
        const end = this.parseTime(this.editBookingData.endTime);
        const hours = (end - start) / (1000 * 60 * 60);
        this.editBookingData.totalPrice = hours * stadium.pricePerHour;
      }
    }
  }

  parseTime(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return new Date(0, 0, 0, hours, minutes).getTime();
  }

  updateBooking() {
    if (!this.editingBooking || !this.editingBooking.id) {
      this.dialogService.alert('No booking selected for editing.', 'Error', 'error');
      return;
    }

    if (!this.editBookingData.bookingDate || !this.editBookingData.startTime || !this.editBookingData.endTime) {
      this.dialogService.alert('Please fill in all required fields (date, start time, end time)', 'Missing Fields', 'warning');
      return;
    }

    // Validate time
    const start = this.parseTime(this.editBookingData.startTime);
    const end = this.parseTime(this.editBookingData.endTime);
    if (end <= start) {
      this.dialogService.alert('End time must be after start time.', 'Invalid Time', 'error');
      return;
    }

    // Check if booking time is within stadium operating hours
    const stadium = this.getStadium(this.editBookingData.stadiumId);
    if (stadium) {
      const stadiumOpen = this.parseTime(stadium.openingTime);
      const stadiumClose = this.parseTime(stadium.closingTime);
      
      if (start < stadiumOpen || end > stadiumClose) {
        this.dialogService.alert(`Booking time must be within stadium operating hours (${stadium.openingTime} - ${stadium.closingTime})`, 'Outside Hours', 'error');
        return;
      }
    }

    this.isLoading = true;
    
    this.bookingService.updateBooking(this.editingBooking.id, this.editBookingData).subscribe({
      next: (updatedBooking) => {
        const index = this.bookings.findIndex(b => b.id === updatedBooking.id);
        if (index !== -1) {
          this.bookings[index] = updatedBooking;
        }
        this.closeEditForm();
        this.isLoading = false;
        this.dialogService.alert('Booking updated successfully!', 'Success', 'success');
      },
      error: (error) => {
        console.error('Error updating booking:', error);
        this.isLoading = false;
        this.dialogService.alert('Error updating booking. Please try again.', 'Error', 'error');
      }
    });
  }

  confirmPayment(booking: Booking) {
    if (!booking.id) return;
    
    this.isLoading = true;
    this.bookingService.createCheckoutSession(booking.id).subscribe({
      next: (response) => {
        if (response.url) {
          window.location.href = response.url;
        } else {
          this.isLoading = false;
          this.dialogService.alert('Failed to get payment URL', 'Error', 'error');
        }
      },
      error: (error) => {
        console.error('Error initiating payment:', error);
        this.isLoading = false;
        this.dialogService.alert(error.error?.error || 'Failed to initiate payment.', 'Error', 'error');
      }
    });
  }

  getTimeRemaining(createdAt: string): string {
    const createdDate = new Date(createdAt);
    const expiryDate = new Date(createdDate.getTime() + 60 * 60 * 1000); // +1 hour
    const now = new Date();
    
    const diffMs = expiryDate.getTime() - now.getTime();
    if (diffMs <= 0) return 'Expired';
    
    const mins = Math.floor(diffMs / (1000 * 60));
    const secs = Math.floor((diffMs % (1000 * 60)) / 1000);
    
    return `${mins}m ${secs}s`;
  }

  isExpired(createdAt: string): boolean {
    const createdDate = new Date(createdAt);
    const expiryDate = new Date(createdDate.getTime() + 60 * 60 * 1000);
    return new Date() > expiryDate;
  }

  async cancelBooking(booking: Booking) {
    const confirmed = await this.dialogService.confirm(
      `Are you sure you want to cancel your booking at ${this.getStadiumName(booking.stadiumId)} on ${booking.bookingDate}?`,
      'Confirm Cancellation',
      { confirmText: 'Yes, Cancel it', cancelText: 'No, Keep it', type: 'warning' }
    );

    if (confirmed) {
      this.isLoading = true;
      this.bookingService.deleteBooking(booking.id!).subscribe({
        next: () => {
          this.bookings = this.bookings.filter(b => b.id !== booking.id);
          this.isLoading = false;
          this.dialogService.alert('Booking cancelled successfully!', 'Cancelled', 'success');
        },
        error: (error) => {
          console.error('Error cancelling booking:', error);
          this.isLoading = false;
          this.dialogService.alert('Error cancelling booking. Please try again.', 'Error', 'error');
        }
      });
    }
  }

  getStatusColor(status: string): string {
    switch (status.toLowerCase()) {
      case 'confirmed':
        return 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/20';
      case 'pending':
        return 'bg-amber-500/15 text-amber-200 ring-amber-400/20';
      case 'cancelled':
        return 'bg-rose-500/15 text-rose-200 ring-rose-400/20';
      case 'completed':
        return 'bg-blue-500/15 text-blue-200 ring-blue-400/20';
      default:
        return 'bg-slate-500/15 text-slate-200 ring-slate-400/20';
    }
  }

  isBookingEditable(booking: Booking): boolean {
    // Allow editing for pending and confirmed bookings
    // Don't allow editing for cancelled or completed bookings
    return ['pending', 'confirmed'].includes(booking.status.toLowerCase());
  }

  isBookingCancellable(booking: Booking): boolean {
    // Allow cancellation for pending and confirmed bookings
    // Don't allow cancellation for cancelled or completed bookings
    return ['pending', 'confirmed'].includes(booking.status.toLowerCase());
  }

  // ===== QUEUE METHODS =====

  isQueueEntryEditable(queueEntry: BookingQueue): boolean {
    // In the simplified system, queue entries cannot be edited
    // Users can only cancel and rebook normally
    return false;
  }

  async cancelQueueEntry(queueEntry: BookingQueue) {
    const confirmed = await this.dialogService.confirm(
      `Are you sure you want to cancel your queue entry at ${queueEntry.stadium.name} on ${queueEntry.bookingDate}?`,
      'Confirm Cancellation',
      { confirmText: 'Yes, Cancel it', cancelText: 'No, Keep it', type: 'warning' }
    );

    if (confirmed) {
      this.isLoading = true;
      
      this.bookingService.cancelQueueEntry(queueEntry.id).subscribe({
        next: () => {
          // Remove queue entry from the list
          this.queueEntries = this.queueEntries.filter(q => q.id !== queueEntry.id);
          this.isLoading = false;
          this.dialogService.alert('Waitlist entry cancelled successfully!', 'Cancelled', 'success');
        },
        error: (error) => {
          console.error('Error cancelling queue entry:', error);
          this.isLoading = false;
          this.dialogService.alert('Error cancelling waitlist entry. Please try again.', 'Error', 'error');
        }
      });
    }
  }

  getQueueStatusColor(status: string): string {
    switch (status.toLowerCase()) {
      case 'waiting':
        return 'bg-amber-500/15 text-amber-200 ring-amber-400/20';
      case 'promoted':
        return 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/20';
      case 'cancelled':
        return 'bg-rose-500/15 text-rose-200 ring-rose-400/20';
      case 'expired':
        return 'bg-slate-500/15 text-slate-200 ring-slate-400/20';
      default:
        return 'bg-slate-500/15 text-slate-200 ring-slate-400/20';
    }
  }

  formatDateTime(date: string, time: string): string {
    const dateObj = new Date(date);
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'short', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    };
    return `${dateObj.toLocaleDateString('en-US', options)} at ${time}`;
  }
}
