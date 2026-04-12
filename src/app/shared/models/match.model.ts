export interface Match {
  id?: number;
  tournament?: {
    id?: number;
    name: string;
    startDate: string;
    endDate: string;
    status: 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  };
  user?: {
    id: number;
    username: string;
    email: string;
  };
  homeTeamId: number;
  awayTeamId: number;
  matchDate: string; // LocalDateTime from backend
  homeScore?: number;
  awayScore?: number;
  status: MatchStatus;
  // Player spot tracking fields
  maxPlayersPerTeam?: number;
  homeTeamParticipants?: number;
  awayTeamParticipants?: number;
}

export enum MatchStatus {
  SCHEDULED = 'SCHEDULED',
  PLAYED = 'PLAYED',
  CANCELLED = 'CANCELLED'
}
