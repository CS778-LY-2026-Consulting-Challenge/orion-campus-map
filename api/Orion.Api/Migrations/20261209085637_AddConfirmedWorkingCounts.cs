using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddConfirmedWorkingCounts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "After_WorkingCount",
                table: "FacilityEvents",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Before_WorkingCount",
                table: "FacilityEvents",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "WorkingCount",
                table: "Facilities",
                type: "integer",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "After_WorkingCount",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_WorkingCount",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "WorkingCount",
                table: "Facilities");
        }
    }
}
