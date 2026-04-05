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
}

export enum MatchStatus {
  SCHEDULED = 'SCHEDULED',
  PLAYED = 'PLAYED',
  CANCELLED = 'CANCELLED'
}
