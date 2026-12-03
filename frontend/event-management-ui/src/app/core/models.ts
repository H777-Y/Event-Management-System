export interface AuthResponse {
  token: string;
  expiresAtUtc: string;
  userId: string;
  fullName: string;
  email: string;
  roles: string[];
}
export interface EventItem {
  id: number;
  title: string;
  description: string;
  category: string;
  location: string;
  startsAtUtc: string;
  endsAtUtc: string;
  capacity: number;
  confirmedBookings: number;
  availableSeats: number;
  status: string;
  organiserId: string;
  organiserName: string;
}
export interface DashboardReport {
  totalEvents: number;
  publishedEvents: number;
  totalParticipants: number;
  totalBookings: number;
  availableSeats: number;
  confirmedBookings: number;
  waitlistedBookings: number;
  cancelledBookings: number;
}
export interface BookingReportRow {
  id: number; status: string; bookedAtUtc: string; cancelledAtUtc: string | null;
  eventId: number; eventTitle: string; participantId: string; participantName: string; participantEmail: string;
}
export interface UserSummary { id: string; fullName: string; email: string; roles: string[]; createdAtUtc: string; }
