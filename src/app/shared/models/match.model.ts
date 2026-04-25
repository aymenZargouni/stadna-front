export interface Match {
  id?: number;
  type?: 'TOURNAMENT' | 'CASUAL';
  homeTeamName?: string;
  awayTeamName?: string;
  tournamentId?: number;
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
  // Casual match fields
  matchType?: MatchType;
  creatorUserId?: number;
  skillLevel?: SkillLevel;
  isPrivate?: boolean;
  matchCode?: string;
  description?: string;
  
  occurrenceProbability?: number;
  safetyWarning?: string;
  recommendedByAi?: boolean;
  aiScore?: number;
  latitude?: number;
  longitude?: number;
}

export enum MatchStatus {
  SCHEDULED = 'SCHEDULED',
  PLAYED = 'PLAYED',
  CANCELLED = 'CANCELLED'
}

export enum MatchType {
  TOURNAMENT = 'TOURNAMENT',
  CASUAL = 'CASUAL'
}

export enum SkillLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  ANY = 'ANY'
}
