using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations;

[DbContext(typeof(OrionDb))]
[Migration("20261209010000_ClassifyLegacyFacilityTypes")]
public class ClassifyLegacyFacilityTypes : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Only exact former default names: descriptive Other records stay Other.
        migrationBuilder.Sql("""
            UPDATE "Facilities"
            SET "Type" = CASE lower(trim("Name"))
                WHEN 'printer' THEN 'printer'
                WHEN 'vending machine' THEN 'vending'
                END
            WHERE "Type" = 'other'
              AND lower(trim("Name")) IN ('printer', 'vending machine');
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Existing dedicated records cannot be distinguished from migrated ones.
    }
}
