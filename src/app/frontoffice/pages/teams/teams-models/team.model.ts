import { TeamMember } from './team-member.model';
import { TeamRanking } from './team-ranking.model';

export interface Team {
  id?: number;
  name: string;
  captainId?: number;

  captain?: {
    id: number;
    username: string;
  };

  creationDate?: string;

 // relations
  //members?: TeamMember[];
 // rankings?: TeamRanking[];
}
