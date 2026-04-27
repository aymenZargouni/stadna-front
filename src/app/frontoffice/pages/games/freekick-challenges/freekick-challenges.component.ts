// Route to add in frontoffice-routing.module.ts:
// { path: 'games/freekick', component: FreekickChallengesComponent }
// Also add FreekickChallengesComponent to FrontofficeModule declarations

import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FreekickService, FreekickChallenge } from '../../../../shared/services/freekick.service';

@Component({
  selector: 'app-freekick-challenges',
  templateUrl: './freekick-challenges.component.html',
  styleUrls: ['./freekick-challenges.component.css']
})
export class FreekickChallengesComponent implements OnInit {
  challenges: FreekickChallenge[] = [];
  loading = true;
  error: string | null = null;

  constructor(private fkService: FreekickService, private router: Router) {}

  ngOnInit(): void {
    this.fkService.getChallenges().subscribe({
      next: (c) => { this.challenges = c; this.loading = false; },
      error: () => { this.error = 'Failed to load challenges.'; this.loading = false; }
    });
  }

  play(c: FreekickChallenge): void { this.router.navigate(['/games/freekick', c.id, 'play']); }
  goBack(): void { this.router.navigate(['/games']); }

  difficultyLabel(ks: number): string {
    if (ks <= 0.4) return 'Easy';
    if (ks <= 0.6) return 'Medium';
    return 'Hard';
  }
  difficultyColor(ks: number): string {
    if (ks <= 0.4) return '#10b981';
    if (ks <= 0.6) return '#f59e0b';
    return '#ef4444';
  }
}
