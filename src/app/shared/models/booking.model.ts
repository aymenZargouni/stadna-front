export interface Booking {
  id: number;
  userId: number;
  stadiumId: number;
  bookingDate: string; // Format: YYYY-MM-DD
  startTime: string;   // Format: HH:mm
  endTime: string;     // Format: HH:mm
  totalPrice: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookingRequest {
  userId: number;
  stadiumId: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
}

export interface BookingRequest {
  stadiumId: number;
  bookingDate: string;
  startTime: string;
  endTime: string;
}
