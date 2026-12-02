import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  template: `
    <header class="topbar">
      <a class="brand" routerLink="/">✦ XYZ Events</a>
      <nav>
        @if (auth.currentUser()) {
          <a routerLink="/">Dashboard</a>
          <a routerLink="/events">Events</a>
          @if (auth.hasRole('Participant')) { <a routerLink="/bookings">My bookings</a> }
          @if (auth.hasRole('SuperAdmin','EventOrganiser')) { <a routerLink="/reports">Reports</a> }
          @if (auth.hasRole('SuperAdmin')) { <a routerLink="/users">Users</a> }
          <span class="user">{{ auth.currentUser()?.fullName }}</span>
          <button class="btn btn-outline" (click)="auth.logout()">Sign out</button>
        } @else {
          <a routerLink="/login">Sign in</a>
          <a class="btn btn-primary" routerLink="/register">Create account</a>
        }
      </nav>
    </header>
    <main class="container"><router-outlet /></main>
    <footer>XYZ Events · Event Management Platform</footer>
  `
})
export class AppComponent { auth = inject(AuthService); }
