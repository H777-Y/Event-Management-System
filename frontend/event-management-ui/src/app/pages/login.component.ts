import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true, imports: [FormsModule, RouterLink],
  template: `
    <section class="auth-wrap">
      <aside class="auth-story"><p class="eyebrow">MAKE ROOM FOR MOMENTS</p><h2>Good events bring us closer.</h2>
        <p class="muted">One simple place to discover events, save your seat, and keep every detail in reach.</p>
        <div class="auth-note">✦ &nbsp;Discover something <strong>worth showing up for</strong></div>
      </aside>
      <div class="auth-card">
      <p class="eyebrow">WELCOME BACK</p><h1>Sign in to Pop &amp; Plan Event</h1>
      <p class="muted">Manage events, bookings and your schedule.</p>
      <form (ngSubmit)="submit()">
        <label>Email address</label><input type="email" name="email" [(ngModel)]="email" required autocomplete="email">
        <label>Password</label><input type="password" name="password" [(ngModel)]="password" required autocomplete="current-password">
        @if (error) { <p class="error">{{ error }}</p> }
        <button class="btn btn-primary full" [disabled]="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
      </form>
      <p class="muted center">New here? <a routerLink="/register">Create an account</a></p>
      </div>
    </section>
  `
})
export class LoginComponent {
  private auth = inject(AuthService); private router = inject(Router);
  email = ''; password = ''; error = ''; busy = false;
  submit() {
    this.busy = true; this.error = '';
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: err => { this.error = err.error?.message ?? 'Unable to sign in. Check your details and API connection.'; this.busy = false; }
    });
  }
}
