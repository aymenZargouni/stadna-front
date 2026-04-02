import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-news',
  templateUrl: './news.component.html',
  styleUrl: './news.component.css'
})
export class NewsComponent implements OnInit {
  articles = [
    { id: 1, title: 'Dragons Win Championship', date: 'Apr 1, 2026', excerpt: 'Dragons FC defeated Eagles to claim the spring title' },
    { id: 2, title: 'New Stadium Opening', date: 'Mar 28, 2026', excerpt: 'Metropolitan Stadium officially opens with grand ceremony' },
    { id: 3, title: 'Player Transfers Announced', date: 'Mar 25, 2026', excerpt: 'Top players sign with new teams for upcoming season' }
  ];

  ngOnInit(): void {
  }
}
