import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FreekickService, FreekickChallenge } from '../../../../shared/services/freekick.service';

@Component({
  selector: 'app-freekick-manage',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './freekick-manage.component.html',
  styleUrls: ['./freekick-manage.component.css']
})
export class FreekickManageComponent implements OnInit {
  challenges: FreekickChallenge[] = [];
  loading = true;
  error: string | null = null;
  successMsg: string | null = null;

  showModal = false;
  editingId: number | null = null;
  saving = false;
  form!: FormGroup;

  constructor(private fb: FormBuilder, private fkService: FreekickService) {}

  ngOnInit(): void {
    this.buildForm();
    this.load();
  }

  private buildForm(): void {
    this.form = this.fb.group({
      name:        ['', [Validators.required, Validators.maxLength(80)]],
      description: ['', [Validators.maxLength(300)]],
      wallSize:    [3,  [Validators.required, Validators.min(3), Validators.max(5)]],
      keeperSpeed: [0.5,[Validators.required, Validators.min(0.3), Validators.max(0.9)]],
      maxAttempts: [5,  [Validators.required, Validators.min(1), Validators.max(20)]],
      active:      [true]
    });
  }

  private load(): void {
    this.loading = true;
    this.fkService.getChallenges().subscribe({
      next: (list) => { this.challenges = list; this.loading = false; },
      error: () => { this.error = 'Failed to load challenges.'; this.loading = false; }
    });
  }

  openCreate(): void {
    this.editingId = null;
    this.form.reset({ wallSize: 3, keeperSpeed: 0.5, maxAttempts: 5, active: true });
    this.showModal = true;
  }

  openEdit(c: FreekickChallenge): void {
    this.editingId = c.id ?? null;
    this.form.setValue({
      name: c.name, description: c.description,
      wallSize: c.wallSize, keeperSpeed: c.keeperSpeed,
      maxAttempts: c.maxAttempts, active: c.active
    });
    this.showModal = true;
  }

  closeModal(): void { this.showModal = false; this.error = null; }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const dto: FreekickChallenge = this.form.value;
    const req = this.editingId
      ? this.fkService.updateChallenge(this.editingId, dto)
      : this.fkService.createChallenge(dto);

    req.subscribe({
      next: () => {
        this.saving = false;
        this.showModal = false;
        this.flash(this.editingId ? 'Challenge updated.' : 'Challenge created.');
        this.load();
      },
      error: () => { this.saving = false; this.error = 'Save failed. Please try again.'; }
    });
  }

  delete(c: FreekickChallenge): void {
    if (!c.id || !confirm(`Delete "${c.name}"?`)) return;
    this.fkService.deleteChallenge(c.id).subscribe({
      next: () => { this.flash('Challenge deleted.'); this.load(); },
      error: () => { this.error = 'Delete failed.'; }
    });
  }

  private flash(msg: string): void {
    this.successMsg = msg;
    setTimeout(() => (this.successMsg = null), 3500);
  }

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

  get f() { return this.form.controls; }
}
