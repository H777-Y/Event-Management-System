using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;

namespace EventManagement.Api.Tests;

public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string AdminEmail = "admin@tests.local";
    public const string AdminPassword = "TestAdmin@12345";
    private const string TestJwtKey = "integration-test-signing-key-0123456789";
    private readonly string databasePath = Path.Combine(Path.GetTempPath(), $"events-tests-{Guid.NewGuid():N}.db");
    private readonly Dictionary<string, string?> previousEnvironment = new();

    public ApiFactory()
    {
        SetEnvironment("Database__Provider", "Sqlite");
        SetEnvironment("ConnectionStrings__DefaultConnection", $"Data Source={databasePath};Pooling=False");
        SetEnvironment("Jwt__Key", TestJwtKey);
        SetEnvironment("Jwt__Issuer", "Events.Tests");
        SetEnvironment("Jwt__Audience", "Events.Tests.Client");
        SetEnvironment("Jwt__ExpiryMinutes", "60");
        SetEnvironment("Seed__SuperAdminEmail", AdminEmail);
        SetEnvironment("Seed__SuperAdminPassword", AdminPassword);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, config) =>
        {
            config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:Provider"] = "Sqlite",
                ["ConnectionStrings:DefaultConnection"] = $"Data Source={databasePath};Pooling=False",
                ["Jwt:Key"] = TestJwtKey,
                ["Jwt:Issuer"] = "Events.Tests",
                ["Jwt:Audience"] = "Events.Tests.Client",
                ["Jwt:ExpiryMinutes"] = "60",
                ["Seed:SuperAdminEmail"] = AdminEmail,
                ["Seed:SuperAdminPassword"] = AdminPassword,
                ["Cors:Origins:0"] = "http://localhost:4200"
            });
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (!disposing) return;
        foreach (var path in new[] { databasePath, databasePath + "-shm", databasePath + "-wal" })
            if (File.Exists(path)) File.Delete(path);
        foreach (var (key, value) in previousEnvironment)
            Environment.SetEnvironmentVariable(key, value);
    }

    private void SetEnvironment(string key, string value)
    {
        previousEnvironment[key] = Environment.GetEnvironmentVariable(key);
        Environment.SetEnvironmentVariable(key, value);
    }
}
