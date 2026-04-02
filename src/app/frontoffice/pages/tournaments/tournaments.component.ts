import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-tournaments',
  templateUrl: './tournaments.component.html',
  styleUrl: './tournaments.component.css'
})
export class TournamentsComponent implements OnInit {
  tournaments = [
    { id: 1, name: 'Spring Championship', status: 'Ongoing', teams: 16, prize: '$10,000' },
    { id: 2, name: 'Summer Cup', status: 'Registration Open', teams: 12, prize: '$8,000' },
    { id: 3, name: 'City League', status: 'Coming Soon', teams: 0, prize: '$5,000' },
    { id: 4, name: 'Grand Finals', status: 'Upcoming', teams: 8, prize: '$20,000' }
  ];

  ngOnInit(): void {
  }
}
