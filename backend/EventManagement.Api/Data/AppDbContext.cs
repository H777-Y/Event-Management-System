using EventManagement.Api.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace EventManagement.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<AppUser>(options)
{
    public DbSet<EventItem> Events => Set<EventItem>();
    public DbSet<Booking> Bookings => Set<Booking>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<EventItem>().HasOne(e => e.Organiser).WithMany()
            .HasForeignKey(e => e.OrganiserId).OnDelete(DeleteBehavior.Restrict);
        builder.Entity<Booking>().HasOne(b => b.EventItem).WithMany(e => e.Bookings)
            .HasForeignKey(b => b.EventItemId).OnDelete(DeleteBehavior.Cascade);
        builder.Entity<Booking>().HasOne(b => b.Participant).WithMany()
            .HasForeignKey(b => b.ParticipantId).OnDelete(DeleteBehavior.Restrict);
        builder.Entity<Booking>().HasIndex(b => new { b.EventItemId, b.ParticipantId }).IsUnique();
    }
}
