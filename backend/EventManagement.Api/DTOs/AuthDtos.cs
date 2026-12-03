using System.ComponentModel.DataAnnotations;

namespace EventManagement.Api.DTOs;

public record RegisterRequest(
    [Required, MaxLength(100)] string FullName,
    [Required, EmailAddress] string Email,
    [Required, MinLength(8)] string Password);

public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);
public record AuthResponse(string Token, DateTime ExpiresAtUtc, string UserId, string FullName, string Email, string[] Roles);
