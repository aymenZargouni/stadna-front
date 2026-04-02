import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  features = [
    { icon: '🏟️', title: 'Find Stadiums', desc: 'Browse and book stadiums near you' },
    { icon: '👥', title: 'Build Teams', desc: 'Create and manage your dream team' },
    { icon: '🏆', title: 'Tournaments', desc: 'Join exciting tournaments and compete' },
    { icon: '🛒', title: 'Shop Gear', desc: 'Purchase sports equipment and apparel' }
  ];

  upcomingGames = [
    { team: 'Dragons FC', vs: 'Eagles United', date: 'Apr 5, 2026', time: '3:00 PM' },
    { team: 'Tigers FC', vs: 'Lions FC', date: 'Apr 6, 2026', time: '4:30 PM' },
    { team: 'Phoenix FC', vs: 'Falcons FC', date: 'Apr 7, 2026', time: '7:00 PM' }
  ];
}
