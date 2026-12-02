using System.Security.Claims;
using System.Data;
using EventManagement.Api.Data;
using EventManagement.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventManagement.Api.Controllers;

[ApiController, Route("api/[controller]"), Authorize]
public class BookingsController(AppDbContext db) : ControllerBase
{
    [HttpGet("mine"), Authorize(Roles = "Participant")]
    public async Task<IActionResult> Mine()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var rows = await db.Bookings.Include(b => b.EventItem)
            .Where(b => b.ParticipantId == userId)
            .OrderByDescending(b => b.BookedAtUtc)
            .Select(b => new { b.Id, b.Status, b.BookedAtUtc, b.CancelledAtUtc,
                Event = b.EventItem == null ? null : new { b.EventItem.Id, b.EventItem.Title, b.EventItem.StartsAtUtc, b.EventItem.Location } })
            .ToListAsync();
        return Ok(rows);
    }

    [HttpPost, Authorize(Roles = "Participant")]
    public async Task<IActionResult> Book([FromBody] BookingRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var item = await db.Events.Include(e => e.Bookings).FirstOrDefaultAsync(e => e.Id == request.EventId);
        if (item is null || item.Status != EventStatus.Published) return NotFound("Published event not found.");
        if (item.StartsAtUtc <= DateTime.UtcNow) return BadRequest("This event has already started.");
        var existing = await db.Bookings.FirstOrDefaultAsync(b => b.EventItemId == request.EventId && b.ParticipantId == userId);
        if (existing is not null && existing.Status != BookingStatus.Cancelled)
            return Conflict("You already have an active booking for this event.");

        var confirmedCount = item.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
        var status = confirmedCount < item.Capacity ? BookingStatus.Confirmed : BookingStatus.Waitlisted;
        if (existing is null)
            db.Bookings.Add(new Booking { EventItemId = item.Id, ParticipantId = userId, Status = status });
        else
        {
            existing.Status = status;
            existing.BookedAtUtc = DateTime.UtcNow;
            existing.CancelledAtUtc = null;
        }
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return Ok(new { message = status == BookingStatus.Confirmed ? "Booking confirmed." : "Event full; you are waitlisted.", status });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Cancel(int id)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var booking = await db.Bookings.Include(b => b.EventItem).FirstOrDefaultAsync(b => b.Id == id);
        if (booking is null) return NotFound();
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var canManage = User.IsInRole("SuperAdmin") ||
            (User.IsInRole("EventOrganiser") && booking.EventItem?.OrganiserId == userId);
        if (!canManage && booking.ParticipantId != userId) return Forbid();
        if (booking.Status == BookingStatus.Cancelled) return BadRequest("Booking is already cancelled.");
        var freedConfirmedSeat = booking.Status == BookingStatus.Confirmed;
        booking.Status = BookingStatus.Cancelled;
        booking.CancelledAtUtc = DateTime.UtcNow;

        var next = await db.Bookings.Where(b => b.EventItemId == booking.EventItemId && b.Status == BookingStatus.Waitlisted)
            .OrderBy(b => b.BookedAtUtc).FirstOrDefaultAsync();
        if (freedConfirmedSeat && next is not null && booking.EventItem is not null && booking.EventItem.Status == EventStatus.Published)
            next.Status = BookingStatus.Confirmed;
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }

    public record BookingRequest(int EventId);
}
