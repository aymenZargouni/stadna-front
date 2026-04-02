import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-forum',
  templateUrl: './admin-forum.component.html',
  styleUrl: './admin-forum.component.css'
})
export class AdminForumComponent implements OnInit {
  threads = [
    { id: 1, title: 'Best Stadiums Review', author: 'John Doe', replies: 24, status: 'Active' },
    { id: 2, title: 'Spam Discussion', author: 'Admin', replies: 0, status: 'Flagged' },
    { id: 3, title: 'Formation Strategies', author: 'Coach Mike', replies: 18, status: 'Active' },
    { id: 4, title: 'Equipment Talk', author: 'Jane Smith', replies: 12, status: 'Active' }
  ];

  ngOnInit(): void {
  }
}
