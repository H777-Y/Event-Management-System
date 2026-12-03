using System.Security.Claims;
using EventManagement.Api.Data;
using EventManagement.Api.DTOs;
using EventManagement.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventManagement.Api.Controllers;

[ApiController, Route("api/[controller]")]
public class EventsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<EventResponse>>> GetAll(
        [FromQuery] bool includeDrafts = false, [FromQuery] string? search = null)
    {
        var query = db.Events.Include(e => e.Organiser).Include(e => e.Bookings).AsQueryable();
        var canSeeDrafts = includeDrafts && (User.IsInRole("SuperAdmin") || User.IsInRole("EventOrganiser"));
        if (!canSeeDrafts)
            query = query.Where(e => e.Status == EventStatus.Published);
        else if (!User.IsInRole("SuperAdmin"))
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            query = query.Where(e => e.Status == EventStatus.Published || e.OrganiserId == userId);
        }
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(e => e.Title.ToLower().Contains(term) ||
                                     e.Description.ToLower().Contains(term) ||
                                     e.Location.ToLower().Contains(term) ||
                                     e.Category.ToLower().Contains(term));
        }
        // Materialise entities first so the response mapping (including the loaded organiser
        // and booking count) is performed in memory rather than translated by EF Core.
        var events = await query.OrderBy(e => e.StartsAtUtc).ToListAsync();
        return Ok(events.Select(ToResponse));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EventResponse>> GetById(int id)
    {
        var item = await db.Events.Include(e => e.Organiser).Include(e => e.Bookings).FirstOrDefaultAsync(e => e.Id == id);
        if (item is null || (item.Status != EventStatus.Published && !CanManage(item)))
            return NotFound();
        return Ok(ToResponse(item));
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser"), HttpPost]
    public async Task<ActionResult<EventResponse>> Create(EventRequest request)
    {
        if (request.StartsAtUtc >= request.EndsAtUtc || request.StartsAtUtc <= DateTime.UtcNow)
            return BadRequest("Event start must be in the future and end must be after start.");
        var item = new EventItem
        {
            Title = request.Title, Description = request.Description, Category = request.Category,
            Location = request.Location, StartsAtUtc = request.StartsAtUtc, EndsAtUtc = request.EndsAtUtc,
            Capacity = request.Capacity, OrganiserId = User.FindFirstValue(ClaimTypes.NameIdentifier)!
        };
        db.Events.Add(item);
        await db.SaveChangesAsync();
        await db.Entry(item).Reference(e => e.Organiser).LoadAsync();
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, ToResponse(item));
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser"), HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, EventRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var item = await db.Events.Include(e => e.Bookings).FirstOrDefaultAsync(e => e.Id == id);
        if (item is null) return NotFound();
        if (!CanManage(item)) return Forbid();
        var confirmed = item.Bookings.Count(b => b.Status == BookingStatus.Confirmed);
        if (request.Capacity < confirmed) return BadRequest("Capacity cannot be lower than confirmed bookings.");
        if (request.StartsAtUtc <= DateTime.UtcNow || request.StartsAtUtc >= request.EndsAtUtc)
            return BadRequest("Event start must be in the future and end must be after start.");
        item.Title = request.Title; item.Description = request.Description; item.Category = request.Category;
        item.Location = request.Location; item.StartsAtUtc = request.StartsAtUtc; item.EndsAtUtc = request.EndsAtUtc;
        item.Capacity = request.Capacity;
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser"), HttpPut("{id:int}/publish")]
    public async Task<IActionResult> Publish(int id)
    {
        var item = await db.Events.FindAsync(id);
        if (item is null) return NotFound();
        if (!CanManage(item)) return Forbid();
        if (item.StartsAtUtc <= DateTime.UtcNow || item.EndsAtUtc <= item.StartsAtUtc)
            return BadRequest("Only events with valid future dates can be published.");
        item.Status = EventStatus.Published;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser"), HttpPut("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var item = await db.Events.Include(e => e.Bookings).FirstOrDefaultAsync(e => e.Id == id);
        if (item is null) return NotFound();
        if (!CanManage(item)) return Forbid();
        if (item.Status == EventStatus.Completed) return Conflict("A completed event cannot be cancelled.");
        item.Status = EventStatus.Cancelled;
        var cancelledAt = DateTime.UtcNow;
        foreach (var booking in item.Bookings.Where(b => b.Status != BookingStatus.Cancelled))
        {
            booking.Status = BookingStatus.Cancelled;
            booking.CancelledAtUtc = cancelledAt;
        }
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }

    [Authorize(Roles = "SuperAdmin,EventOrganiser"), HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        var item = await db.Events.Include(e => e.Bookings).FirstOrDefaultAsync(e => e.Id == id);
        if (item is null) return NotFound();
        if (!CanManage(item)) return Forbid();
        if (item.Bookings.Count != 0)
            return Conflict("This event has registration history. Cancel it to preserve the records instead of deleting it.");

        db.Events.Remove(item);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return NoContent();
    }

    private bool CanManage(EventItem item) => User.IsInRole("SuperAdmin") ||
        item.OrganiserId == User.FindFirstValue(ClaimTypes.NameIdentifier);

    private static EventResponse ToResponse(EventItem e) => new(e.Id, e.Title, e.Description, e.Category,
        e.Location, e.StartsAtUtc, e.EndsAtUtc, e.Capacity,
        e.Bookings.Count(b => b.Status == BookingStatus.Confirmed),
        Math.Max(0, e.Capacity - e.Bookings.Count(b => b.Status == BookingStatus.Confirmed)),
        e.Status, e.OrganiserId, e.Organiser?.FullName ?? "");
}
