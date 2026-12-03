import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EventService } from './event.service';
import { environment } from '../../environments/environment';

describe('EventService', () => {
  let service: EventService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(EventService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests only published events for participants and encodes search terms', () => {
    service.events(false, '  music & arts  ').subscribe(rows => expect(rows).toEqual([]));

    const request = http.expectOne(`${environment.apiUrl}/events?includeDrafts=false&search=music+%26+arts`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('requests drafts when an organiser loads event management', () => {
    service.events(true).subscribe(rows => expect(rows).toEqual([]));

    const request = http.expectOne(`${environment.apiUrl}/events?includeDrafts=true`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('sends event deletion to the protected event resource', () => {
    service.deleteEvent(42).subscribe();

    const request = http.expectOne(`${environment.apiUrl}/events/42`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });
});
