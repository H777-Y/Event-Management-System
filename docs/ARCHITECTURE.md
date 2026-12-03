# Architecture Notes

## Request flow
Angular SPA -> ASP.NET Core API -> ASP.NET Core Identity / EF Core -> SQL Server.

## Security
- Password hashes and user lifecycle are managed by ASP.NET Core Identity.
- API access uses signed JWT bearer tokens.
- Role restrictions are enforced on the server with `[Authorize(Roles = "...")]`.
- JWTs carry an Identity security-stamp claim; the API checks it on authenticated requests so role changes revoke previously issued tokens.
- Public registration always creates a Participant; elevated roles are assigned by SuperAdmin.
- JWT signing key and seed credentials must be configured outside source control.
- The last SuperAdmin and the signed-in administrator cannot be demoted or deleted. User accounts with events or booking history are retained to preserve relationships and audit history.

## Domain
- AppUser: Identity user with full name and creation timestamp.
- EventItem: event metadata, UTC schedule, capacity, lifecycle status and organiser.
- Booking: participant/event association and Confirmed/Waitlisted/Cancelled status.
- Unique index on EventItemId + ParticipantId prevents duplicate rows.

## Capacity
Booking creation, booking cancellation, event edits, capacity checks and waitlist promotion run in serializable SQL transactions. The database unique index on event and participant is retained as a second line of defense against duplicate registrations. Validate this under simultaneous requests against SQL Server before production use.

Cancelling an event marks its active registrations as Cancelled in the same transaction. Deletion is permitted only if the event has no registration records; otherwise cancellation preserves the history.

## Reporting
Super Admin reports cover all events. Organiser reports are scoped to their events. Dashboard summaries include registered participants with bookings, booking totals by status and available seats for published events; participants receive their own booking summary. Booking reports expose participant details only to an authorised Super Admin or the organiser of that event.
