import { Injectable } from '@angular/core';
import { CanMatch, Route, Router, UrlSegment, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanMatch {
  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  canMatch(route: Route, segments: UrlSegment[]): boolean | UrlTree {
    return this.auth.isAuthenticated ? true : this.router.parseUrl('/login');
  }
}

