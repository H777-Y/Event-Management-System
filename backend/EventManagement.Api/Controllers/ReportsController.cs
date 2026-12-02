using EventManagement.Api.Data;
using EventManagement.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventManagement.Api.Controllers;

[ApiController, Route("api/[controller]"), Authorize]
public class ReportsController(AppDbContext db) : ControllerBase
{
    [HttpGet("dashboard"), Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> Dashboard()
    {
        var events = db.Events.AsQueryable();
        if (!User.IsInRole("SuperAdmin"))
        {
            var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value;
            events = events.Where(e => e.OrganiserId == userId);
        }
        var eventIds = events.Select(e => e.Id);
        var bookings = db.Bookings.Where(b => eventIds.Contains(b.EventItemId));
        return Ok(new
        {
            totalEvents = await events.CountAsync(),
            publishedEvents = await events.CountAsync(e => e.Status == EventStatus.Published),
            totalParticipants = await bookings.Select(b => b.ParticipantId).Distinct().CountAsync(),
            totalBookings = await bookings.CountAsync(),
            confirmedBookings = await bookings.CountAsync(b => b.Status == BookingStatus.Confirmed),
            waitlistedBookings = await bookings.CountAsync(b => b.Status == BookingStatus.Waitlisted),
            cancelledBookings = await bookings.CountAsync(b => b.Status == BookingStatus.Cancelled),
            availableSeats = await events.Where(e => e.Status == EventStatus.Published)
                .Select(e => e.Capacity - e.Bookings.Count(b => b.Status == BookingStatus.Confirmed))
                .SumAsync()
        });
    }

    [HttpGet("attendance"), Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> Attendance()
    {
        var query = db.Events.Include(e => e.Bookings).AsQueryable();
        if (!User.IsInRole("SuperAdmin"))
        {
            var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value;
            query = query.Where(e => e.OrganiserId == userId);
        }
        return Ok(await query.Select(e => new {
            eventId = e.Id, e.Title, e.Capacity,
            confirmed = e.Bookings.Count(b => b.Status == BookingStatus.Confirmed),
            waitlisted = e.Bookings.Count(b => b.Status == BookingStatus.Waitlisted)
        }).ToListAsync());
    }

    [HttpGet("bookings"), Authorize(Roles = "SuperAdmin,EventOrganiser")]
    public async Task<IActionResult> BookingReport()
    {
        var query = db.Bookings.Include(b => b.EventItem).Include(b => b.Participant).AsQueryable();
        if (!User.IsInRole("SuperAdmin"))
        {
            var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value;
            query = query.Where(b => b.EventItem!.OrganiserId == userId);
        }
        return Ok(await query.OrderByDescending(b => b.BookedAtUtc).Select(b => new {
            b.Id, b.Status, b.BookedAtUtc, b.CancelledAtUtc,
            EventId = b.EventItemId, EventTitle = b.EventItem!.Title,
            ParticipantId = b.ParticipantId, ParticipantName = b.Participant!.FullName,
            ParticipantEmail = b.Participant.Email
        }).ToListAsync());
    }

    [HttpGet("mine"), Authorize(Roles = "Participant")]
    public async Task<IActionResult> MyDashboard()
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value;
        var mine = db.Bookings.Where(b => b.ParticipantId == userId);
        return Ok(new {
            totalBookings = await mine.CountAsync(),
            confirmedBookings = await mine.CountAsync(b => b.Status == BookingStatus.Confirmed),
            waitlistedBookings = await mine.CountAsync(b => b.Status == BookingStatus.Waitlisted),
            cancelledBookings = await mine.CountAsync(b => b.Status == BookingStatus.Cancelled)
        });
    }
}
