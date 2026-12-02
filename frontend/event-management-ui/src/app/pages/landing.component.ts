import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EventService } from '../core/event.service';
import { AuthService } from '../core/auth.service';
import { EventItem } from '../core/models';

@Component({
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `
    <section class="landing-hero">
      <div class="water-motion" aria-hidden="true">
        <span class="water-wave"></span>
        <span class="water-bubble bubble-a"></span><span class="water-bubble bubble-b"></span>
        <span class="water-bubble bubble-c"></span><span class="water-bubble bubble-d"></span>
        <span class="water-bubble bubble-e"></span><span class="water-bubble bubble-f"></span>
        <span class="water-bubble bubble-g"></span><span class="water-bubble bubble-h"></span>
      </div>
      <div class="landing-copy">
        <p class="eyebrow">GOOD THINGS HAPPEN TOGETHER</p>
        <h1>Make room for moments that bring us closer.</h1>
        <p class="landing-lede">Discover thoughtfully organised experiences, book your seat in a few clicks, and keep every plan in one place.</p>
        <div class="landing-actions">
          <a routerLink="/events" class="btn btn-light">Explore events <span aria-hidden="true">→</span></a>
          @if (auth.currentUser()) { <a routerLink="/dashboard" class="landing-secondary">Go to dashboard</a> }
          @else { <a routerLink="/register" class="landing-secondary">Create your free account</a> }
        </div>
        <div class="landing-proof"><span class="proof-mark">✓</span> Simple booking <span class="proof-dot">·</span> Live seat availability <span class="proof-dot">·</span> Your plans together</div>
      </div>
      <div class="landing-art" aria-hidden="true"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-star">✦</div><div class="art-ticket"><span>YOUR NEXT EXPERIENCE</span><strong>Worth<br>showing up for.</strong><small>Discover · Connect · Celebrate</small></div><div class="art-spark spark-one">✧</div><div class="art-spark spark-two">✦</div></div>
    </section>

    <section class="landing-metrics" aria-label="Event highlights">
      <div><strong>{{ events.length }}</strong><span>upcoming {{ events.length === 1 ? 'event' : 'events' }}</span></div>
      <div><strong>{{ availableSeats }}</strong><span>seats available</span></div>
      <div><strong>One place</strong><span>for all your plans</span></div>
    </section>

    <section class="landing-section">
      <div class="section-heading"><div><p class="eyebrow">FIND YOUR NEXT FAVOURITE</p><h2>Experiences on the calendar</h2><p class="muted">A few good reasons to get out and get together.</p></div><a routerLink="/events" class="landing-view-all">Browse all events →</a></div>
      @if (error) { <p class="error">{{ error }}</p> }
      <div class="event-grid">
        @for (event of events.slice(0, 3); track event.id) {
          <article class="event-card"><div class="event-art">✦ <span>{{ event.category }}</span></div><div class="event-content">
            <span class="pill">{{ event.availableSeats }} seats left</span><h3>{{ event.title }}</h3><p class="muted">{{ event.description }}</p>
            <div class="meta">◷ {{ event.startsAtUtc | date:'medium' }}</div><div class="meta">⌖ {{ event.location }}</div>
            <div class="card-bottom"><span>{{ event.confirmedBookings }}/{{ event.capacity }} booked</span><a routerLink="/events" class="landing-view-all">View details →</a></div>
          </div></article>
        } @empty {
          @if (!error) { <div class="empty">New experiences are being planned. Check back soon or browse the event directory.</div> }
        }
      </div>
    </section>

    <section class="how-section"><div class="how-heading"><p class="eyebrow">FROM DISCOVERY TO CHECK-IN</p><h2>Your plans, made simple.</h2><p class="muted">Everything you need to make an event day feel easy.</p></div>
      <div class="how-grid"><article><span class="how-number">01</span><h3>Find your people</h3><p>Browse published events and see the date, venue, and live seat availability before you decide.</p></article><article><span class="how-number">02</span><h3>Save your seat</h3><p>Book securely with your account. Duplicate bookings are blocked, and full events keep an orderly waitlist.</p></article><article><span class="how-number">03</span><h3>Keep it all close</h3><p>Review your booking history, manage your profile, and find your next experience from one dashboard.</p></article></div>
    </section>

    <section class="landing-cta"><div><p class="eyebrow">YOUR NEXT STORY STARTS HERE</p><h2>There’s a place for you.</h2><p>Find an event that feels like your kind of thing.</p></div><a routerLink="/events" class="btn btn-primary">Find an event <span aria-hidden="true">→</span></a></section>
  `
})
export class LandingComponent implements OnInit {
  private readonly api = inject(EventService);
  readonly auth = inject(AuthService);
  events: EventItem[] = [];
  error = '';
  get availableSeats() { return this.events.reduce((total, event) => total + event.availableSeats, 0); }
  ngOnInit() {
    this.api.events().subscribe({ next: events => this.events = events, error: () => this.error = 'We could not load events right now. Please try again shortly.' });
  }
}
