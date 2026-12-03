import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { EventService } from '../core/event.service';
import { BookingReportRow } from '../core/models';
import { AuthService } from '../core/auth.service';

@Component({
  standalone: true, imports: [DatePipe],
  template: `
    <p class="eyebrow">EVENT OPERATIONS</p><h1>Reports</h1>
    <p class="muted">Participant registrations and capacity by event.</p>
    @if (error) { <p class="error">{{ error }}</p> }
    <section class="panel report-panel"><h2>Event attendance</h2>
      <div class="table-scroll"><table><thead><tr><th>Event</th><th>Capacity</th><th>Confirmed</th><th>Waitlisted</th><th>Seats available</th></tr></thead>
        <tbody>@for (row of attendance; track row.eventId) { <tr><td>{{ row.title }}</td><td>{{ row.capacity }}</td><td>{{ row.confirmed }}</td><td>{{ row.waitlisted }}</td><td>{{ row.capacity - row.confirmed }}</td></tr> }
        @empty { <tr><td colspan="5">No event data available.</td></tr> }</tbody>
      </table></div>
    </section>
    <section class="panel report-panel"><h2>Participant report</h2>
      <div class="table-scroll"><table><thead><tr><th>Participant</th><th>Email</th><th>Event</th><th>Status</th><th>Booked</th><th>Actions</th></tr></thead>
        <tbody>@for (row of bookings; track row.id) { <tr><td>{{ row.participantName }}</td><td>{{ row.participantEmail }}</td><td>{{ row.eventTitle }}</td><td>{{ row.status }}</td><td>{{ row.bookedAtUtc | date:'medium' }}</td>
          <td>@if (auth.hasRole('SuperAdmin','EventOrganiser') && row.status !== 'Cancelled') { <button class="btn btn-outline btn-small" (click)="cancelRegistration(row)">Cancel registration</button> }</td></tr> }
        @empty { <tr><td colspan="6">No participant registrations available.</td></tr> }</tbody>
      </table></div>
    </section>
  `
})
export class ReportsComponent implements OnInit {
  private api = inject(EventService);
  auth = inject(AuthService);
  attendance: {eventId:number;title:string;capacity:number;confirmed:number;waitlisted:number}[] = [];
  bookings: BookingReportRow[] = []; error = '';
  ngOnInit() {
    this.api.attendanceReport().subscribe({ next: rows => this.attendance = rows, error: () => this.error = 'Could not load attendance report.' });
    this.api.bookingReport().subscribe({ next: rows => this.bookings = rows, error: () => this.error = 'Could not load participant report.' });
  }
  cancelRegistration(row: BookingReportRow) {
    if (!window.confirm(`Cancel ${row.participantName}'s registration for ${row.eventTitle}?`)) return;
    this.api.cancelBooking(row.id).subscribe({
      next: () => {
        this.api.attendanceReport().subscribe({ next: rows => this.attendance = rows });
        this.api.bookingReport().subscribe({ next: rows => this.bookings = rows });
      },
      error: () => this.error = 'Could not cancel this registration.'
    });
  }
}
