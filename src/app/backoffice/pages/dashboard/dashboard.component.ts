import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  stats = [
    { label: 'Total Stadiums', value: '24', trend: '+3 this month', icon: '🏟️' },
    { label: 'Active Teams', value: '156', trend: '+12 this month', icon: '👥' },
    { label: 'Tournaments', value: '8', trend: '+1 this month', icon: '🏆' },
    { label: 'Total Revenue', value: '$45,300', trend: '+8% this month', icon: '💰' }
  ];

  recentActivities = [
    { action: 'New team registered', time: '2 hours ago' },
    { action: 'Stadium booking confirmed', time: '4 hours ago' },
    { action: 'Tournament created', time: '1 day ago' }
  ];

  ngOnInit(): void {
  }
}
