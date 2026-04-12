import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tournament, TournamentMatchInfo } from '../../../shared/models/tournament.model';
import { Match } from '../../../shared/models/match.model';
import { Team } from '../../../shared/models/team.model';

interface BracketMatch {
  match: Match;
  info: TournamentMatchInfo;
  round: number;
  position: number;
  homeTeamName: string;
  awayTeamName: string;
  isHomeWinner: boolean;
  isAwayWinner: boolean;
}

interface BracketRound {
  round: number;
  roundName: string;
  matches: BracketMatch[];
}

@Component({
  selector: 'app-tournament-bracket',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tournament-bracket.component.html',
  styleUrls: ['./tournament-bracket.component.css']
})
export class TournamentBracketComponent {
  @Input() tournament: Tournament | null = null;
  @Input() teams: Team[] = [];

  get bracketRounds(): BracketRound[] {
    if (!this.tournament?.matches || !this.tournament?.tournamentMatchInfos) {
      return [];
    }

    const matches = this.tournament.matches;
    const infos = this.tournament.tournamentMatchInfos;

    // Group by round
    const roundMap = new Map<number, BracketRound>();

    infos.forEach(info => {
      const match = matches.find(m => m.id === info.matchId);
      if (!match) return;

      const round = info.round || 1;
      if (!roundMap.has(round)) {
        const roundNames: { [key: number]: string } = {
          1: 'Final',
          2: 'Semifinals',
          3: 'Quarterfinals',
          4: 'Round of 16',
          5: 'Round of 32'
        };
        roundMap.set(round, {
          round,
          roundName: roundNames[round] || `Round ${round}`,
          matches: []
        });
      }

      const homeScore = match.homeScore;
      const awayScore = match.awayScore;
      const isPlayed = homeScore !== null && awayScore !== null;

      roundMap.get(round)!.matches.push({
        match,
        info,
        round,
        position: info.matchNumber || 0,
        homeTeamName: this.getTeamName(match.homeTeamId),
        awayTeamName: this.getTeamName(match.awayTeamId),
        isHomeWinner: isPlayed && homeScore! > awayScore!,
        isAwayWinner: isPlayed && awayScore! > homeScore!
      });
    });

    // Sort rounds descending (final first) and matches by position
    return Array.from(roundMap.values())
      .sort((a, b) => b.round - a.round)
      .map(round => ({
        ...round,
        matches: round.matches.sort((a, b) => a.position - b.position)
      }));
  }

  private getTeamName(teamId: number | null | undefined): string {
    if (!teamId) return 'TBD';
    const team = this.teams.find(t => t.id === teamId);
    return team?.name || `Team ${teamId}`;
  }
}
