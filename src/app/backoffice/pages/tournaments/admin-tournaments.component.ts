import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-tournaments',
  templateUrl: './admin-tournaments.component.html',
  styleUrl: './admin-tournaments.component.css'
})
export class AdminTournamentsComponent implements OnInit {
  tournaments = [
    { id: 1, name: 'Spring Championship', teams: 16, status: 'Ongoing' },
    { id: 2, name: 'Summer Cup', teams: 12, status: 'Registration Open' },
    { id: 3, name: 'City League', teams: 20, status: 'Upcoming' },
    { id: 4, name: 'Grand Finals', teams: 8, status: 'Upcoming' }
  ];

  ngOnInit(): void {
  }
}
