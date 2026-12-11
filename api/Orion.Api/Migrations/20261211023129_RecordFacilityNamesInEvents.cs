using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <inheritdoc />
    public partial class RecordFacilityNamesInEvents : Migration
    {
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
