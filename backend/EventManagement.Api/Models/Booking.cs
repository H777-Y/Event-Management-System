using System.ComponentModel.DataAnnotations;

namespace EventManagement.Api.Models;

public enum BookingStatus { Confirmed, Cancelled, Waitlisted }

public class Booking
{
    public int Id { get; set; }
    public int EventItemId { get; set; }
    public EventItem? EventItem { get; set; }
    [Required] public string ParticipantId { get; set; } = string.Empty;
    public AppUser? Participant { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Confirmed;
    public DateTime BookedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? CancelledAtUtc { get; set; }
}
