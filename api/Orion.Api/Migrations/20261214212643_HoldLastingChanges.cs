using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Orion.Api.Migrations
{
    /// <inheritdoc />
    public partial class HoldLastingChanges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<long>(
                name: "LastingChangeId",
                table: "FacilityEvents",
                type: "bigint",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "LastingChanges",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    FacilityId = table.Column<Guid>(type: "uuid", nullable: false),
                    Kind = table.Column<string>(type: "text", nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false),
                    At = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RequestId = table.Column<Guid>(type: "uuid", nullable: true),
                    RequestFingerprint = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    Quantity = table.Column<int>(type: "integer", nullable: true),
                    FloorId = table.Column<string>(type: "text", nullable: true),
                    RoomId = table.Column<string>(type: "text", nullable: true),
                    Lng = table.Column<double>(type: "double precision", nullable: true),
                    Lat = table.Column<double>(type: "double precision", nullable: true),
                    Name = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: true),
                    Details = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LastingChanges", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LastingChanges_Facilities_FacilityId",
                        column: x => x.FacilityId,
                        principalTable: "Facilities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_FacilityEvents_LastingChangeId",
                table: "FacilityEvents",
                column: "LastingChangeId");

            migrationBuilder.CreateIndex(
                name: "IX_LastingChanges_FacilityId",
                table: "LastingChanges",
                column: "FacilityId");

            migrationBuilder.CreateIndex(
                name: "IX_LastingChanges_RequestId",
                table: "LastingChanges",
                column: "RequestId",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_FacilityEvents_LastingChanges_LastingChangeId",
                table: "FacilityEvents",
                column: "LastingChangeId",
                principalTable: "LastingChanges",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_FacilityEvents_LastingChanges_LastingChangeId",
                table: "FacilityEvents");

            migrationBuilder.DropTable(
                name: "LastingChanges");

            migrationBuilder.DropIndex(
                name: "IX_FacilityEvents_LastingChangeId",
                table: "FacilityEvents");

            migrationBuilder.DropColumn(
                name: "LastingChangeId",
                table: "FacilityEvents");
        }
    }
}
