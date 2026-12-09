using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddFacilityGroupsAndVersions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "After_FaultyCount",
                table: "FacilityEvents",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "After_Quantity",
                table: "FacilityEvents",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "After_RemovedAt",
                table: "FacilityEvents",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Before_FaultyCount",
                table: "FacilityEvents",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Before_Quantity",
                table: "FacilityEvents",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "Before_RemovedAt",
                table: "FacilityEvents",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Version",
                table: "FacilityEvents",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "FaultyCount",
                table: "Facilities",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Quantity",
                table: "Facilities",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<DateTime>(
                name: "RemovedAt",
                table: "Facilities",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Version",
                table: "Facilities",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            // Each facility saved so far is one facility (quantity 1). Its
            // version and each event's version count its events, as they
            // would have had versions existed. A working one has none faulty;
            // a not-working one has no count, so none is made up. A removed
            // one was removed at its latest event.
            migrationBuilder.Sql("""
                UPDATE "FacilityEvents" AS e SET "Version" = n.version
                FROM (SELECT "Id", ROW_NUMBER() OVER (PARTITION BY "FacilityId" ORDER BY "Id") AS version FROM "FacilityEvents") AS n
                WHERE e."Id" = n."Id";

                UPDATE "Facilities" AS f SET "Version" = GREATEST(1, (SELECT COUNT(*) FROM "FacilityEvents" AS e WHERE e."FacilityId" = f."Id"));

                UPDATE "Facilities" SET "FaultyCount" = 0 WHERE "Condition" = 'working';

                UPDATE "Facilities" AS f SET "RemovedAt" = COALESCE((SELECT MAX(e."At") FROM "FacilityEvents" AS e WHERE e."FacilityId" = f."Id"), now())
                WHERE f."Removed";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "After_FaultyCount",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "After_Quantity",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "After_RemovedAt",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_FaultyCount",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_Quantity",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Before_RemovedAt",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "FaultyCount",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "Quantity",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "RemovedAt",
                table: "Facilities");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "Facilities");
        }
    }
}
