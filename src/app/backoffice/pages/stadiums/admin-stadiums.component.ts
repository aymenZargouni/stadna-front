import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-stadiums',
  templateUrl: './admin-stadiums.component.html',
  styleUrl: './admin-stadiums.component.css'
})
export class AdminStadiumsComponent implements OnInit {
  stadiums = [
    { id: 1, name: 'Central Arena', city: 'New York', capacity: 5000, status: 'Active' },
    { id: 2, name: 'Sports Complex', city: 'Los Angeles', capacity: 3000, status: 'Active' },
    { id: 3, name: 'Metropolitan Stadium', city: 'Chicago', capacity: 4500, status: 'Inactive' },
    { id: 4, name: 'Victory Park', city: 'Houston', capacity: 2800, status: 'Active' }
  ];

  ngOnInit(): void {
  }
}
