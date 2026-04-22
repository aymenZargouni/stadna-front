import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tournament } from '../../../shared/models/tournament.model';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { TournamentService } from '../../../shared/services/tournament.service';
import { AlertService } from '../../../shared/services/alert.service';
import { TournamentScoreModalComponent } from './tournament-score-modal.component';

interface LeagueTeamStats {
  teamId: number;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

@Component({
  selector: 'app-tournament-league-table',
  standalone: true,
  imports: [CommonModule, TournamentScoreModalComponent],
  templateUrl: './tournament-league-table.component.html',
  styleUrls: ['./tournament-league-table.component.css']
})
export class TournamentLeagueTableComponent implements OnChanges {
  @Input() tournament: Tournament | null = null;
  @Input() teams: Team[] = [];

  leagueTable: LeagueTeamStats[] = [];
  showScoreModal = false;
  selectedMatch: Match | null = null;

  constructor(
    private tournamentService: TournamentService,
    private alertService: AlertService
  ) {}

  ngOnChanges(): void {
    this.calculateLeagueTable();
  }

  private calculateLeagueTable(): void {
    if (!this.tournament?.matches) {
      this.leagueTable = [];
      return;
    }

    const matches = this.tournament.matches.filter((m: Match) => 
      m.status === 'PLAYED' && m.homeScore !== null && m.awayScore !== null
    );

    const teamStatsMap = new Map<number, LeagueTeamStats>();

    matches.forEach((match: Match) => {
      if (!match.homeTeamId || !match.awayTeamId) return;

      // Initialize teams if not exists
      if (!teamStatsMap.has(match.homeTeamId)) {
        teamStatsMap.set(match.homeTeamId, this.createEmptyStats(match.homeTeamId));
      }
      if (!teamStatsMap.has(match.awayTeamId)) {
        teamStatsMap.set(match.awayTeamId, this.createEmptyStats(match.awayTeamId));
      }

      const homeStats = teamStatsMap.get(match.homeTeamId)!;
      const awayStats = teamStatsMap.get(match.awayTeamId)!;

      // Update played
      homeStats.played++;
      awayStats.played++;

      // Update goals
      homeStats.goalsFor += match.homeScore || 0;
      homeStats.goalsAgainst += match.awayScore || 0;
      awayStats.goalsFor += match.awayScore || 0;
      awayStats.goalsAgainst += match.homeScore || 0;

      // Determine winner
      if (match.homeScore! > match.awayScore!) {
        homeStats.won++;
        homeStats.points += 3;
        awayStats.lost++;
      } else if (match.awayScore! > match.homeScore!) {
        awayStats.won++;
        awayStats.points += 3;
        homeStats.lost++;
      } else {
        homeStats.drawn++;
        awayStats.drawn++;
        homeStats.points += 1;
        awayStats.points += 1;
      }
    });

    // Calculate goal differences
    teamStatsMap.forEach(stats => {
      stats.goalDifference = stats.goalsFor - stats.goalsAgainst;
    });

    // Convert to array and sort by points, then goal difference, then goals for
    this.leagueTable = Array.from(teamStatsMap.values())
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
        return b.goalsFor - a.goalsFor;
      });
  }

  private createEmptyStats(teamId: number): LeagueTeamStats {
    const team = this.teams.find(t => t.id === teamId);
    return {
      teamId,
      teamName: team?.name || `Team ${teamId}`,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0
    };
  }

  getRankClass(index: number): string {
    if (index === 0) return 'bg-amber-500/30 text-amber-300';
    if (index === 1) return 'bg-slate-400/30 text-slate-300';
    if (index === 2) return 'bg-amber-700/30 text-amber-400';
    return 'bg-slate-600/30 text-slate-400';
  }

  getTeamName(teamId: number | string | null | undefined): string {
    if (!teamId) return 'TBD';
    const id = typeof teamId === 'string' ? parseInt(teamId, 10) : teamId;
    const team = this.teams.find(t => t.id === id);
    return team?.name || `Team ${id}`;
  }

  openScoreModal(match: Match): void {
    if (!match.id) return;
    this.selectedMatch = match;
    this.showScoreModal = true;
  }

  handleScoreUpdate(scores: {homeScore: number, awayScore: number}): void {
    if (!this.selectedMatch?.id) return;

    this.tournamentService.updateMatchScore(this.selectedMatch.id, scores.homeScore, scores.awayScore).subscribe({
      next: () => {
        this.showScoreModal = false;
        this.selectedMatch = null;
        this.alertService.showAlert('Success', 'Match updated! Refreshing standings...', 'success');
        setTimeout(() => window.location.reload(), 1000);
      },
      error: (err) => this.alertService.showAlert('Error', 'Failed to update score')
    });
  }

  closeScoreModal(): void {
    this.showScoreModal = false;
    this.selectedMatch = null;
  }
}
