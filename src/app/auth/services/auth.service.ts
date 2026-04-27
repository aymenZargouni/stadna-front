import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { API_CONFIG } from '../../shared/services/api.config';
import type {
  AuthResponse,
  AuthSession,
  FaceLoginRequest,
  LoginRequest,
  RegisterRequest,
  MeResponse,
  UpdateProfileRequest,
  UserRole
} from './auth.models';

const LS_KEY = 'stadna.auth';
const SS_KEY = 'stadna.auth.session';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiBase = API_CONFIG.baseUrl;

  private readonly sessionSubject = new BehaviorSubject<AuthSession | null>(this.loadSession());
  readonly session$ = this.sessionSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  get session(): AuthSession | null {
    return this.sessionSubject.value;
  }

  get accessToken(): string | null {
    return this.session?.accessToken ?? null;
  }

  get role(): UserRole | null {
    return this.session?.role ?? null;
  }

  get isAuthenticated(): boolean {
    const s = this.session;
    return !!s && s.expiresAtMs > Date.now();
  }

  login(payload: LoginRequest, remember: boolean): Observable<AuthSession> {
    return this.http.post<AuthResponse>(`${this.apiBase}/users/login`, payload).pipe(
      map((res) => this.toSession(res)),
      tap((session) => this.persistSession(session, remember))
    );
  }

  loginWithFace(payload: FaceLoginRequest, remember: boolean): Observable<AuthSession> {
    return this.http.post<AuthResponse>(`${this.apiBase}/users/login-face`, payload).pipe(
      map((res) => this.toSession(res)),
      tap((session) => this.persistSession(session, remember))
    );
  }

  enrollFace(descriptor: number[]): Observable<void> {
    return this.http.post<void>(`${this.apiBase}/users/me/face`, { descriptor });
  }

  removeFaceLogin(): Observable<void> {
    return this.http.delete<void>(`${this.apiBase}/users/me/face`);
  }

  register(payload: RegisterRequest): Observable<unknown> {
    return this.http.post(`${this.apiBase}/users/register`, payload);
  }

  me(): Observable<MeResponse> {
    return this.http.get<MeResponse>(`${this.apiBase}/users/me`);
  }

  updateMe(payload: UpdateProfileRequest): Observable<MeResponse> {
    return this.http.put<MeResponse>(`${this.apiBase}/users/me`, payload).pipe(
      tap((me) => this.refreshSessionFromMe(me))
    );
  }

  logout(): void {
    localStorage.removeItem(LS_KEY);
    sessionStorage.removeItem(SS_KEY);
    this.sessionSubject.next(null);
  }

  private toSession(res: AuthResponse): AuthSession {
    const expiresAtMs = Date.now() + res.expiresInSeconds * 1000;
    return {
      accessToken: res.accessToken,
      expiresAtMs,
      userId: res.userId,
      username: res.username,
      role: res.role
    };
  }

  private persistSession(session: AuthSession, remember: boolean): void {
    const raw = JSON.stringify(session);
    if (remember) {
      localStorage.setItem(LS_KEY, raw);
      sessionStorage.removeItem(SS_KEY);
    } else {
      sessionStorage.setItem(SS_KEY, raw);
      localStorage.removeItem(LS_KEY);
    }
    this.sessionSubject.next(session);
  }

  private refreshSessionFromMe(me: MeResponse): void {
    const current = this.sessionSubject.value;
    if (!current) return;

    const next: AuthSession = {
      ...current,
      username: me.username ?? current.username,
      role: me.role ?? current.role
    };

    // Keep same storage location as existing session
    const inLocal = !!localStorage.getItem(LS_KEY);
    const raw = JSON.stringify(next);
    if (inLocal) {
      localStorage.setItem(LS_KEY, raw);
    } else if (sessionStorage.getItem(SS_KEY)) {
      sessionStorage.setItem(SS_KEY, raw);
    }
    this.sessionSubject.next(next);
  }

  private loadSession(): AuthSession | null {
    const fromLocal = localStorage.getItem(LS_KEY);
    const fromSession = sessionStorage.getItem(SS_KEY);
    const raw = fromLocal ?? fromSession;
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as AuthSession;
      if (!parsed?.accessToken || !parsed?.expiresAtMs) return null;
      if (parsed.expiresAtMs <= Date.now()) return null;
      return parsed;
    } catch {
      return null;
    }
  }
  getAllUsers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiBase}/users`);
  }
}

