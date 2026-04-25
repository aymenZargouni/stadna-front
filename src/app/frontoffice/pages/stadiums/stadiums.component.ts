import { Component, ViewChild } from '@angular/core';
import { StadiumService } from '../../../shared/services/stadium.service';
import { BookingService, BookingQueue } from '../../../shared/services/booking.service';
import { Stadium, CreateStadiumRequest } from '../../../shared/models/stadium.model';
import { CreateBookingRequest, Booking } from '../../../shared/models/booking.model';
import { AuthService } from '../../../auth/services/auth.service';
import { CalendarOptions, DateSelectArg, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { FullCalendarComponent } from '@fullcalendar/angular';
import { forkJoin } from 'rxjs';
import { DialogService } from '../../../shared/services/dialog.service';

@Component({
  selector: 'app-stadiums',
  templateUrl: './stadiums.component.html',
  styleUrl: './stadiums.component.css'
})
export class StadiumsComponent {
  @ViewChild('calendar') calendarComponent?: FullCalendarComponent;

  stadiums: Stadium[] = [];
  showCreateForm = false;
  showBookingForm = false;
  showCalendar = false;
  isLoading = false;
  isLoadingAi = false;
  aiRecommendations: any[] = [];
  
  newStadium: CreateStadiumRequest = {
    name: '',
    location: '',
    capacity: 0,
    pricePerHour: 0,
    openingTime: '08:00',
    closingTime: '22:00',
    surfaceType: '',
    imageUrl: ''
  };

  // Calendar properties
  calendarOptions?: CalendarOptions;
  currentCalendarDate: string = this.getTodayDate();
  
  // Booking form data
  selectedStadium: Stadium | null = null;
  bookingData: CreateBookingRequest = {
    userId: 0,
    stadiumId: 0,
    bookingDate: '',
    startTime: '',
    endTime: '',
    totalPrice: 0
  };

  constructor(
    private stadiumService: StadiumService, 
    private bookingService: BookingService,
    private authService: AuthService,
    private dialogService: DialogService
  ) {}

  ngOnInit() {
    this.loadStadiums();
    if (this.authService.isAuthenticated && this.authService.session?.userId) {
      this.loadAiRecommendations();
    }
  }

  loadAiRecommendations() {
    if (!this.authService.session?.userId) return;
    this.isLoadingAi = true;
    this.stadiumService.getAiRecommendations(this.authService.session.userId).subscribe({
      next: (res) => {
        if (res && res.top_recommendations) {
          this.aiRecommendations = res.top_recommendations;
        }
        this.isLoadingAi = false;
      },
      error: (error) => {
        console.error('Error loading AI recommendations:', error);
        this.isLoadingAi = false;
      }
    });
  }

  getRecommendedStadium(stadiumId: number): Stadium | undefined {
    return this.stadiums.find((s: Stadium) => s.id === stadiumId);
  }

  loadStadiums() {
    this.isLoading = true;
    this.stadiumService.getAllStadiums().subscribe({
      next: (data) => {
        this.stadiums = data;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading stadiums:', error);
        this.isLoading = false;
      }
    });
  }

  get canCreateStadium(): boolean {
    return this.authService.isAuthenticated && this.authService.role === 'STADIUM_OWNER';
  }

  get canMakeBooking(): boolean {
    return this.authService.isAuthenticated;
  }

  toggleCreateForm() {
    if (!this.canCreateStadium) {
      this.dialogService.alert('You must be logged in as a Stadium Owner to create stadiums.', 'Access Denied', 'warning');
      return;
    }
    this.showCreateForm = !this.showCreateForm;
    if (!this.showCreateForm) {
      this.resetForm();
    }
    this.closeBookingForm();
    this.showCalendar = false;
  }

  // ===== CALENDAR METHODS =====

  openCalendar(stadium: Stadium) {
    this.selectedStadium = stadium;
    this.showCalendar = true;
    this.showBookingForm = false;
    this.showCreateForm = false;
    this.initCalendar();
    this.loadCalendarData();
  }

  closeCalendar() {
    this.showCalendar = false;
    this.selectedStadium = null;
  }

  initCalendar() {
    if (!this.selectedStadium) return;

    this.calendarOptions = {
      plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
      initialView: 'timeGridDay',
      headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: ''
      },
      selectable: true,
      selectMirror: true,
      dayMaxEvents: true,
      nowIndicator: true,
      slotEventOverlap: false,
      slotMinTime: this.selectedStadium.openingTime || '08:00:00',
      slotMaxTime: this.selectedStadium.closingTime || '22:00:00',
      allDaySlot: false,
      slotDuration: '00:30:00',
      snapDuration: '00:15:00',
      contentHeight: 'auto',
      select: this.handleDateSelect.bind(this),
      eventClick: this.handleEventClick.bind(this),
      datesSet: (info) => {
        const date = info.start;
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const newDate = `${year}-${month}-${day}`;
        
        if (this.currentCalendarDate !== newDate) {
          console.log('Calendar date changed to:', newDate);
          this.currentCalendarDate = newDate;
          this.loadCalendarData();
        }
      }
    };
  }

  loadCalendarData() {
    if (!this.selectedStadium) return;

    const stadiumId = this.selectedStadium.id!;
    const date = this.currentCalendarDate;

    console.log(`Fetching data for stadium ${stadiumId} on date ${date}`);
    this.isLoading = true;
    
    // Fetch bookings and queue entries in parallel for better sync
    forkJoin([
      this.bookingService.getBookingsByStadiumAndDate(stadiumId, date),
      this.bookingService.getQueueByStadiumAndDate(stadiumId, date)
    ]).subscribe({
      next: ([bookings, queue]) => {
        console.log(`Received ${bookings.length} bookings and ${queue.length} queue entries`);
        this.updateCalendarEvents(bookings, queue);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading calendar data:', err);
        this.isLoading = false;
      }
    });
  }

  updateCalendarEvents(bookings: Booking[], queue: BookingQueue[]) {
    if (!this.calendarOptions || !this.selectedStadium) return;

    const events: any[] = [];

    // Map bookings to red events
    bookings.forEach(b => {
      if (b.status !== 'CANCELLED' && b.status !== 'DECLINED') {
        events.push({
          id: `booking-${b.id}`,
          title: `🔒 RESERVED`,
          start: `${b.bookingDate}T${b.startTime}`,
          end: `${b.bookingDate}T${b.endTime}`,
          className: 'fc-event-booking',
          extendedProps: { type: 'booking', data: b }
        });
      }
    });

    // Map queue to orange events using a smart merging algorithm (Conflict Zones)
    // 1. First, identify all "Red Zone" time ranges (Confirmed Bookings)
    const redZones = bookings.map(b => ({
      start: this.parseTime(b.startTime),
      end: this.parseTime(b.endTime)
    }));

    // 2. Identify all "Orange Zone" time ranges (Queue Entries)
    const queueEntries = queue.map(q => ({
      ...q,
      start: this.parseTime(q.startTime),
      end: this.parseTime(q.endTime)
    }));

    // 3. Merging Algorithm: Group queue entries that overlap with each other OR with the same Red Zone
    const groups: { entries: BookingQueue[], start: number, end: number }[] = [];

    queueEntries.forEach(qEntry => {
      let foundGroup = false;
      
      // Check if this entry overlaps with any existing group OR if they share a common Red Zone bridge
      for (const group of groups) {
        const overlapsWithGroup = qEntry.start < group.end && qEntry.end > group.start;
        
        let sharesRedZone = false;
        if (!overlapsWithGroup) {
          // Check if both the entry and the group overlap with the same Red Booking
          sharesRedZone = redZones.some(rz => 
            (qEntry.start < rz.end && qEntry.end > rz.start) && 
            (group.start < rz.end && group.end > rz.start)
          );
        }

        if (overlapsWithGroup || sharesRedZone) {
          group.entries.push(qEntry as any);
          group.start = Math.min(group.start, qEntry.start);
          group.end = Math.max(group.end, qEntry.end);
          foundGroup = true;
          break;
        }
      }

      if (!foundGroup) {
        groups.push({
          entries: [qEntry as any],
          start: qEntry.start,
          end: qEntry.end
        });
      }
    });

    // 4. Create merged Orange events for each unique conflict group
    groups.forEach((group, index) => {
      const startTimeStr = this.formatTime(group.start);
      const endTimeStr = this.formatTime(group.end);

      events.push({
        id: `merged-queue-${index}`,
        title: `⏳ WAITLIST: ${group.entries.length}`,
        start: `${this.currentCalendarDate}T${startTimeStr}`,
        end: `${this.currentCalendarDate}T${endTimeStr}`,
        className: 'fc-event-queue',
        extendedProps: { type: 'queue', data: group.entries }
      });
    });

    this.calendarOptions = { ...this.calendarOptions, events };
  }

  // Helper to format timestamp back to HH:mm
  formatTime(timestamp: number): string {
    const d = new Date(timestamp);
    const h = d.getHours().toString().padStart(2, '0');
    const m = d.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  }

  handleDateSelect(selectInfo: DateSelectArg) {
    try {
      console.log('Date selection triggered:', selectInfo);
      const calendarApi = selectInfo.view.calendar;
      calendarApi.unselect(); // clear date selection

      if (!this.canMakeBooking) {
        this.dialogService.alert('You must be logged in to make a booking.', 'Authentication Required', 'warning');
        return;
      }

      if (!this.selectedStadium) {
        console.warn('No stadium selected for calendar selection');
        return;
      }

      const pad = (n: number) => n.toString().padStart(2, '0');
      const startStr = `${pad(selectInfo.start.getHours())}:${pad(selectInfo.start.getMinutes())}`;
      const endStr = `${pad(selectInfo.end.getHours())}:${pad(selectInfo.end.getMinutes())}`;
      
      console.log(`Setting booking time: ${startStr} - ${endStr} for stadium ${this.selectedStadium.id}`);

      this.bookingData = {
        userId: this.authService.session?.userId || 0,
        stadiumId: this.selectedStadium.id!,
        bookingDate: this.currentCalendarDate,
        startTime: startStr,
        endTime: endStr,
        totalPrice: 0
      };

      this.calculateTotalPrice();
      console.log('Opening booking form with data:', this.bookingData);
      
      // Use setTimeout to ensure change detection captures the modal opening
      setTimeout(() => {
        this.showBookingForm = true;
      });
    } catch (error) {
      console.error('Error in handleDateSelect:', error);
    }
  }

  async handleEventClick(clickInfo: EventClickArg) {
    const type = clickInfo.event.extendedProps['type'];
    if (type === 'booking' || type === 'queue') {
      const confirmMsg = type === 'booking' 
        ? 'This slot is reserved. Would you like to join the waitlist for this exact time?' 
        : 'There is already a waitlist for this slot. Would you like to join it?';
      
      const confirmed = await this.dialogService.confirm(confirmMsg, 'Join Waitlist?', {
        type: 'confirm',
        confirmText: 'Join Waitlist',
        cancelText: 'Maybe Later'
      });

      if (confirmed) {
        const data = clickInfo.event.extendedProps['data'];
        const bookingOrQueue = Array.isArray(data) ? data[0] : data;
        
        this.bookingData = {
          userId: this.authService.session?.userId || 0,
          stadiumId: this.selectedStadium!.id!,
          bookingDate: this.currentCalendarDate,
          startTime: bookingOrQueue.startTime,
          endTime: bookingOrQueue.endTime,
          totalPrice: 0
        };
        
        this.calculateTotalPrice();
        this.makeBooking();
      }
    }
  }

  // ===== ORIGINAL BOOKING METHODS (MODIFIED) =====

  openBookingForm(stadium: Stadium) {
    if (!this.canMakeBooking) {
      this.dialogService.alert('You must be logged in to make a booking.', 'Access Denied', 'warning');
      return;
    }
    
    this.selectedStadium = stadium;
    this.bookingData = {
      userId: this.authService.session?.userId || 0,
      stadiumId: stadium.id!,
      bookingDate: this.getTodayDate(),
      startTime: '',
      endTime: '',
      totalPrice: 0
    };
    this.showBookingForm = true;
    this.showCreateForm = false;
    this.showCalendar = false;
  }

  closeBookingForm() {
    this.showBookingForm = false;
    if (!this.showCalendar) {
      this.selectedStadium = null;
    }
    this.resetBookingForm();
  }

  resetBookingForm() {
    this.bookingData = {
      userId: this.authService.session?.userId || 0,
      stadiumId: 0,
      bookingDate: this.showCalendar ? this.currentCalendarDate : this.getTodayDate(),
      startTime: '',
      endTime: '',
      totalPrice: 0
    };
  }

  getTodayDate(): string {
    const today = new Date();
    // Use local date instead of tomorrow to make it feel more "natural"
    return today.toISOString().split('T')[0];
  }

  calculateTotalPrice() {
    if (this.selectedStadium && this.bookingData.startTime && this.bookingData.endTime) {
      const start = this.parseTime(this.bookingData.startTime);
      const end = this.parseTime(this.bookingData.endTime);
      const hours = (end - start) / (1000 * 60 * 60);
      this.bookingData.totalPrice = Math.max(0, hours * this.selectedStadium.pricePerHour);
    }
  }

  parseTime(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const d = new Date(this.bookingData.bookingDate || new Date());
    d.setHours(hours, minutes, 0, 0);
    return d.getTime();
  }

  onBookingTimeChange() {
    this.calculateTotalPrice();
  }

  makeBooking() {
    if (!this.bookingData.bookingDate || !this.bookingData.startTime || !this.bookingData.endTime) {
      this.dialogService.alert('Please fill in all required fields (date, start time, end time)', 'Missing Information', 'warning');
      return;
    }

    if (!this.authService.isAuthenticated || !this.authService.session?.userId) {
      this.dialogService.alert('You must be logged in to make a booking.', 'Authentication Required', 'warning');
      return;
    }

    // Validate time
    const start = this.parseTime(this.bookingData.startTime);
    const end = this.parseTime(this.bookingData.endTime);
    if (end <= start) {
      this.dialogService.alert('End time must be after start time.', 'Invalid Time', 'error');
      return;
    }

    // --- TEMPORAL CONSTRAINTS ---
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const bookingDate = this.bookingData.bookingDate;

    // 1. Past Date Check
    if (bookingDate < todayStr) {
      this.dialogService.alert('You cannot book for a past date.', 'Invalid Date', 'error');
      return;
    }

    // 2. Future Booking Limit (Max 30 days)
    const maxDate = new Date();
    maxDate.setDate(now.getDate() + 30);
    const maxDateStr = maxDate.toISOString().split('T')[0];
    if (bookingDate > maxDateStr) {
      this.dialogService.alert('You can only book up to 30 days in advance.', 'Advance Limit', 'warning');
      return;
    }

    // 3. Advance Notice (Min 2 hours)
    const [startH, startM] = this.bookingData.startTime.split(':').map(Number);
    const requestedStart = new Date(bookingDate);
    requestedStart.setHours(startH, startM, 0, 0);

    const leadTimeLimit = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    if (requestedStart < leadTimeLimit) {
      this.dialogService.alert('Bookings must be made at least 2 hours in advance.', 'Notice Required', 'warning');
      return;
    }
    // ----------------------------

    // Check if booking time is within stadium operating hours
    if (this.selectedStadium) {
      const stadiumOpen = this.parseTime(this.selectedStadium.openingTime);
      const stadiumClose = this.parseTime(this.selectedStadium.closingTime);
      
      if (start < stadiumOpen || end > stadiumClose) {
        this.dialogService.alert(`Booking time must be within stadium operating hours (${this.selectedStadium.openingTime} - ${this.selectedStadium.closingTime})`, 'Outside Hours', 'error');
        return;
      }
    }

    this.isLoading = true;
    this.bookingData.userId = this.authService.session.userId;
    
    this.bookingService.createBooking(this.bookingData).subscribe({
      next: (result: any) => {
        this.isLoading = false;
        if (result.queuePosition) {
          this.dialogService.alert(`Slot is reserved. You have been added to the waitlist at position ${result.queuePosition}.`, 'Waitlist Joined', 'success');
        } else {
          this.dialogService.alert('Booking created successfully! Your booking is pending confirmation.', 'Success', 'success');
        }
        this.closeBookingForm();
        if (this.showCalendar) {
          this.loadCalendarData();
        }
      },
      error: (error) => {
        console.error('Error creating booking:', error);
        this.isLoading = false;
        const errorMessage = error.error?.message || 'Error creating booking. Please try again.';
        this.dialogService.alert(errorMessage, 'Booking Failed', 'error');
      }
    });
  }

  createStadium() {
    if (!this.newStadium.name || !this.newStadium.location || this.newStadium.capacity <= 0 || this.newStadium.pricePerHour <= 0) {
      this.dialogService.alert('Please fill in all required fields (name, location, capacity, price per hour)', 'Missing Fields', 'warning');
      return;
    }

    this.isLoading = true;
    this.stadiumService.createStadium(this.newStadium).subscribe({
      next: (createdStadium) => {
        this.stadiums.push(createdStadium);
        this.showCreateForm = false;
        this.resetForm();
        this.isLoading = false;
        this.dialogService.alert('Stadium created successfully!', 'Success', 'success');
      },
      error: (error) => {
        console.error('Error creating stadium:', error);
        this.isLoading = false;
        this.dialogService.alert('Error creating stadium. Please try again.', 'Error', 'error');
      }
    });
  }

  resetForm() {
    this.newStadium = {
      name: '',
      location: '',
      capacity: 0,
      pricePerHour: 0,
      openingTime: '08:00',
      closingTime: '22:00',
      surfaceType: '',
      imageUrl: ''
    };
  }
}
