import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { EventService } from '../core/event.service';
import { DashboardReport, EventItem } from '../core/models';

@Component({
  standalone: true, imports: [DatePipe, RouterLink],
  template: `
    <section class="hero">
      <div><p class="eyebrow">EVENT OPERATIONS</p><h1>Good to see you, {{ auth.currentUser()?.fullName }}.</h1>
      <p>Here’s what’s happening across your event workspace.</p></div>
      <a routerLink="/events" class="btn btn-light">Explore events →</a>
    </section>
    @if (auth.hasRole('SuperAdmin','EventOrganiser')) {
      <div class="stats">
        <article class="stat"><span>Total events</span><strong>{{ report?.totalEvents ?? '—' }}</strong></article>
        <article class="stat"><span>Published</span><strong>{{ report?.publishedEvents ?? '—' }}</strong></article>
        <article class="stat"><span>Participants</span><strong>{{ report?.totalParticipants ?? '—' }}</strong></article>
        <article class="stat"><span>Total bookings</span><strong>{{ report?.totalBookings ?? '—' }}</strong></article>
        <article class="stat"><span>Available seats</span><strong>{{ report?.availableSeats ?? '—' }}</strong></article>
        <article class="stat"><span>Confirmed bookings</span><strong>{{ report?.confirmedBookings ?? '—' }}</strong></article>
      </div>
    }
    @if (auth.hasRole('Participant')) {
      <div class="stats">
        <article class="stat"><span>My bookings</span><strong>{{ report?.totalBookings ?? '—' }}</strong></article>
        <article class="stat"><span>Confirmed</span><strong>{{ report?.confirmedBookings ?? '—' }}</strong></article>
        <article class="stat"><span>Waitlisted</span><strong>{{ report?.waitlistedBookings ?? '—' }}</strong></article>
        <article class="stat"><span>Cancelled</span><strong>{{ report?.cancelledBookings ?? '—' }}</strong></article>
      </div>
    }
    @if (auth.currentUser(); as user) {
      <section class="profile-panel panel">
        <div class="profile-avatar">{{ user.fullName.charAt(0).toUpperCase() }}</div>
        <div class="profile-copy"><p class="eyebrow">YOUR PROFILE</p><h2>{{ user.fullName }}</h2><p class="muted">{{ user.email }}</p>
          <div class="role-list">@for (role of user.roles; track role) { <span class="pill">{{ role }}</span> }</div>
        </div>
        <a routerLink="/profile" class="btn btn-outline">Manage profile</a>
      </section>
    }
    <div class="section-heading"><div><p class="eyebrow">UP NEXT</p><h2>Discover events</h2></div><a routerLink="/events">View all events →</a></div>
    @if (error) { <p class="error">{{ error }}</p> }
    <div class="event-grid">
      @for (event of events; track event.id) {
        <article class="event-card"><div class="event-art">✦ <span>{{ event.category }}</span></div>
          <div class="event-content"><span class="pill">{{ event.status }}</span><h3>{{ event.title }}</h3>
            <p class="muted">{{ event.description }}</p><div class="meta">◷ {{ event.startsAtUtc | date:'medium' }}</div>
            <div class="meta">⌖ {{ event.location }}</div>
            <div class="card-bottom"><span>{{ event.confirmedBookings }}/{{ event.capacity }} seats</span><a routerLink="/events">Details →</a></div>
          </div></article>
      } @empty { <div class="empty">No published events yet. Check back soon.</div> }
    </div>
  `
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService); private api = inject(EventService);
  report: (DashboardReport & { cancelledBookings: number }) | null = null; events: EventItem[] = []; error = '';
  ngOnInit() {
    this.api.events().subscribe({ next: x => this.events = x.slice(0, 3), error: () => this.error = 'Could not load events. Is the API running?' });
    if (this.auth.hasRole('SuperAdmin','EventOrganiser'))
      this.api.dashboard().subscribe({ next: x => this.report = x, error: () => this.error = 'Could not load dashboard report.' });
    if (this.auth.hasRole('Participant'))
      this.api.myDashboard().subscribe({ next: x => this.report = { ...x, totalEvents: 0, publishedEvents: 0, totalParticipants: 0, availableSeats: 0 }, error: () => this.error = 'Could not load dashboard report.' });
  }
}
