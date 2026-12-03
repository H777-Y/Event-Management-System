import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { EventItem, DashboardReport, BookingReportRow, UserSummary } from './models';

@Injectable({ providedIn: 'root' })
export class EventService {
  constructor(private http: HttpClient) {}
  events(includeDrafts = false, search = '') {
    const query = new URLSearchParams({ includeDrafts: String(includeDrafts) });
    if (search.trim()) query.set('search', search.trim());
    return this.http.get<EventItem[]>(`${environment.apiUrl}/events?${query.toString()}`);
  }
  event(id: number) { return this.http.get<EventItem>(`${environment.apiUrl}/events/${id}`); }
  create(data: Partial<EventItem>) { return this.http.post<EventItem>(`${environment.apiUrl}/events`, data); }
  update(id: number, data: Partial<EventItem>) { return this.http.put(`${environment.apiUrl}/events/${id}`, data); }
  publish(id: number) { return this.http.put(`${environment.apiUrl}/events/${id}/publish`, {}); }
  cancelEvent(id: number) { return this.http.put(`${environment.apiUrl}/events/${id}/cancel`, {}); }
  deleteEvent(id: number) { return this.http.delete(`${environment.apiUrl}/events/${id}`); }
  book(eventId: number) { return this.http.post(`${environment.apiUrl}/bookings`, { eventId }); }
  myBookings() { return this.http.get<unknown[]>(`${environment.apiUrl}/bookings/mine`); }
  cancelBooking(id: number) { return this.http.delete(`${environment.apiUrl}/bookings/${id}`); }
  dashboard() { return this.http.get<DashboardReport>(`${environment.apiUrl}/reports/dashboard`); }
  myDashboard() { return this.http.get<Pick<DashboardReport, 'totalBookings' | 'confirmedBookings' | 'waitlistedBookings' | 'cancelledBookings'>>(`${environment.apiUrl}/reports/mine`); }
  attendanceReport() { return this.http.get<{eventId:number;title:string;capacity:number;confirmed:number;waitlisted:number}[]>(`${environment.apiUrl}/reports/attendance`); }
  bookingReport() { return this.http.get<BookingReportRow[]>(`${environment.apiUrl}/reports/bookings`); }
  users() { return this.http.get<UserSummary[]>(`${environment.apiUrl}/users`); }
  roles() { return this.http.get<string[]>(`${environment.apiUrl}/users/roles`); }
  setUserRole(id: string, role: string) { return this.http.put<void>(`${environment.apiUrl}/users/${id}/role`, { role }); }
  deleteUser(id: string) { return this.http.delete<void>(`${environment.apiUrl}/users/${id}`); }
}
