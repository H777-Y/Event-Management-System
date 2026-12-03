import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService } from '../core/event.service';
import { EventItem } from '../core/models';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <p class="eyebrow">EVENT MANAGEMENT</p>
    <h1>{{ eventId ? 'Edit event' : 'Create an event' }}</h1>
    <p class="muted">{{ eventId ? 'Update event details and capacity.' : 'Save a draft, then publish it when it is ready.' }}</p>

    @if (loading) { <p class="muted">Loading event…</p> }
    @if (error) { <p class="error">{{ error }}</p> }
    @if (!loading) {
      <form class="editor" (ngSubmit)="save()">
        <div class="form-grid">
          <label>Title<input name="title" [(ngModel)]="form.title" maxlength="160" required></label>
          <label>Category<input name="category" [(ngModel)]="form.category" maxlength="100" required></label>
          <label>Location<input name="location" [(ngModel)]="form.location" maxlength="180" required></label>
          <label>Capacity<input type="number" name="capacity" [(ngModel)]="form.capacity" min="1" max="100000" required></label>
          <label>Starts (your local time)<input type="datetime-local" name="starts" [(ngModel)]="form.starts" required></label>
          <label>Ends (your local time)<input type="datetime-local" name="ends" [(ngModel)]="form.ends" required></label>
        </div>
        <label>Description<textarea name="description" [(ngModel)]="form.description" maxlength="2000" required rows="4"></textarea></label>
        @if (eventId) { <p class="muted">Current confirmed bookings: {{ confirmedBookings }}</p> }
        <button class="btn btn-primary" [disabled]="saving">{{ saving ? 'Saving…' : (eventId ? 'Save changes' : 'Save draft') }}</button>
        <button type="button" class="btn btn-outline" [disabled]="saving" (click)="router.navigateByUrl('/events')">Cancel</button>
      </form>
    }
  `
})
export class EventEditorComponent implements OnInit {
  router = inject(Router);
  private route = inject(ActivatedRoute);
  private api = inject(EventService);
  eventId: number | null = null;
  confirmedBookings = 0;
  loading = false;
  saving = false;
  error = '';
  form = { title: '', category: 'Technology', location: '', capacity: 50, starts: '', ends: '', description: '' };

  ngOnInit() {
    const rawId = this.route.snapshot.paramMap.get('id');
    if (rawId === null) return;
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1) { void this.router.navigateByUrl('/events'); return; }
    this.eventId = id;
    this.loading = true;
    this.api.event(id).subscribe({
      next: event => { this.fillForm(event); this.loading = false; },
      error: () => { this.error = 'Could not load this event. Check that you own it or have SuperAdmin access.'; this.loading = false; }
    });
  }

  private fillForm(event: EventItem) {
    this.confirmedBookings = event.confirmedBookings;
    this.form = {
      title: event.title, category: event.category, location: event.location,
      capacity: event.capacity, starts: this.toLocalInput(event.startsAtUtc),
      ends: this.toLocalInput(event.endsAtUtc), description: event.description
    };
  }

  private toLocalInput(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  }

  save() {
    this.error = '';
    const start = new Date(this.form.starts);
    const end = new Date(this.form.ends);
    if (!this.form.starts || !this.form.ends || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      this.error = 'Choose valid start and end dates.'; return;
    }
    if (start <= new Date() || end <= start) {
      this.error = 'The event must start in the future and end after it starts.'; return;
    }
    const capacity = Number(this.form.capacity);
    if (!Number.isInteger(capacity) || capacity < Math.max(1, this.confirmedBookings) || capacity > 100000) {
      this.error = `Capacity must be from ${Math.max(1, this.confirmedBookings)} to 100000.`; return;
    }
    const payload: Partial<EventItem> = {
      title: this.form.title.trim(), category: this.form.category.trim(), location: this.form.location.trim(),
      description: this.form.description.trim(), capacity,
      startsAtUtc: start.toISOString(), endsAtUtc: end.toISOString()
    };
    this.saving = true;
    const request = this.eventId === null ? this.api.create(payload) : this.api.update(this.eventId, payload);
    request.subscribe({
      next: () => void this.router.navigateByUrl('/events', { state: { notice: this.eventId === null ? 'Draft created.' : 'Event updated.' } }),
      error: e => {
        this.error = typeof e.error === 'string' ? e.error : e.error?.detail ?? e.error?.title ?? e.error?.message ?? 'Could not save event.';
        this.saving = false;
      }
    });
  }
}
