import {TeamMember} from './team-member.model';

export interface Team {
  id?: number;
  name: string;
  captainId?: number;

  captain?: {
    id: number;
    username: string;
  };

  creationDate?: string;
  status?: string;
  matchId?: number;
  latitude?: number;
  longitude?: number;
  strength?: string;
  members?: TeamMember[];

}
