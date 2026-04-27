import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-admin-settings',
  templateUrl: './admin-settings.component.html',
  styleUrl: './admin-settings.component.css'
})
export class AdminSettingsComponent {
  isLoading = false;
  cleanupMessage = '';
  cleanupMessageType = ''; // 'success' or 'error'

  constructor(private http: HttpClient) {}

  cleanupDeclinedBookings() {
    if (confirm('Are you sure you want to delete all declined bookings? This action cannot be undone.')) {
      this.isLoading = true;
      this.cleanupMessage = '';
      
      this.http.delete('http://localhost:8081/api/bookings/cleanup/declined').subscribe({
        next: (response: any) => {
          this.isLoading = false;
          this.cleanupMessage = `Cleanup completed successfully! Deleted ${response.deletedCount} declined bookings.`;
          this.cleanupMessageType = 'success';
        },
        error: (error) => {
          this.isLoading = false;
          this.cleanupMessage = 'Failed to cleanup declined bookings: ' + (error.error?.message || error.message);
          this.cleanupMessageType = 'error';
        }
      });
    }
  }

  clearMessage() {
    this.cleanupMessage = '';
    this.cleanupMessageType = '';
  }
}
