using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <inheritdoc />
    public partial class RecordFacilityPositions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "After_FloorId",
                table: "FacilityEvents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "After_Lat",
                table: "FacilityEvents",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "After_Lng",
                table: "FacilityEvents",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "After_RoomId",
                table: "FacilityEvents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Before_FloorId",
                table: "FacilityEvents",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "Before_Lat",
                table: "FacilityEvents",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "Before_Lng",
                table: "FacilityEvents",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Before_RoomId",
                table: "FacilityEvents",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "After_FloorId",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "After_Lat",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "After_Lng",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "After_RoomId",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_FloorId",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_Lat",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_Lng",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_RoomId",
                table: "FacilityEvents");
        }
    }
}
