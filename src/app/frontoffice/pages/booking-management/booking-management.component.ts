import { Component } from '@angular/core';
import { BookingService } from '../../../shared/services/booking.service';
import { StadiumService } from '../../../shared/services/stadium.service';
import { Booking } from '../../../shared/models/booking.model';
import { Stadium } from '../../../shared/models/stadium.model';
import { AuthService } from '../../../auth/services/auth.service';
import { DialogService } from '../../../shared/services/dialog.service';

@Component({
  selector: 'app-booking-management',
  templateUrl: './booking-management.component.html',
  styleUrl: './booking-management.component.css'
})
export class BookingManagementComponent {
  bookings: Booking[] = [];
  stadiums: Stadium[] = [];
  isLoading = false;
  selectedStatus: string = 'all'; // Filter by status: all, pending, accepted, declined

  constructor(
    private bookingService: BookingService,
    private stadiumService: StadiumService,
    private authService: AuthService,
    private dialogService: DialogService
  ) {}

  ngOnInit() {
    this.loadMyStadiums();
  }

  get canManageBookings(): boolean {
    return this.authService.isAuthenticated && this.authService.role === 'STADIUM_OWNER';
  }

  loadMyStadiums() {
    if (!this.canManageBookings) {
      return;
    }
    
    this.stadiumService.getAllStadiumsWithInactive().subscribe({
      next: (data) => {
        this.stadiums = data.filter(stadium => stadium.isActive);
        console.log('Stadiums loaded:', this.stadiums);
        // Load bookings after stadiums are loaded
        this.loadBookings();
      },
      error: (error) => {
        console.error('Error loading stadiums:', error);
      }
    });
  }

  loadBookings() {
    if (!this.canManageBookings) {
      return;
    }
    
    this.isLoading = true;
    
    // Load bookings for all of the stadium owner's stadiums
    const stadiumIds = this.stadiums.map(stadium => stadium.id!);
    console.log('Loading bookings for stadium IDs:', stadiumIds);
    
    if (stadiumIds.length === 0) {
      console.log('No stadiums found, no bookings to load');
      this.bookings = [];
      this.isLoading = false;
      return;
    }

    // Load bookings for each stadium
    this.bookings = [];
    let completedRequests = 0;
    
    stadiumIds.forEach(stadiumId => {
      console.log(`Fetching bookings for stadium ${stadiumId}`);
      this.bookingService.getBookingsByStadiumId(stadiumId).subscribe({
        next: (data) => {
          console.log(`Bookings received for stadium ${stadiumId}:`, data);
          this.bookings.push(...data);
          completedRequests++;
          
          if (completedRequests === stadiumIds.length) {
            console.log('All booking requests completed, total bookings:', this.bookings);
            this.sortBookingsByDate();
            this.isLoading = false;
          }
        },
        error: (error) => {
          console.error(`Error loading bookings for stadium ${stadiumId}:`, error);
          completedRequests++;
          
          if (completedRequests === stadiumIds.length) {
            this.sortBookingsByDate();
            this.isLoading = false;
          }
        }
      });
    });
  }

  sortBookingsByDate() {
    this.bookings.sort((a, b) => {
      const dateA = new Date(a.bookingDate + ' ' + a.startTime);
      const dateB = new Date(b.bookingDate + ' ' + b.startTime);
      return dateA.getTime() - dateB.getTime();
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

  get filteredBookings(): Booking[] {
    if (this.selectedStatus === 'all') {
      return this.bookings;
    }
    return this.bookings.filter(booking => 
      booking.status.toLowerCase() === this.selectedStatus.toLowerCase()
    );
  }


  getStatusColor(status: string): string {
    switch (status.toLowerCase()) {
      case 'accepted':
        return 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/20';
      case 'pending':
        return 'bg-amber-500/15 text-amber-200 ring-amber-400/20';
      case 'declined':
        return 'bg-rose-500/15 text-rose-200 ring-rose-400/20';
      case 'cancelled':
        return 'bg-slate-500/15 text-slate-200 ring-slate-400/20';
      case 'completed':
        return 'bg-blue-500/15 text-blue-200 ring-blue-400/20';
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

  getBookingCountByStatus(status: string): number {
    if (status === 'all') {
      return this.bookings.length;
    }
    return this.bookings.filter(booking => 
      booking.status.toLowerCase() === status.toLowerCase()
    ).length;
  }

  onStatusFilterChange() {
    // This will trigger the filteredBookings getter
  }
}
