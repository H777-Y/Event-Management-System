import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';

interface ProfileInfo { fullName: string; email: string; roles: string[]; }

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="profile-page">
      <div class="section-heading"><div><p class="eyebrow">ACCOUNT SETTINGS</p><h1>Your profile</h1><p class="muted">Keep your account details up to date.</p></div></div>
      @if (error) { <p class="error">{{ error }}</p> }
      @if (saved) { <p class="success">Your profile has been updated.</p> }
      <div class="profile-layout">
        <aside class="profile-summary panel"><div class="profile-avatar profile-avatar-large">{{ profile.fullName.charAt(0).toUpperCase() || '?' }}</div><h2>{{ profile.fullName || 'Your name' }}</h2><p class="muted">{{ profile.email }}</p><div class="role-list">@for (role of profile.roles; track role) { <span class="pill">{{ role }}</span> }</div><p class="profile-note">Your role controls which event tools and reports are available to you.</p></aside>
        <form class="profile-form panel" (ngSubmit)="save()"><p class="eyebrow">PERSONAL DETAILS</p><h2>Account information</h2>
          <label for="fullName">Full name</label><input id="fullName" name="fullName" [(ngModel)]="fullName" maxlength="100" required autocomplete="name">
          <label for="email">Email address</label><input id="email" name="email" [value]="profile.email" readonly aria-describedby="email-note">
          <small id="email-note" class="muted">Email is your sign-in address and cannot be changed here.</small>
          <div class="form-actions"><button type="submit" class="btn btn-primary" [disabled]="busy || !fullName.trim()">{{ busy ? 'Saving…' : 'Save changes' }}</button><button type="button" class="btn btn-outline" (click)="reset()" [disabled]="busy">Reset</button></div>
        </form>
      </div>
    </section>
  `
})
export class ProfileComponent implements OnInit {
  private readonly auth = inject(AuthService);
  profile: ProfileInfo = { fullName: '', email: '', roles: [] };
  fullName = '';
  error = '';
  saved = false;
  busy = false;
  ngOnInit() {
    this.auth.profile().subscribe({ next: value => { this.profile = value; this.fullName = value.fullName; }, error: () => this.error = 'Could not load your profile. Please sign in again.' });
  }
  reset() { this.fullName = this.profile.fullName; this.error = ''; this.saved = false; }
  save() {
    const name = this.fullName.trim();
    if (!name) { this.error = 'Enter your name before saving.'; return; }
    this.busy = true; this.error = ''; this.saved = false;
    this.auth.updateProfile(name).subscribe({
      next: value => { this.profile = { ...this.profile, fullName: value.fullName }; this.fullName = value.fullName; this.saved = true; this.busy = false; },
      error: () => { this.error = 'Your profile could not be saved. Please try again.'; this.busy = false; }
    });
  }
}
