export interface Tournament {
  id?: number;
  name: string;
  startDate: string; // LocalDate from backend
  endDate: string;   // LocalDate from backend
  status: TournamentStatus;
  // Smart Tournament Generator fields
  type?: TournamentType;
  numberOfTeams?: number;
  currentRound?: number;
  generated?: boolean;
  winningTeamId?: number;
  matches?: any[]; // Match[] - using any to avoid circular dependency
  matchIds?: number[]; // Transient field for API requests
  tournamentMatchInfos?: TournamentMatchInfo[];
}

export enum TournamentStatus {
  UPCOMING = 'UPCOMING',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum TournamentType {
  KNOCKOUT = 'KNOCKOUT',
  LEAGUE = 'LEAGUE'
}

export interface TournamentMatchInfo {
  id?: number;
  matchId: number;
  tournamentId: number;
  round?: number;
  matchNumber?: number;
  nextMatchId?: number;
  isFinal?: boolean;
  leaguePointsHome?: number;
  leaguePointsAway?: number;
  winnerAdvanced?: boolean;
}
