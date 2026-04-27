export type UserRole = 'USER' | 'ADMIN' | 'STADIUM_OWNER' | 'MODERATOR';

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
  /** Present on GET /api/users/me when backend supports Face ID */
  faceLoginEnabled?: boolean;
}

export interface FaceLoginRequest {
  username: string;
  descriptor: number[];
}

export interface UpdateProfileRequest {
  username?: string;
  email?: string;
  password?: string;
}

