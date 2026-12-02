using EventManagement.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventManagement.Api.Controllers;

[ApiController, Route("api/[controller]"), Authorize(Roles = "SuperAdmin")]
public class UsersController(UserManager<AppUser> users, RoleManager<IdentityRole> roles) : ControllerBase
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
        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Role) || !await roles.RoleExistsAsync(request.Role)) return BadRequest("Unknown role.");
        var current = await users.GetRolesAsync(user);
        var remove = await users.RemoveFromRolesAsync(user, current);
        if (!remove.Succeeded) return BadRequest(remove.Errors);
        var add = await users.AddToRoleAsync(user, request.Role);
        if (!add.Succeeded) return BadRequest(add.Errors);
        return NoContent();
    }

    public record RoleRequest(string Role);
}
