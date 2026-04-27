export interface Team {
  id?: number;
  name: string;
  creationDate: string; // LocalDateTime from backend
  captainId: number;
  members?: TeamMember[];
  rankings?: any[]; // TeamRanking[] - using any to avoid circular dependency
}

export interface TeamMember {
  id?: number;
  teamId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  position?: string;
  jerseyNumber?: number;
  isCaptain?: boolean;
  joinDate: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
}
