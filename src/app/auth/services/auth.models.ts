export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR' | 'STADIUM_OWNER';

export interface AuthResponse {
  accessToken: string;
  tokenType: string; // "Bearer"
  expiresInSeconds: number;
  userId: number;
  username: string;
  role: UserRole;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface AuthSession {
  accessToken: string;
  expiresAtMs: number;
  userId: number;
  username: string;
  role: UserRole;
}

export interface MeResponse {
  id: number;
  username: string;
  email: string;
  role: UserRole;
}

export interface UpdateProfileRequest {
  username?: string;
  email?: string;
  password?: string;
}

