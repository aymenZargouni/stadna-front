import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { API_CONFIG } from '../../shared/services/api.config';

@Injectable()
export class AuthTokenInterceptor implements HttpInterceptor {
  constructor(private readonly auth: AuthService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.auth.accessToken;
    if (!token) return next.handle(req);

    // Only attach token to our API calls.
    if (!req.url.startsWith(API_CONFIG.baseUrl)) return next.handle(req);

    // Never send JWT on public auth endpoints (avoids Spring Security treating the request
    // as an authenticated non-admin hitting /api/users/** → 403 instead of running login).
    const pathAfterBase = req.url.slice(API_CONFIG.baseUrl.length);
    if (pathAfterBase.startsWith('/users/login') || pathAfterBase.startsWith('/users/register')) {
      return next.handle(req);
    }

    return next.handle(
      req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    );
  }
}

