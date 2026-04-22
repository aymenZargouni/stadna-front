import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tournament, TournamentMatchInfo } from '../../../shared/models/tournament.model';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';
import { TournamentService } from '../../../shared/services/tournament.service';
import { AlertService } from '../../../shared/services/alert.service';
import { TournamentScoreModalComponent } from './tournament-score-modal.component';

interface BracketMatch {
  match: Match;
  info: TournamentMatchInfo;
  round: number;
  position: number;
  homeTeamName: string;
  awayTeamName: string;
  isHomeWinner: boolean;
  isAwayWinner: boolean;
  homeSeed?: number;
  awaySeed?: number;
}

interface BracketRound {
  round: number;
  roundName: string;
  matches: BracketMatch[];
}

@Component({
  selector: 'app-tournament-bracket',
  standalone: true,
  imports: [CommonModule, TournamentScoreModalComponent],
  templateUrl: './tournament-bracket.component.html',
  styleUrls: ['./tournament-bracket.component.css']
})
export class TournamentBracketComponent {
  @Input() tournament: Tournament | null = null;
  @Input() teams: Team[] = [];

  showScoreModal = false;
  selectedMatch: BracketMatch | null = null;

  constructor(
    private tournamentService: TournamentService,
    private alertService: AlertService
  ) {}

  get bracketRounds(): BracketRound[] {
    if (!this.tournament) return [];

    const matches = this.tournament.matches || [];
    let infos = this.tournament.tournamentMatchInfos || [];

    // Aggressive Fallback: Look for info in matches if the main collection is missing
    if (infos.length === 0 && matches.length > 0) {
      infos = matches
        .map(m => (m as any).tournamentInfo || (m as any).bracketInfo || (m as any).matchInfo || (m as any).info)
        .filter(info => !!info);
    }

    // Second Fallback: If still no infos, but we have matches, maybe the matches ARE the infos?
    // (Check if any match has a 'round' property directly)
    if (infos.length === 0 && matches.length > 0) {
      infos = matches.filter(m => (m as any).round !== undefined);
    }

    if (!infos || infos.length === 0 || !matches || matches.length === 0) {
      return [];
    }

    // Group by round
    const roundMap = new Map<number, BracketRound>();
    
    // Defensive maxRound calculation
    const roundNumbers = infos.map(i => i.round || 1).filter(r => !isNaN(r));
    const maxRound = roundNumbers.length > 0 ? Math.max(...roundNumbers) : 1;

    infos.forEach(info => {
      // Find match ID (check multiple possible property names)
      const infoMatchId = info.matchId || (info as any).id || (info as any).match?.id;
      if (!infoMatchId) return;

      const match = matches.find(m => m.id == infoMatchId);
      if (!match) return;

      const roundNum = info.round || 1;
      if (!roundMap.has(roundNum)) {
        const roundNames: { [key: number]: string } = {
          1: 'Final',
          2: 'Semifinals',
          3: 'Quarterfinals',
          4: 'Round of 16',
          5: 'Round of 32'
        };
        roundMap.set(roundNum, {
          round: roundNum,
          roundName: roundNames[roundNum] || `Round ${roundNum}`,
          matches: []
        });
      }

      const homeScore = match.homeScore;
      const awayScore = match.awayScore;
      const isPlayed = homeScore !== null && awayScore !== null;
      const mNum = info.matchNumber || 1;

      const bracketMatch: BracketMatch = {
        match,
        info,
        round: roundNum,
        position: mNum,
        homeTeamName: this.getTeamName(match.homeTeamId),
        awayTeamName: this.getTeamName(match.awayTeamId),
        isHomeWinner: isPlayed && homeScore! > awayScore!,
        isAwayWinner: isPlayed && awayScore! > homeScore!
      };

      // Add seeds for the first round
      if (roundNum === maxRound) {
        bracketMatch.homeSeed = (mNum * 2) - 1;
        bracketMatch.awaySeed = mNum * 2;
      }

      roundMap.get(roundNum)!.matches.push(bracketMatch);
    });

    // Final filter: remove empty rounds and sort
    return Array.from(roundMap.values())
      .filter(r => r.matches.length > 0)
      .sort((a, b) => b.round - a.round)
      .map(round => ({
        ...round,
        matches: round.matches.sort((a, b) => a.position - b.position)
      }));
  }

  getFinalWinner(): string {
    const finalRound = this.bracketRounds.find(r => r.round === 1);
    if (!finalRound || finalRound.matches.length === 0) return 'TBD';
    
    const finalMatch = finalRound.matches[0];
    if (finalMatch.isHomeWinner) return finalMatch.homeTeamName;
    if (finalMatch.isAwayWinner) return finalMatch.awayTeamName;
    return 'TBD';
  }

  private getTeamName(teamId: number | string | null | undefined): string {
    if (!teamId) return 'TBD';
    const id = typeof teamId === 'string' ? parseInt(teamId, 10) : teamId;
    const team = this.teams.find(t => t.id === id);
    return team?.name || `Team ${id}`;
  }

  openScoreModal(matchWrapper: BracketMatch): void {
    if (!matchWrapper.match.id) return;
    this.selectedMatch = matchWrapper;
    this.showScoreModal = true;
  }

  handleScoreUpdate(scores: {homeScore: number, awayScore: number}): void {
    if (!this.selectedMatch?.match.id) return;

    this.tournamentService.updateMatchScore(this.selectedMatch.match.id, scores.homeScore, scores.awayScore).subscribe({
      next: () => {
        this.showScoreModal = false;
        this.selectedMatch = null;
        this.alertService.showAlert('Success', 'Score updated! Refreshing bracket...', 'success');
        setTimeout(() => window.location.reload(), 1000);
      },
      error: (err) => {
        console.error('Score update failed:', err);
        this.alertService.showAlert('Error', 'Failed to update score');
      }
    });
  }

  closeScoreModal(): void {
    this.showScoreModal = false;
    this.selectedMatch = null;
  }
}
