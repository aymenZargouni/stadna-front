import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SkillChallengeService, SkillChallenge } from '../../../../shared/services/skill-challenge.service';

@Component({
  selector: 'app-skill-challenges',
  templateUrl: './skill-challenges.component.html'
})
export class SkillChallengesComponent implements OnInit {
  challenges: SkillChallenge[] = [];
  loading = true;
  error: string | null = null;

  constructor(
    private svc: SkillChallengeService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.svc.getAll().subscribe({
      next: (data) => { this.challenges = data; this.loading = false; },
      error: () => { this.error = 'Could not load challenges.'; this.loading = false; }
    });
  }

  play(c: SkillChallenge): void {
    this.router.navigate(['/games/skill-challenges', c.id, 'play'], {
      state: { challenge: c }
    });
  }

  gameTypeLabel(gt: string): string {
    const labels: Record<string, string> = {
      PENALTY_SHOOTING: 'Penalty Shooting',
      FREE_KICK: 'Free Kick',
      GOALKEEPER: 'Goalkeeper'
    };
    return labels[gt] ?? gt;
  }

  goBack(): void {
    this.router.navigate(['/games']);
  }
}
