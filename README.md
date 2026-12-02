# XYZ Events – Event Management System

Wipro COE .NET Full-Stack Individual Capstone starter implementation.

## Technology
- Angular 20 standalone frontend
- ASP.NET Core Web API targeting .NET 10
- ASP.NET Core Identity + JWT bearer authentication
- Entity Framework Core + SQL Server
- GitHub Actions CI workflow

## Roles
- `SuperAdmin`: user/role administration and system-wide reporting
- `EventOrganiser`: create, edit, publish, cancel events and inspect bookings
- `Participant`: browse published events, book/cancel seats and view booking history

## Prerequisites
- .NET 10 SDK
- Node.js 22 LTS and npm
- SQL Server Developer/Express and SSMS
- Git (to push to GitHub)

## 1. Configure backend
In `backend/EventManagement.Api/appsettings.Development.json`, update the SQL Server connection string if needed.
Set a strong JWT key through user secrets (recommended):

```powershell
cd backend/EventManagement.Api
dotnet user-secrets init
dotnet user-secrets set "Jwt:Key" "REPLACE_WITH_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS_LONG"
dotnet user-secrets set "Seed:SuperAdminEmail" "admin@xyz-events.local"
dotnet user-secrets set "Seed:SuperAdminPassword" "ChangeMe123!Secure"
```

Restore packages and apply the checked-in initial migration:

```powershell
dotnet restore
dotnet tool restore
dotnet tool run dotnet-ef database update --project EventManagement.Api.csproj
dotnet run
```

API: `https://localhost:7001` / `http://localhost:5001`
Swagger: `/swagger`

The development seed creates a Super Admin if the configured account does not exist. Change the seed password immediately and never use development credentials in production.

## 2. Configure frontend
```powershell
cd frontend/event-management-ui
npm ci
npm start
```
Open `http://localhost:4200`.

The frontend expects the API at `https://localhost:7001/api`. If your API uses another URL, edit `src/environments/environment.ts`.

## 3. First-time use
1. Sign in with the seeded Super Admin account configured above.
2. Create organiser/participant accounts through public registration, then assign roles in the Super Admin Users page.
3. Create an event as Organiser and publish it.
4. Register as Participant and book a seat.

## 4. Useful API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/events` (published events for public browsing)
- `POST /api/events` (Organiser/SuperAdmin)
- `POST /api/bookings` (Participant)
- `DELETE /api/bookings/{id}` (owner or Organiser/SuperAdmin)
- `GET /api/reports/dashboard` (role-aware)
- `GET /api/users` and `PUT /api/users/{id}/role` (SuperAdmin)

## 5. GitHub

Repository: [H777-Y/Event-Management-System](https://github.com/H777-Y/Event-Management-System). The Full Stack CI workflow runs on pushes and pull requests to `main` and `develop`, and can also be started manually. Azure deployment is a manual workflow dispatch after you configure its repository variables and secrets.

## Notes / capstone scope
The GitHub Actions workflow restores and builds the backend and installs/builds the Angular frontend. There is no automated test project yet, so the workflow does not run tests. Apply EF migrations and verify SQL Server connectivity in the target environment. `npm audit --omit=dev` reports no vulnerable production packages. A full npm audit still reports advisories in Angular build/CLI development tooling; the registry's suggested Angular patch version was unavailable, so update and re-audit that toolchain before relying on the development environment.

### Azure deployment

`.github/workflows/azure-deploy.yml` provides a manual deployment to an existing Azure App Service (API) and Azure Static Web App (Angular). Configure these repository settings first:

- Variable `AZURE_WEBAPP_NAME`: existing API App Service name.
- Variable `AZURE_API_URL`: API origin, for example `https://xyz-events-api.azurewebsites.net` (without `/api`).
- Secret `AZURE_WEBAPP_PUBLISH_PROFILE`: publish profile downloaded from the API App Service.
- Secret `AZURE_STATIC_WEB_APPS_API_TOKEN`: deployment token for the Static Web App.

For a capstone deployment, the [Static Web Apps Free plan](https://learn.microsoft.com/en-us/azure/static-web-apps/plans) can host the Angular site. Azure SQL has a [free serverless offer](https://learn.microsoft.com/en-us/azure/azure-sql/database/free-offer-faq) with 100,000 vCore-seconds and 32 GB each for data and backup per database; choose the pause-at-limit option if you need to avoid database overage charges. This does not make the entire application free: API hosting and other resources may have separate charges. The free database offer is intended for development/proof-of-concept and has no SLA. Check subscription eligibility, particularly for Azure for Students Starter.

Set App Service settings outside source control: `ConnectionStrings__DefaultConnection`, `Jwt__Key` (random secret, at least 32 characters), `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpiryMinutes`, `Cors__Origins__0` (the Static Web App origin), `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`, and optional `Seed__SuperAdminEmail` / `Seed__SuperAdminPassword`. Provision SQL Server/Azure SQL and apply the EF migration before the first API deployment. The workflow only deploys to resources you provision; it does not create Azure resources or a database.
