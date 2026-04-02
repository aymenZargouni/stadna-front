import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-forum',
  templateUrl: './forum.component.html',
  styleUrl: './forum.component.css'
})
export class ForumComponent implements OnInit {
  threads = [
    { id: 1, title: 'Best Stadiums in the City', replies: 24, views: 156 },
    { id: 2, title: 'Formation Strategies Discussion', replies: 18, views: 102 },
    { id: 3, title: 'Equipment Recommendations', replies: 32, views: 201 },
    { id: 4, title: 'Tournament Tips and Tricks', replies: 15, views: 89 }
  ];

  ngOnInit(): void {
  }
}
