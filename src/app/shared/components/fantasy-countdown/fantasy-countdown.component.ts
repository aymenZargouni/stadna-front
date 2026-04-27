import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FantasyGameService } from '../../services/fantasy-game.service';

@Component({
  selector: 'app-fantasy-countdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './fantasy-countdown.component.html'
})
export class FantasyCountdownComponent implements OnInit, OnDestroy {
  upcomingGame: any = null;
  days = 0;
  hours = 0;
  minutes = 0;
  seconds = 0;
  launched = false;

  private intervalId: any;

  constructor(private fantasyGameService: FantasyGameService) {}

  ngOnInit(): void {
    this.fantasyGameService.getAll().subscribe({
      next: (games) => {
        const now = new Date();
        const upcoming = games
          .filter(g => g.status === 'UPCOMING' && g.publishDate)
          .map(g => ({ ...g, _publish: new Date(g.publishDate) }))
          .filter(g => g._publish > now)
          .sort((a, b) => a._publish.getTime() - b._publish.getTime());

        if (upcoming.length > 0) {
          this.upcomingGame = upcoming[0];
          this.startCountdown();
        }
      }
    });
  }

  private startCountdown(): void {
    this.tick();
    this.intervalId = setInterval(() => this.tick(), 1000);
  }

  private tick(): void {
    const target = new Date(this.upcomingGame.publishDate).getTime();
    const diff = target - Date.now();

    if (diff <= 0) {
      this.launched = true;
      this.days = this.hours = this.minutes = this.seconds = 0;
      clearInterval(this.intervalId);
      return;
    }

    this.days    = Math.floor(diff / 86400000);
    this.hours   = Math.floor((diff % 86400000) / 3600000);
    this.minutes = Math.floor((diff % 3600000) / 60000);
    this.seconds = Math.floor((diff % 60000) / 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalId);
  }
}
