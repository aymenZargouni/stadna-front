import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-admin-news',
  templateUrl: './admin-news.component.html',
  styleUrl: './admin-news.component.css'
})
export class AdminNewsComponent implements OnInit {
  articles = [
    { id: 1, title: 'Dragons Win Championship', date: 'Apr 1, 2026', status: 'Published' },
    { id: 2, title: 'New Stadium Opening', date: 'Mar 28, 2026', status: 'Draft' },
    { id: 3, title: 'Player Transfers', date: 'Mar 25, 2026', status: 'Published' },
    { id: 4, title: 'Tournament Schedule Released', date: 'Mar 22, 2026', status: 'Published' }
  ];

  ngOnInit(): void {
  }
}
