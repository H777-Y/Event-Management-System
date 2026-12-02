import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { EventService } from '../core/event.service';
import { EventItem } from '../core/models';

@Component({
  standalone: true, imports: [DatePipe, FormsModule],
  template: `
    <div class="section-heading"><div><p class="eyebrow">EVENT DIRECTORY</p><h1>Events</h1><p class="muted">Find an experience worth showing up for.</p></div>
      @if (auth.hasRole('SuperAdmin','EventOrganiser')) { <button class="btn btn-primary" (click)="newEvent()">＋ Create event</button> }
    </div>
    @if (showForm) {
      <form class="editor" (ngSubmit)="create()"><h2>Create an event</h2>
        <div class="form-grid">
          <label>Title<input name="title" [(ngModel)]="form.title" required></label>
          <label>Category<input name="category" [(ngModel)]="form.category" required></label>
          <label>Location<input name="location" [(ngModel)]="form.location" required></label>
          <label>Capacity<input type="number" name="capacity" [(ngModel)]="form.capacity" min="1" required></label>
          <label>Starts (local time)<input type="datetime-local" name="starts" [(ngModel)]="form.starts" required></label>
          <label>Ends (local time)<input type="datetime-local" name="ends" [(ngModel)]="form.ends" required></label>
        </div>
        <label>Description<textarea name="description" [(ngModel)]="form.description" required rows="3"></textarea></label>
        <button class="btn btn-primary">{{ editingId ? 'Save changes' : 'Save draft' }}</button> <button type="button" class="btn btn-outline" (click)="showForm=false; editingId=null">Close</button>
      </form>
    }
    @if (notice) { <p class="success">{{ notice }}</p> } @if (error) { <p class="error">{{ error }}</p> }
    <div class="event-grid">
      @for (event of events; track event.id) {
        <article class="event-card"><div class="event-art">✦ <span>{{ event.category }}</span></div>
          <div class="event-content"><span class="pill">{{ event.status }}</span><h3>{{ event.title }}</h3><p class="muted">{{ event.description }}</p>
            <div class="meta">◷ {{ event.startsAtUtc | date:'medium' }}</div><div class="meta">⌖ {{ event.location }}</div>
            <div class="card-bottom"><span>{{ event.confirmedBookings }}/{{ event.capacity }} seats</span>
              @if (auth.hasRole('Participant')) { <button class="btn btn-primary btn-small" (click)="book(event.id)">Book seat</button> }
              @if (auth.hasRole('SuperAdmin','EventOrganiser') && event.status === 'Draft') { <button class="btn btn-outline btn-small" (click)="publish(event.id)">Publish</button> }
              @if (auth.hasRole('SuperAdmin') || (auth.hasRole('EventOrganiser') && event.organiserName === auth.currentUser()?.fullName)) {
                @if (event.status !== 'Cancelled' && event.status !== 'Completed') {
                  <button class="btn btn-outline btn-small" (click)="edit(event)">Edit</button>
                  <button class="btn btn-outline btn-small" (click)="cancelEvent(event.id)">Cancel event</button>
                }
              }
            </div>
          </div></article>
      } @empty { <div class="empty">No events to display.</div> }
    </div>
  `
})
export class EventsComponent implements OnInit {
  auth = inject(AuthService); private api = inject(EventService);
  events: EventItem[] = []; showForm = false; error = ''; notice = ''; editingId: number | null = null;
  form = { title: '', category: 'Technology', location: '', capacity: 50, starts: '', ends: '', description: '' };
  ngOnInit() { this.load(); }
  newEvent() {
    this.editingId = null; this.error = ''; this.form = { title: '', category: 'Technology', location: '', capacity: 50, starts: '', ends: '', description: '' };
    this.showForm = !this.showForm;
  }
  load() { this.api.events(this.auth.hasRole('SuperAdmin','EventOrganiser')).subscribe({ next: x => this.events = x, error: () => this.error = 'Unable to load events.' }); }
  create() {
    if (!this.form.starts || !this.form.ends || Number.isNaN(new Date(this.form.starts).getTime()) || Number.isNaN(new Date(this.form.ends).getTime())) {
      this.error = 'Choose valid start and end dates.'; return;
    }
    const payload = { title: this.form.title, category: this.form.category, location: this.form.location,
      capacity: Number(this.form.capacity), description: this.form.description,
      startsAtUtc: new Date(this.form.starts).toISOString(), endsAtUtc: new Date(this.form.ends).toISOString() };
    const save = this.editingId === null ? this.api.create(payload) : this.api.update(this.editingId, payload);
    save.subscribe({ next: () => { this.notice = this.editingId === null ? 'Draft created.' : 'Event updated.'; this.showForm = false; this.editingId = null; this.load(); },
      error: e => this.error = e.error?.title ?? e.error ?? 'Could not save event.' });
  }
  edit(event: EventItem) {
    const asLocalInput = (value: string) => { const date = new Date(value); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 16); };
    this.editingId = event.id; this.showForm = true; this.error = '';
    this.form = { title: event.title, category: event.category, location: event.location, capacity: event.capacity,
      starts: asLocalInput(event.startsAtUtc), ends: asLocalInput(event.endsAtUtc), description: event.description };
  }
  cancelEvent(id: number) { this.api.cancelEvent(id).subscribe({ next: () => { this.notice = 'Event cancelled.'; this.load(); }, error: () => this.error = 'Could not cancel event.' }); }
  publish(id: number) { this.api.publish(id).subscribe({ next: () => { this.notice = 'Event published.'; this.load(); }, error: () => this.error = 'Publish failed.' }); }
  book(id: number) { this.api.book(id).subscribe({ next: (r: any) => { this.notice = r.message; this.load(); }, error: e => this.error = e.error ?? 'Booking failed.' }); }
}
