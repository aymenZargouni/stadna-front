import { Component, inject, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private readonly router = inject(Router);

  /** When false, full-screen back office (no public navbar/footer). */
  showPublicChrome = true;

  ngOnInit(): void {
    this.syncChrome(this.router.url);
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      this.syncChrome(e.urlAfterRedirects);
    });
  }

  private syncChrome(url: string): void {
    this.showPublicChrome = !url.split('?')[0].startsWith('/admin');
  }
}
