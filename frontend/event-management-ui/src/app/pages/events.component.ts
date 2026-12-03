import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { EventService } from '../core/event.service';
import { EventItem } from '../core/models';

@Component({
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <div class="section-heading">
      <div><p class="eyebrow">EVENT DIRECTORY</p><h1>Events</h1><p class="muted">Find an experience worth showing up for.</p></div>
      @if (auth.hasRole('SuperAdmin','EventOrganiser')) {
        <a class="btn btn-primary" routerLink="/events/create">＋ Create event</a>
      }
    </div>

    <form class="editor" (ngSubmit)="load()">
      <label>Search events
        <input name="search" [(ngModel)]="search" placeholder="Title, description, category, or location">
      </label>
      <button class="btn btn-primary">Search</button>
      @if (search) { <button type="button" class="btn btn-outline" (click)="clearSearch()">Clear</button> }
    </form>

    @if (notice) { <p class="success">{{ notice }}</p> }
    @if (error) { <p class="error">{{ error }}</p> }
    <div class="event-grid">
      @for (event of events; track event.id) {
        <article class="event-card"><div class="event-art">✦ <span>{{ event.category }}</span></div>
          <div class="event-content"><span class="pill">{{ event.status }}</span><h3>{{ event.title }}</h3><p class="muted">{{ event.description }}</p>
            <div class="meta">◷ {{ event.startsAtUtc | date:'medium' }}</div><div class="meta">⌖ {{ event.location }}</div>
            <div class="card-bottom"><span>{{ event.confirmedBookings }}/{{ event.capacity }} seats</span>
              @if (auth.hasRole('Participant') && event.status === 'Published') {
                <button class="btn btn-primary btn-small" (click)="book(event.id)">Book seat</button>
              }
              @if (auth.hasRole('SuperAdmin','EventOrganiser') && event.status === 'Draft' && canManage(event)) {
                <button class="btn btn-outline btn-small" (click)="publish(event.id)">Publish</button>
              }
              @if (canManage(event) && event.status !== 'Cancelled' && event.status !== 'Completed') {
                <a class="btn btn-outline btn-small" [routerLink]="['/events', event.id, 'edit']">Edit</a>
                <button class="btn btn-outline btn-small" (click)="cancelEvent(event.id)">Cancel event</button>
              }
              @if (canManage(event)) {
                <button class="btn btn-outline btn-small" (click)="deleteEvent(event.id)">Delete</button>
              }
            </div>
          </div></article>
      } @empty { <div class="empty">No events found. Try another search.</div> }
    </div>
  `
})
export class EventsComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(EventService);
  events: EventItem[] = [];
  search = '';
  error = '';
  notice = '';

  ngOnInit() {
    this.notice = window.history.state?.notice ?? '';
    this.load();
  }

  load() {
    this.error = '';
    this.api.events(this.auth.hasRole('SuperAdmin', 'EventOrganiser'), this.search).subscribe({
      next: rows => this.events = rows,
      error: () => this.error = 'Unable to load events.'
    });
  }

  clearSearch() { this.search = ''; this.load(); }

  canManage(event: EventItem) {
    return this.auth.hasRole('SuperAdmin') ||
      (this.auth.hasRole('EventOrganiser') && event.organiserId === this.auth.currentUser()?.userId);
  }

  cancelEvent(id: number) {
    this.api.cancelEvent(id).subscribe({ next: () => { this.notice = 'Event cancelled.'; this.load(); }, error: () => this.error = 'Could not cancel event.' });
  }
  deleteEvent(id: number) {
    if (!window.confirm('Delete this event? Events with registration history must be cancelled instead.')) return;
    this.api.deleteEvent(id).subscribe({
      next: () => { this.notice = 'Event deleted.'; this.load(); },
      error: e => this.error = typeof e.error === 'string' ? e.error : e.error?.title ?? 'Could not delete event.'
    });
  }
  publish(id: number) {
    this.api.publish(id).subscribe({ next: () => { this.notice = 'Event published.'; this.load(); }, error: () => this.error = 'Publish failed.' });
  }
  book(id: number) {
    this.api.book(id).subscribe({ next: (r: any) => { this.notice = r.message; this.load(); }, error: e => this.error = e.error ?? 'Booking failed.' });
  }
}
