using Microsoft.EntityFrameworkCore;
using Orion.Api.Facilities;

namespace Orion.Api;

/// <summary>Orion's own data in PostgreSQL. Map data is never stored here (ADR 0001).</summary>
public class OrionDb(DbContextOptions<OrionDb> options) : DbContext(options)
{
    public DbSet<Facility> Facilities => Set<Facility>();
    public DbSet<FacilityEvent> FacilityEvents => Set<FacilityEvent>();
    public DbSet<LastingChange> LastingChanges => Set<LastingChange>();
    public DbSet<Confirmation> Confirmations => Set<Confirmation>();
    public DbSet<ReportCount> ReportCounts => Set<ReportCount>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Facility>(facility =>
        {
            facility.HasIndex(f => f.BuildingId);
            facility.Property(f => f.Name).HasMaxLength(60);
            facility.Property(f => f.Details).HasMaxLength(200);
        });

        model.Entity<FacilityEvent>(e =>
        {
            e.ComplexProperty(x => x.Before);
            e.ComplexProperty(x => x.After);
            e.HasIndex(x => x.FacilityId);
            // An event is undone at most once.
            e.HasIndex(x => x.UndoesEventId).IsUnique();
            // A save is recorded at most once, however often it is retried.
            e.HasIndex(x => x.RequestId).IsUnique();
            e.Property(x => x.RequestFingerprint).HasMaxLength(64);
        });

        model.Entity<LastingChange>(change =>
        {
            change.HasOne(c => c.Facility).WithMany(f => f.Changes);
            change.HasIndex(c => c.RequestId).IsUnique();
            change.Property(c => c.RequestFingerprint).HasMaxLength(64);
            change.Property(c => c.Name).HasMaxLength(60);
            change.Property(c => c.Details).HasMaxLength(200);
            change.Ignore(c => c.IsEmpty);
        });

        model.Entity<Confirmation>(confirmation =>
        {
            // One row per phone and report, so a phone counts once.
            confirmation.HasKey(c => new { c.FacilityId, c.ReportVersion, c.BrowserKey });
            confirmation.Property(c => c.BrowserKey).HasMaxLength(64);
            confirmation.HasOne<Facility>().WithMany().HasForeignKey(c => c.FacilityId).OnDelete(DeleteBehavior.Cascade);
        });

        model.Entity<ReportCount>(count =>
        {
            count.HasKey(c => new { c.FacilityId, c.ReportVersion });
            count.HasOne<Facility>().WithMany().HasForeignKey(c => c.FacilityId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
