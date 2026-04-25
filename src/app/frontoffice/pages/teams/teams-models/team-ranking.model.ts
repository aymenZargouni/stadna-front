export interface TeamRanking {
  id?: number;
  teamId: number;
  season: number;
  points: number;
  position: number;
  matchesPlayed: number;
  wins: number;
  goalDifference: number;
}
