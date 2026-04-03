import { Injectable } from '@angular/core';
import { CanMatch, Route, Router, UrlSegment, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanMatch {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  canMatch(route: Route, segments: UrlSegment[]): boolean | UrlTree {
    if (!this.auth.isAuthenticated) {
      return this.router.parseUrl('/login');
    }
    if (this.auth.role !== 'ADMIN') {
      return this.router.parseUrl('/');
    }
    return true;
  }
}

