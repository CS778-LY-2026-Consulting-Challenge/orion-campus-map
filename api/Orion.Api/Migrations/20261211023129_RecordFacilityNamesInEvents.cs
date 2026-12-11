using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <inheritdoc />
    public partial class RecordFacilityNamesInEvents : Migration
    {
        /// <summary>
        /// Fills the new columns of events saved before this migration. Until
        /// then nothing changed a facility's name or details, so each event's
        /// are its facility's. The Before of an addition stays empty, as for a
        /// new addition. Without this, a retried save from before would be
        /// answered with a later name (#285).
        /// </summary>
        public const string BackfillSql = """
            UPDATE "FacilityEvents" AS e
            SET "After_Name" = f."Name", "After_Details" = f."Details"
            FROM "Facilities" AS f
            WHERE e."FacilityId" = f."Id" AND e."After_Name" IS NULL;

            UPDATE "FacilityEvents" AS e
            SET "Before_Name" = f."Name", "Before_Details" = f."Details"
            FROM "Facilities" AS f
            WHERE e."FacilityId" = f."Id" AND e."Before_Name" IS NULL AND e."Kind" <> 'added';
            """;

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "After_Details",
                table: "FacilityEvents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "After_Name",
                table: "FacilityEvents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Before_Details",
                table: "FacilityEvents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Before_Name",
                table: "FacilityEvents",
                type: "text",
                nullable: true);

            migrationBuilder.Sql(BackfillSql);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "After_Details",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "After_Name",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_Details",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_Name",
                table: "FacilityEvents");
        }
    }
}
