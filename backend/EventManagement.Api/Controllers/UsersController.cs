using System.Data;
using System.Security.Claims;
using EventManagement.Api.Data;
using EventManagement.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventManagement.Api.Controllers;

[ApiController, Route("api/[controller]"), Authorize(Roles = "SuperAdmin")]
public class UsersController(
    AppDbContext db,
    UserManager<AppUser> users,
    RoleManager<IdentityRole> roles) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetUsers()
    {
        var rows = new List<object>();
        foreach (var user in await users.Users.OrderBy(u => u.Email).ToListAsync())
            rows.Add(new { user.Id, user.FullName, user.Email, user.CreatedAtUtc, Roles = await users.GetRolesAsync(user) });
        return Ok(rows);
    }

    [HttpGet("roles")]
    public IActionResult GetRoles() => Ok(roles.Roles.Select(r => r.Name));

    [HttpPut("{id}/role")]
    public async Task<IActionResult> SetRole(string id, [FromBody] RoleRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Role) || !await roles.RoleExistsAsync(request.Role))
            return BadRequest("Unknown role.");

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();

        var current = await users.GetRolesAsync(user);
        if (current.Contains("SuperAdmin") && request.Role != "SuperAdmin" &&
            (await users.GetUsersInRoleAsync("SuperAdmin")).Count <= 1)
            return Conflict("At least one SuperAdmin must remain in the system.");
        if (User.FindFirstValue(ClaimTypes.NameIdentifier) == id)
            return BadRequest("Use another SuperAdmin account to change your own role.");

        var remove = await users.RemoveFromRolesAsync(user, current);
        if (!remove.Succeeded)
        {
            await transaction.RollbackAsync();
            return BadRequest(remove.Errors);
        }
        var add = await users.AddToRoleAsync(user, request.Role);
        if (!add.Succeeded)
        {
            await transaction.RollbackAsync();
            return BadRequest(add.Errors);
        }

        await users.UpdateSecurityStampAsync(user);
        await transaction.CommitAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();

        var currentRoles = await users.GetRolesAsync(user);
        if (currentRoles.Contains("SuperAdmin") &&
            (await users.GetUsersInRoleAsync("SuperAdmin")).Count <= 1)
            return Conflict("The last SuperAdmin cannot be deleted. Assign another SuperAdmin first.");
        if (User.FindFirstValue(ClaimTypes.NameIdentifier) == id)
            return BadRequest("You cannot delete your own account.");

        var hasEvents = await db.Events.AnyAsync(e => e.OrganiserId == id);
        var hasBookings = await db.Bookings.AnyAsync(b => b.ParticipantId == id);
        if (hasEvents || hasBookings)
            return Conflict("This account has events or booking history. Reassign or retain those records before deleting the account.");

        var result = await users.DeleteAsync(user);
        if (!result.Succeeded)
        {
            await transaction.RollbackAsync();
            return BadRequest(result.Errors);
        }
        await transaction.CommitAsync();
        return NoContent();
    }

    public record RoleRequest(string Role);
}
