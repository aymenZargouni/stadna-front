import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatchService } from '../../../shared/services/match.service';
import { TeamService } from '../../../shared/services/team.service';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';

@Component({
  selector: 'app-match-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './match-detail.component.html',
  styleUrls: ['./match-detail.component.css']
})
export class MatchDetailComponent implements OnInit {
  match: Match | null = null;
  homeTeam: Team | null = null;
  awayTeam: Team | null = null;
  loading = false;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private matchService: MatchService,
    private teamService: TeamService
  ) {}

  ngOnInit(): void {
    const matchId = this.route.snapshot.paramMap.get('id');
    if (matchId) {
      this.loadMatch(Number(matchId));
    } else {
      this.error = 'Match ID not provided';
    }
  }

  loadMatch(id: number): void {
    this.loading = true;
    this.error = null;
    
    this.matchService.getById(id).subscribe({
      next: (match) => {
        this.match = match;
        this.loading = false;
        this.loadTeamDetails(match.homeTeamId, match.awayTeamId);
      },
      error: (err) => {
        this.error = 'Failed to load match details. Please try again later.';
        this.loading = false;
        console.error('Error loading match:', err);
      }
    });
  }

  loadTeamDetails(homeTeamId: number, awayTeamId: number): void {
    // Load both teams in parallel
    this.teamService.getById(homeTeamId).subscribe({
      next: (team) => {
        this.homeTeam = team;
      },
      error: (err) => {
        console.error('Error loading home team:', err);
      }
    });

    this.teamService.getById(awayTeamId).subscribe({
      next: (team) => {
        this.awayTeam = team;
      },
      error: (err) => {
        console.error('Error loading away team:', err);
      }
    });
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'SCHEDULED': return 'bg-blue-500/20 text-blue-300';
      case 'PLAYED': return 'bg-green-500/20 text-green-300';
      case 'CANCELLED': return 'bg-red-500/20 text-red-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  formatTime(dateString: string): string {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  goBack(): void {
    this.router.navigate(['/front/matches']);
  }
}
