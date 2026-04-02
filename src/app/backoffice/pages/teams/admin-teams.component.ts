import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-teams',
  templateUrl: './admin-teams.component.html',
  styleUrl: './admin-teams.component.css'
})
export class AdminTeamsComponent implements OnInit {
  teams = [
    { id: 1, name: 'Dragons FC', members: 15, wins: 8, status: 'Active' },
    { id: 2, name: 'Eagles United', members: 12, wins: 6, status: 'Active' },
    { id: 3, name: 'Tigers FC', members: 18, wins: 10, status: 'Active' },
    { id: 4, name: 'Lions FC', members: 14, wins: 7, status: 'Active' },
    { id: 5, name: 'Falcons FC', members: 16, wins: 9, status: 'Active' }
  ];

  ngOnInit(): void {
  }
}
