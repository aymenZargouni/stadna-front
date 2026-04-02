import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-matches',
  templateUrl: './admin-matches.component.html',
  styleUrl: './admin-matches.component.css'
})
export class AdminMatchesComponent implements OnInit {
  matches = [
    { id: 1, team1: 'Dragons FC', team2: 'Eagles United', date: 'Apr 5, 2026', status: 'Scheduled' },
    { id: 2, team1: 'Tigers FC', team2: 'Lions FC', date: 'Apr 6, 2026', status: 'Scheduled' },
    { id: 3, team1: 'Phoenix FC', team2: 'Falcons FC', date: 'Apr 3, 2026', status: 'Completed' },
    { id: 4, team1: 'Dragons FC', team2: 'Tigers FC', date: 'Apr 8, 2026', status: 'Scheduled' }
  ];

  ngOnInit(): void {
  }
}
