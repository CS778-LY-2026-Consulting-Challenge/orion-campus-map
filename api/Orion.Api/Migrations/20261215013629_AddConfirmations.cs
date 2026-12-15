using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddConfirmations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Confirmations",
                table: "Facilities",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "ReportVersion",
                table: "Facilities",
                type: "integer",
                nullable: true);

            // Reports saved before confirmations can be confirmed too: their
            // report version is the facility's current version.
            migrationBuilder.Sql("""UPDATE "Facilities" SET "ReportVersion" = "Version" WHERE "UpdatedAt" IS NOT NULL""");

            migrationBuilder.CreateTable(
                name: "Confirmations",
                columns: table => new
                {
                    FacilityId = table.Column<Guid>(type: "uuid", nullable: false),
                    ReportVersion = table.Column<int>(type: "integer", nullable: false),
                    BrowserKey = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    IsReporter = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Confirmations", x => new { x.FacilityId, x.ReportVersion, x.BrowserKey });
                    table.ForeignKey(
                        name: "FK_Confirmations_Facilities_FacilityId",
                        column: x => x.FacilityId,
                        principalTable: "Facilities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Confirmations");

            migrationBuilder.DropColumn(
                name: "Confirmations",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "ReportVersion",
                table: "Facilities");
        }
    }
}
