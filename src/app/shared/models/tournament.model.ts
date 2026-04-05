export interface Tournament {
  id?: number;
  name: string;
  startDate: string; // LocalDate from backend
  endDate: string;   // LocalDate from backend
  status: TournamentStatus;
  matches?: any[]; // Match[] - using any to avoid circular dependency
  matchIds?: number[]; // Transient field for API requests
}

export enum TournamentStatus {
  UPCOMING = 'UPCOMING',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}
