using System.ComponentModel.DataAnnotations;

namespace EventManagement.Api.Models;

public enum EventStatus { Draft, Published, Cancelled, Completed }

public class EventItem
{
    public int Id { get; set; }
    [Required, MaxLength(160)] public string Title { get; set; } = string.Empty;
    [Required, MaxLength(2000)] public string Description { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string Category { get; set; } = "General";
    [Required, MaxLength(180)] public string Location { get; set; } = string.Empty;
    public DateTime StartsAtUtc { get; set; }
    public DateTime EndsAtUtc { get; set; }
    [Range(1, 100000)] public int Capacity { get; set; }
    public EventStatus Status { get; set; } = EventStatus.Draft;
    [Required] public string OrganiserId { get; set; } = string.Empty;
    public AppUser? Organiser { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
}
