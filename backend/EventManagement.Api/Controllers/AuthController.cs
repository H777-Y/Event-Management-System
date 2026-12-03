using System.Security.Claims;
using EventManagement.Api.DTOs;
using EventManagement.Api.Models;
using EventManagement.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace EventManagement.Api.Controllers;

[ApiController, Route("api/[controller]")]
public class AuthController(UserManager<AppUser> userManager, SignInManager<AppUser> signInManager, JwtTokenService tokens, IConfiguration configuration) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var user = new AppUser { UserName = request.Email, Email = request.Email, FullName = request.FullName };
        var result = await userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded) return BadRequest(result.Errors.Select(e => e.Description));
        var roleResult = await userManager.AddToRoleAsync(user, "Participant");
        if (!roleResult.Succeeded)
        {
            await userManager.DeleteAsync(user);
            return Problem("The account could not be assigned its default role.");
        }
        return Ok(new { message = "Registration successful. You can now sign in." });
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var user = await userManager.FindByEmailAsync(request.Email);
        if (user is null || !(await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true)).Succeeded)
            return Unauthorized(new { message = "Invalid email or password." });

        var token = await tokens.CreateTokenAsync(user);
        var roles = (await userManager.GetRolesAsync(user)).ToArray();
        return Ok(new AuthResponse(token, DateTime.UtcNow.AddMinutes(configuration.GetValue<int>("Jwt:ExpiryMinutes", 60)), user.Id, user.FullName, user.Email!, roles));
    }

    [Authorize, HttpGet("profile")]
    public async Task<IActionResult> Profile()
    {
        var user = await userManager.FindByIdAsync(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "");
        if (user is null) return NotFound();
        return Ok(new { user.FullName, user.Email, Roles = await userManager.GetRolesAsync(user) });
    }

    [Authorize, HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile(ProfileRequest request)
    {
        var user = await userManager.FindByIdAsync(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "");
        if (user is null) return NotFound();
        user.FullName = request.FullName.Trim();
        var result = await userManager.UpdateAsync(user);
        if (!result.Succeeded) return BadRequest(result.Errors.Select(error => error.Description));
        return Ok(new { user.FullName });
    }

    public record ProfileRequest([System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.MaxLength(100)] string FullName);
}
