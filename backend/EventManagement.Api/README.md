# Backend API

ASP.NET Core Web API, Identity, JWT and EF Core SQL Server.

Run from this folder after setting `Jwt:Key` and seed credentials:

```powershell
dotnet restore
dotnet tool restore
dotnet tool run dotnet-ef database update --project EventManagement.Api.csproj
dotnet run
```

Swagger is available at `/swagger` in Development.
