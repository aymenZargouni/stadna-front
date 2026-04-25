export interface User {
  id: number;
  username: string;
  email?: string;
  role?: string;
}

export interface TeamMember {
  id: number;
  teamId: number;
  userId: number | undefined;
  user?: User;
  position: string;
  price: number;
  isActive: boolean;
  joinDate?: string;
}
