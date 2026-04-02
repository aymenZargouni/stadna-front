import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-store',
  templateUrl: './store.component.html',
  styleUrl: './store.component.css'
})
export class StoreComponent implements OnInit {
  products = [
    { id: 1, name: 'Soccer Ball Pro', price: '$45', img: '⚽' },
    { id: 2, name: 'Team Jersey', price: '$60', img: '👕' },
    { id: 3, name: 'Sports Shoes', price: '$120', img: '👟' },
    { id: 4, name: 'Training Cones', price: '$25', img: '🎯' }
  ];

  ngOnInit(): void {
  }
}
