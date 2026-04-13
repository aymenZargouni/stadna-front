export interface Team {
  id?: number;
  name: string;
  captainId?: number;

  captain?: {
    id: number;
    username: string;
  };

  creationDate?: string;

  status?: 'ACTIVE' | 'IN_MATCH' | 'CLOSED';
  matchId?: number;
}
