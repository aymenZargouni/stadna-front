import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-teams',
  templateUrl: './teams.component.html',
  styleUrl: './teams.component.css'
})
export class TeamsComponent implements OnInit {
  teams = [
    { id: 1, name: 'Dragons FC', members: 15, wins: 8, rating: 4.9 },
    { id: 2, name: 'Eagles United', members: 12, wins: 6, rating: 4.7 },
    { id: 3, name: 'Tigers FC', members: 18, wins: 10, rating: 4.8 },
    { id: 4, name: 'Lions FC', members: 14, wins: 7, rating: 4.6 }
  ];

  ngOnInit(): void {
  }
}
