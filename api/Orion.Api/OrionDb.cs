using Microsoft.EntityFrameworkCore;

namespace Orion.Api;

/// <summary>Orion's own data in PostgreSQL. Tables arrive with #145.</summary>
public class OrionDb(DbContextOptions<OrionDb> options) : DbContext(options);
