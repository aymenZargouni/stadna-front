import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SkillChallengeService, SkillChallenge, ChallengeAttempt } from '../../../../shared/services/skill-challenge.service';

interface ChallengePreset {
  icon: string;
  label: string;
  name: string;
  description: string;
  maxScore: number;
  gameType: string;
}

@Component({
  selector: 'app-skill-challenge',
  standalone: true,
  imports: [CommonModule, HttpClientModule, ReactiveFormsModule],
  templateUrl: './skill-challenge.component.html'
})
export class SkillChallengeComponent implements OnInit {
  challenges: SkillChallenge[] = [];
  loading = false;
  error: string | null = null;

  showForm = false;
  editingId: number | null = null;
  selectedPreset: ChallengePreset | null = null;
  form: FormGroup;

  showDeleteModal = false;
  deletingId: number | null = null;

  showLeaderboard = false;
  leaderboardChallenge: SkillChallenge | null = null;
  leaderboard: ChallengeAttempt[] = [];
  leaderboardLoading = false;

  readonly PRESETS: ChallengePreset[] = [
    {
      icon: 'PENALTY_SHOOTING',
      label: 'Penalty Shooting',
      name: 'Penalty Shooting',
      description: 'Take 5 penalty shots against a goalkeeper. Pick the right zone to score — avoid where the keeper dives!',
      maxScore: 100,
      gameType: 'PENALTY_SHOOTING'
    },
    {
      icon: 'FREE_KICK',
      label: 'Free Kick',
      name: 'Free Kick Challenge',
      description: 'Curve the ball around the wall into the top corner. Time your shot perfectly for maximum points.',
      maxScore: 100,
      gameType: 'FREE_KICK'
    },
    {
      icon: 'GOALKEEPER',
      label: 'Goalkeeper',
      name: 'Goalkeeper Reflex',
      description: 'Play as the goalkeeper and save as many shots as possible. React fast to win!',
      maxScore: 100,
      gameType: 'GOALKEEPER'
    }
  ];

  constructor(
    private svc: SkillChallengeService,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      name:        ['', [Validators.required, Validators.minLength(3)]],
      description: ['', Validators.required],
      maxScore:    [100, [Validators.required, Validators.min(1)]],
      gameType:    ['PENALTY_SHOOTING', Validators.required]
    });
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.svc.getAll().subscribe({
      next: (data) => { this.challenges = data; this.loading = false; },
      error: () => { this.error = 'Failed to load challenges.'; this.loading = false; }
    });
  }

  openCreate(): void {
    this.editingId = null;
    this.selectedPreset = null;
    this.form.reset({ maxScore: 100, gameType: 'PENALTY_SHOOTING' });
    this.showForm = true;
  }

  applyPreset(preset: ChallengePreset): void {
    this.selectedPreset = preset;
    this.form.patchValue({
      name: preset.name,
      description: preset.description,
      maxScore: preset.maxScore,
      gameType: preset.gameType
    });
  }

  openEdit(c: SkillChallenge): void {
    this.editingId = c.id;
    this.selectedPreset = null;
    this.form.patchValue({
      name: c.name,
      description: c.description,
      maxScore: c.maxScore,
      gameType: c.gameType
    });
    this.showForm = true;
  }

  save(): void {
    if (this.form.invalid) return;
    const val = this.form.value;
    if (this.editingId !== null) {
      this.svc.update(this.editingId, val).subscribe({
        next: () => { this.showForm = false; this.load(); },
        error: () => { this.error = 'Failed to update challenge.'; }
      });
    } else {
      this.svc.create(val).subscribe({
        next: () => { this.showForm = false; this.load(); },
        error: () => { this.error = 'Failed to create challenge.'; }
      });
    }
  }

  confirmDelete(id: number): void {
    this.deletingId = id;
    this.showDeleteModal = true;
  }

  doDelete(): void {
    if (this.deletingId === null) return;
    this.svc.delete(this.deletingId).subscribe({
      next: () => { this.showDeleteModal = false; this.deletingId = null; this.load(); },
      error: () => { this.error = 'Failed to delete.'; this.showDeleteModal = false; }
    });
  }

  openLeaderboard(c: SkillChallenge): void {
    this.leaderboardChallenge = c;
    this.leaderboard = [];
    this.leaderboardLoading = true;
    this.showLeaderboard = true;
    this.svc.getLeaderboard(c.id).subscribe({
      next: (data) => { this.leaderboard = data; this.leaderboardLoading = false; },
      error: () => { this.leaderboardLoading = false; }
    });
  }

  gameTypeLabel(gt: string): string {
    const map: Record<string, string> = {
      PENALTY_SHOOTING: 'Penalty Shooting',
      FREE_KICK: 'Free Kick',
      GOALKEEPER: 'Goalkeeper'
    };
    return map[gt] ?? gt;
  }
}
