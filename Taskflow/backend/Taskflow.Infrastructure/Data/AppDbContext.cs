using Microsoft.EntityFrameworkCore;
using Taskflow.Core.Entities;
using Taskflow.Core.Enums;

namespace Taskflow.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Scenario> Scenarios => Set<Scenario>();
    public DbSet<ScenarioRole> ScenarioRoles => Set<ScenarioRole>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<SessionParticipant> SessionParticipants => Set<SessionParticipant>();
    public DbSet<Offer> Offers => Set<Offer>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Session>()
            .HasOne(s => s.Facilitator)
            .WithMany()
            .HasForeignKey(s => s.FacilitatorId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<SessionParticipant>()
            .HasOne(sp => sp.User)
            .WithMany(u => u.Participations)
            .HasForeignKey(sp => sp.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // ── Seed Data ──
        var facilitatorId = Guid.Parse("11111111-1111-1111-1111-111111111111");
        var scenarioId    = Guid.Parse("22222222-2222-2222-2222-222222222222");
        var buyerRoleId   = Guid.Parse("33333333-3333-3333-3333-333333333333");
        var sellerRoleId  = Guid.Parse("44444444-4444-4444-4444-444444444444");
        var supplierRoleId= Guid.Parse("55555555-5555-5555-5555-555555555555");

        modelBuilder.Entity<User>().HasData(new User
        {
            Id = facilitatorId,
            Email = "facilitator@taskflow.dev",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
            DisplayName = "Prof. Mehta",
            Role = UserRole.Facilitator,
            CreatedAt = DateTime.UtcNow
        });

        modelBuilder.Entity<Scenario>().HasData(new Scenario
        {
            Id = scenarioId,
            Title = "Supply Chain Deal",
            Description = "Three parties negotiate a complex supply chain agreement including pricing, delivery timelines, and quality guarantees.",
            CreatedById = facilitatorId
        });

        modelBuilder.Entity<ScenarioRole>().HasData(
            new ScenarioRole
            {
                Id = buyerRoleId, ScenarioId = scenarioId,
                Name = "Buyer",
                PublicDescription = "A major retail chain seeking the best deal on electronics components.",
                SecretObjectives = "1. Keep unit price below ₹850\n2. Secure 30-day payment terms\n3. Require 99% quality guarantee",
                Constraints = "Budget cap: ₹1000/unit. Delivery must be within 14 days."
            },
            new ScenarioRole
            {
                Id = sellerRoleId, ScenarioId = scenarioId,
                Name = "Seller",
                PublicDescription = "Electronics manufacturer looking to close a large quarterly deal.",
                SecretObjectives = "1. Sell at minimum ₹920/unit\n2. Get upfront 50% payment\n3. Limit liability on quality claims",
                Constraints = "Cannot offer below ₹880/unit. Production capacity: 5000 units/month."
            },
            new ScenarioRole
            {
                Id = supplierRoleId, ScenarioId = scenarioId,
                Name = "Logistics Partner",
                PublicDescription = "Freight company providing shipping and warehousing services.",
                SecretObjectives = "1. Lock in 6-month contract\n2. Charge at least ₹45/unit shipping\n3. Avoid penalty clauses",
                Constraints = "Cannot guarantee same-day delivery. Max load: 2000 units per trip."
            }
        );
    }
}
