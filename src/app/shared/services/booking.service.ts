import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Booking, CreateBookingRequest, BookingRequest } from '../models/booking.model';
import { API_CONFIG } from './api.config';

// Queue interface for frontend
export interface BookingQueue {
  id: number;
  user: {
    id: number;
    name: string;
  };
  stadium: {
    id: number;
    name: string;
  };
  bookingDate: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  queuePosition: number;
  status: 'WAITING' | 'PROMOTED' | 'CANCELLED' | 'EXPIRED';
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}/bookings`;

  constructor(private http: HttpClient) {}

  createBooking(booking: CreateBookingRequest): Observable<Booking> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    return this.http.post<Booking>(this.apiUrl, booking, { headers });
  }

  getAllBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>(this.apiUrl);
  }

  getBookingById(id: number): Observable<Booking> {
    return this.http.get<Booking>(`${this.apiUrl}/${id}`);
  }

  getBookingsByUserId(userId: number): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/user/${userId}`);
  }

  getBookingsByStadiumId(stadiumId: number): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/stadium/${stadiumId}`);
  }

  getBookingsByStadiumAndDate(stadiumId: number, date: string): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/stadium/${stadiumId}/date/${date}`);
  }

  updateBooking(id: number, booking: Partial<Booking>): Observable<Booking> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    return this.http.put<Booking>(`${this.apiUrl}/${id}`, booking, { headers });
  }

  deleteBooking(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  confirmPayment(id: number): Observable<Booking> {
    return this.http.post<Booking>(`${this.apiUrl}/${id}/confirm-payment`, {});
  }

  // ===== STRIPE PAYMENT METHODS =====
  createCheckoutSession(bookingId: number): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(`${API_CONFIG.baseUrl}/payments/create-checkout-session/${bookingId}`, {});
  }

  verifyPaymentSession(sessionId: string, bookingId: number): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(`${API_CONFIG.baseUrl}/payments/verify-session?sessionId=${sessionId}&bookingId=${bookingId}`, {});
  }

  // ===== QUEUE METHODS =====

  getUserQueueEntries(userId: number): Observable<BookingQueue[]> {
    return this.http.get<BookingQueue[]>(`${this.apiUrl}/queue/user/${userId}`);
  }

  getQueueByStadiumAndDate(stadiumId: number, date: string): Observable<BookingQueue[]> {
    return this.http.get<BookingQueue[]>(`${this.apiUrl}/queue/stadium/${stadiumId}/date/${date}`);
  }

  getQueueForTimeSlot(stadiumId: number, date: string, startTime: string, endTime: string): Observable<BookingQueue[]> {
    return this.http.get<BookingQueue[]>(`${this.apiUrl}/queue/stadium/${stadiumId}/date/${date}/startTime/${startTime}/endTime/${endTime}`);
  }

  cancelQueueEntry(queueId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/queue/${queueId}`);
  }

  
  getQueueCount(stadiumId: number, date: string, startTime: string, endTime: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/queue/count/stadium/${stadiumId}/date/${date}/startTime/${startTime}/endTime/${endTime}`);
  }

  calculateTotalPrice(stadiumId: number, startTime: string, endTime: string): number {
    // This would typically be calculated based on stadium's price per hour
    // For now, we'll return a placeholder
    return 0;
  }
}
