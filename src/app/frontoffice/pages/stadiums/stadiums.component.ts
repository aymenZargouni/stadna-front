import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-stadiums',
  templateUrl: './stadiums.component.html',
  styleUrl: './stadiums.component.css'
})
export class StadiumsComponent implements OnInit {
  stadiums = [
    { id: 1, name: 'Central Arena', city: 'New York', capacity: 5000, price: '$150/hr', rating: 4.8 },
    { id: 2, name: 'Sports Complex', city: 'Los Angeles', capacity: 3000, price: '$120/hr', rating: 4.6 },
    { id: 3, name: 'Metropolitan Stadium', city: 'Chicago', capacity: 4500, price: '$135/hr', rating: 4.7 },
    { id: 4, name: 'Victory Park', city: 'Houston', capacity: 2800, price: '$100/hr', rating: 4.5 }
  ];

  ngOnInit(): void {
  }
}
