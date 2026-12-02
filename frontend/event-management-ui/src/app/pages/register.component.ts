import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true, imports: [FormsModule, RouterLink],
  template: `
    <section class="auth-wrap">
      <aside class="auth-story"><p class="eyebrow">YOUR NEXT CHAPTER</p><h2>Find your people. Find your next event.</h2>
        <p class="muted">Create your account to explore experiences and book a place at the moments that matter.</p>
        <div class="auth-note">A community built around <strong>shared experiences</strong> ✦</div>
      </aside>
      <div class="auth-card">
      <p class="eyebrow">GET STARTED</p><h1>Create your account</h1>
      <p class="muted">New accounts are assigned the Participant role.</p>
      <form (ngSubmit)="submit()">
        <label>Full name</label><input name="name" [(ngModel)]="name" required maxlength="100">
        <label>Email address</label><input type="email" name="email" [(ngModel)]="email" required>
        <label>Password</label><input type="password" name="password" [(ngModel)]="password" required minlength="8" pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}" autocomplete="new-password" aria-describedby="password-hint">
        <small id="password-hint" class="muted">At least 8 characters, including uppercase, lowercase, a number and a symbol.</small>
        @if (message) { <p class="success">{{ message }}</p> }
        @if (error) { <p class="error">{{ error }}</p> }
        <button class="btn btn-primary full" [disabled]="busy">{{ busy ? 'Creating…' : 'Create account' }}</button>
      </form>
      <p class="muted center">Already registered? <a routerLink="/login">Sign in</a></p>
      </div>
    </section>
  `
})
export class RegisterComponent {
  private auth = inject(AuthService); private router = inject(Router);
  name = ''; email = ''; password = ''; error = ''; message = ''; busy = false;
  submit() {
    this.busy = true; this.error = ''; this.message = '';
    this.auth.register(this.name, this.email, this.password).subscribe({
      next: () => { this.message = 'Account created. Redirecting to sign in…'; setTimeout(() => this.router.navigateByUrl('/login'), 900); },
      error: err => { this.error = Array.isArray(err.error) ? err.error.join(' ') : (err.error?.message ?? 'Registration failed.'); this.busy = false; }
    });
  }
}

