import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { EventService } from '../core/event.service';

@Component({
  standalone: true, imports: [DatePipe],
  template: `
    <p class="eyebrow">YOUR ACTIVITY</p><h1>My bookings</h1><p class="muted">Keep track of the events you’ve joined.</p>
    @if (notice) { <p class="success">{{ notice }}</p> } @if (error) { <p class="error">{{ error }}</p> }
    <div class="panel">
      @for (booking of bookings; track booking.id) {
        <div class="booking-row"><div><h3>{{ booking.event?.title ?? 'Event' }}</h3>
          <p class="muted">{{ booking.event?.location }} · {{ booking.event?.startsAtUtc | date:'medium' }}</p>
          <span class="pill">{{ booking.status }}</span></div>
          @if (booking.status !== 'Cancelled') { <button class="btn btn-outline btn-small" (click)="cancel(booking.id)">Cancel booking</button> }
        </div>
      } @empty { <div class="empty">You have no bookings yet. Explore events to reserve a seat.</div> }
    </div>
  `
})
export class BookingsComponent implements OnInit {
  private api = inject(EventService); bookings: any[] = []; error = ''; notice = '';
  ngOnInit() { this.load(); }
  load() { this.api.myBookings().subscribe({ next: (x: any[]) => this.bookings = x, error: () => this.error = 'Could not load bookings.' }); }
  cancel(id: number) { this.api.cancelBooking(id).subscribe({ next: () => { this.notice = 'Booking cancelled.'; this.load(); }, error: () => this.error = 'Cancellation failed.' }); }
}
