using System.ComponentModel.DataAnnotations;
using EventManagement.Api.Models;

namespace EventManagement.Api.DTOs;

public record EventRequest(
    [Required, MaxLength(160)] string Title,
    [Required, MaxLength(2000)] string Description,
    [Required, MaxLength(100)] string Category,
    [Required, MaxLength(180)] string Location,
    DateTime StartsAtUtc,
    DateTime EndsAtUtc,
    [Range(1, 100000)] int Capacity);

public record EventResponse(int Id, string Title, string Description, string Category, string Location,
    DateTime StartsAtUtc, DateTime EndsAtUtc, int Capacity, int ConfirmedBookings, int AvailableSeats,
    EventStatus Status, string OrganiserId, string OrganiserName);
