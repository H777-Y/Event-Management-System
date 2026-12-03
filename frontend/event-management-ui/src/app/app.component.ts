import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header class="topbar">
      <a class="brand" routerLink="/"><span class="brand-mark">✦</span><span>Pop &amp; Plan Event</span></a>
      <nav>
        <button type="button" class="theme-toggle" (click)="theme.toggle()" [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to night mode'" [title]="theme.isDark() ? 'Switch to light mode' : 'Switch to night mode'">{{ theme.isDark() ? '☀' : '☾' }}</button>
        @if (auth.currentUser()) {
          <a routerLink="/dashboard" routerLinkActive="active">Overview</a>
          <a routerLink="/events" routerLinkActive="active">Events</a>
          <a routerLink="/profile" routerLinkActive="active">Profile</a>
          @if (auth.hasRole('Participant')) { <a routerLink="/bookings" routerLinkActive="active">My bookings</a> }
          @if (auth.hasRole('SuperAdmin','EventOrganiser')) { <a routerLink="/reports" routerLinkActive="active">Reports</a> }
          @if (auth.hasRole('SuperAdmin')) { <a routerLink="/users" routerLinkActive="active">Users</a> }
          <span class="user">{{ auth.currentUser()?.fullName }}</span>
          <button class="btn btn-outline" (click)="auth.logout()">Sign out</button>
        } @else {
          <a routerLink="/events">Events</a>
          <a routerLink="/login">Sign in</a>
          <a class="btn btn-primary" routerLink="/register">Create account</a>
        }
      </nav>
    </header>
    <main class="container"><router-outlet /></main>
    <footer>XYZ Events · Event Management Platform</footer>
  `
})
export class AppComponent { auth = inject(AuthService); theme = inject(ThemeService); }
