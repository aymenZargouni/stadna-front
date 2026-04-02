import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-store',
  templateUrl: './admin-store.component.html',
  styleUrl: './admin-store.component.css'
})
export class AdminStoreComponent implements OnInit {
  products = [
    { id: 1, name: 'Soccer Ball Pro', price: '$45', stock: 120, status: 'In Stock' },
    { id: 2, name: 'Team Jersey', price: '$60', stock: 85, status: 'In Stock' },
    { id: 3, name: 'Sports Shoes', price: '$120', stock: 0, status: 'Out of Stock' },
    { id: 4, name: 'Training Cones', price: '$25', stock: 200, status: 'In Stock' },
    { id: 5, name: 'Goalkeeper Gloves', price: '$35', stock: 45, status: 'In Stock' }
  ];

  ngOnInit(): void {
  }
}
