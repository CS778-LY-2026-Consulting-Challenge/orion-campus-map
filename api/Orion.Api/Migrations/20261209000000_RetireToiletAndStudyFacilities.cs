using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <summary>
    /// Toilets and study spaces are rooms in the University's map data, so
    /// students no longer add them as facilities. Rows saved with those types
    /// are kept, with their events, and marked removed so they are not listed.
    /// </summary>
    public partial class RetireToiletAndStudyFacilities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""UPDATE "Facilities" SET "Removed" = TRUE WHERE "Type" IN ('toilet', 'study')""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Nothing records which of these rows were removed before Up ran,
            // so they stay removed.
        }
    }
}
