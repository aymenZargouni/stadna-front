import { Component, OnInit } from '@angular/core';
import { TeamService } from '../team-services/team.service';

@Component({
  selector: 'app-team-calendar',
  templateUrl: './team-calendar.component.html'
})
export class TeamCalendarComponent implements OnInit {

  events: any[] = [];
  currentDate = new Date();
  currentYear!: number;
  currentMonth!: number;
  calendarDays: any[] = [];
  selectedDay: any = null;
  viewMode: 'month' | 'week' = 'month';

  readonly months = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December'
  ];

  constructor(private teamService: TeamService) {}

  ngOnInit() {
    this.currentYear  = this.currentDate.getFullYear();
    this.currentMonth = this.currentDate.getMonth();
    this.loadCalendar();
  }

  loadCalendar() {
    this.teamService.getCalendar().subscribe({
      next: (res) => {
        this.events = res;
        this.buildCalendar();
      },
      error: (err: any) => console.error(err)
    });
  }

  buildCalendar() {
    const firstDay = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    const days: any[] = [];

    // Jours vides avant le 1er
    for (let i = 0; i < firstDay; i++) {
      days.push({ day: null, events: [] });
    }

    // Jours du mois
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const dayEvents = this.events.filter(e => {
        if (!e.matchDate) return false;
        const eDate = new Date(e.matchDate);
        return eDate.getFullYear() === this.currentYear
          && eDate.getMonth() === this.currentMonth
          && eDate.getDate() === d;
      });

      const isToday = new Date().getDate() === d
        && new Date().getMonth() === this.currentMonth
        && new Date().getFullYear() === this.currentYear;

      days.push({ day: d, dateStr, events: dayEvents, isToday });
    }

    this.calendarDays = days;
  }

  prevMonth() {
    if (this.currentMonth === 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else {
      this.currentMonth--;
    }
    this.buildCalendar();
  }

  nextMonth() {
    if (this.currentMonth === 11) {
      this.currentMonth = 0;
      this.currentYear++;
    } else {
      this.currentMonth++;
    }
    this.buildCalendar();
  }

  goToToday() {
    this.currentYear  = new Date().getFullYear();
    this.currentMonth = new Date().getMonth();
    this.buildCalendar();
  }

  selectDay(day: any) {
    if (!day.day) return;
    this.selectedDay = day;
  }

  closeDay() { this.selectedDay = null; }

  getStatusColor(status: string): string {
    switch (status) {
      case 'ACTIVE':   return 'emerald';
      case 'IN_MATCH': return 'amber';
      case 'CLOSED':   return 'red';
      default:         return 'slate';
    }
  }

  getMatchStatusColor(status: string): string {
    switch (status) {
      case 'SCHEDULED': return 'blue';
      case 'PLAYED':    return 'emerald';
      case 'CANCELLED': return 'red';
      default:          return 'slate';
    }
  }

  formatTime(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-GB', {
      hour: '2-digit', minute: '2-digit'
    });
  }

  formatFullDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  get totalMatchesThisMonth(): number {
    return this.calendarDays.reduce((acc, d) => acc + d.events.length, 0);
  }

  get activeTeamsThisMonth(): number {
    const all = this.calendarDays.flatMap(d => d.events.flatMap((e: any) => e.teams || []));
    return all.filter((t: any) => t.status === 'ACTIVE' || t.status === 'IN_MATCH').length;
  }
}
