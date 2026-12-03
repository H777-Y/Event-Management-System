# Pop & Plan Event – Event Management System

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
- Git (to push to GitHub)

Local development uses SQLite and does not require installing a database server. SQL Server/Azure SQL is used for deployment.

## 1. Configure backend
The Development environment creates `backend/EventManagement.Api/App_Data/xyz-events-dev.db` and the required Identity roles on first run. If both SuperAdmin seed settings are present, startup creates that account and grants it the `SuperAdmin` role. Keep all values in user secrets locally and never commit real credentials:

```powershell
cd backend/EventManagement.Api
dotnet user-secrets set "Jwt:Key" "REPLACE_WITH_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS_LONG"
dotnet user-secrets set "Seed:SuperAdminEmail" "admin@popandplan.local"
dotnet user-secrets set "Seed:SuperAdminPassword" "REPLACE_WITH_A_UNIQUE_STRONG_PASSWORD"
```

Restore packages and start the API:

```powershell
dotnet restore
dotnet run
```

The local SQLite database is initialized from the EF model with `EnsureCreated`. For a SQL Server/Azure SQL database, set `Database:Provider` to `SqlServer`, configure `ConnectionStrings:DefaultConnection`, then apply the checked-in SQL Server migration with `dotnet tool restore` and `dotnet tool run dotnet-ef database update --project EventManagement.Api.csproj`.

API: `http://127.0.0.1:5080` (or `https://localhost:7001` with the HTTPS launch profile)
Swagger: `/swagger`

The development seed creates a Super Admin if the configured account does not exist. Change the seed password immediately and never use development credentials in production.

## 2. Configure frontend
```powershell
cd frontend/event-management-ui
npm ci
npm start
```
Open `http://localhost:4200`. The public landing page is available without signing in. After sign-in, use the dashboard at `/dashboard`.

The frontend expects the local API at `http://127.0.0.1:5080/api`. If you use another API URL, update `src/environments/environment.ts`.

## 3. First-time use
1. Sign in with the seeded Super Admin account configured above.
2. Create organiser/participant accounts through public registration, then assign roles in the Super Admin Users page.
3. Create an event as Organiser and publish it.
4. Register as Participant and book a seat. Find your bookings and editable display name on the dashboard and Profile page.

The public landing page lists upcoming published events and available seats. The header theme control switches between light and night mode and remembers the choice in the browser.

## 4. Useful API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/events` (published events for public browsing)
- `POST /api/events` (Organiser/SuperAdmin)
- `POST /api/bookings` (Participant)
- `DELETE /api/bookings/{id}` (owner or Organiser/SuperAdmin)
- `GET /api/reports/dashboard` (role-aware)
- `GET /api/users` and `PUT /api/users/{id}/role` (SuperAdmin)

## 5. Run backend tests

The backend integration tests host the API in process and use a fresh temporary SQLite database with test-only JWT credentials. They cover participant defaults and role restrictions, organizer event ownership and report scoping, booking capacity and waitlist promotion, event cancellation, last-SuperAdmin protections, and invalidation of tokens after role changes. They do not use the development database or require Azure credentials.

```powershell
dotnet test backend/EventManagement.sln --configuration Release
```

The same solution build and test command runs in the backend job of GitHub Actions.

## 6. GitHub

Repository: [H777-Y/Event-Management-System](https://github.com/H777-Y/Event-Management-System). The Full Stack CI workflow runs on pushes and pull requests to `main` and `develop`, and can also be started manually. Azure deployment is a manual workflow dispatch after you configure its repository variables and secrets.

## Notes / capstone scope
The GitHub Actions workflow restores, builds, and tests the .NET solution, then installs/builds the Angular frontend and runs Angular service tests. Apply EF migrations and verify SQL Server connectivity in the target environment. Review `npm audit` advisories in development tooling before deployment.

### Azure deployment

`.github/workflows/azure-deploy.yml` provides a manual deployment to an existing Azure App Service (API) and Azure Static Web App (Angular). Create the Azure SQL database and both hosting resources first. Add these repository settings before running the workflow:

- Variable `AZURE_WEBAPP_NAME`: existing API App Service name.
- Variable `AZURE_API_URL`: API origin, for example `https://xyz-events-api.azurewebsites.net` (without `/api`).
- Secret `AZURE_SQL_CONNECTION_STRING`: Azure SQL connection string for the deployment runner. The runner must be allowed through the SQL server firewall; migrations run before the API is deployed.
- Secret `AZURE_WEBAPP_PUBLISH_PROFILE`: publish profile downloaded from the API App Service.
- Secret `AZURE_STATIC_WEB_APPS_API_TOKEN`: deployment token for the Static Web App.

For a capstone deployment, the [Static Web Apps Free plan](https://learn.microsoft.com/en-us/azure/static-web-apps/plans) can host the Angular site. Azure SQL has a [free serverless offer](https://learn.microsoft.com/en-us/azure/azure-sql/database/free-offer-faq) with 100,000 vCore-seconds and 32 GB each for data and backup per database; choose the pause-at-limit option if you need to avoid database overage charges. This does not make the entire application free: API hosting and other resources may have separate charges. The free database offer is intended for development/proof-of-concept and has no SLA. Check subscription eligibility, particularly for Azure for Students Starter.

Set these App Service configuration values under **Settings → Environment variables** before starting the API:

- `ConnectionStrings__DefaultConnection`: same Azure SQL connection string as the GitHub secret.
- `Database__Provider=SqlServer`.
- `Jwt__Key`: a private random value of at least 32 bytes. Do not commit it or reuse the sample password.
- `Jwt__Issuer=XYZEvents.Api`, `Jwt__Audience=XYZEvents.Angular`, and `Jwt__ExpiryMinutes=60`.
- `Cors__Origins__0`: the exact Static Web App origin, such as `https://<your-site>.azurestaticapps.net` (no trailing slash).
- `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`.
- `Seed__SuperAdminEmail` and `Seed__SuperAdminPassword`: optional, but set both on the first deployment to create the initial admin account. Use a strong password and remove the password setting after the account is created.

Allow both the GitHub Actions runner and the App Service outbound IPs through the Azure SQL firewall (or use private networking). The runner connects to apply migrations; the running API connects using its App Service connection string.

Then run **Actions → Deploy to Azure → Run workflow**. Wait for both the API and frontend jobs. Check `https://<your-api>.azurewebsites.net/health`, open the Static Web App URL, register a participant, and sign in using the seeded admin account to assign organiser roles. Public registration always creates a Participant; role promotion is restricted to a SuperAdmin. API host settings and the Azure resources are provisioned in Azure; the workflow migrates the existing database and deploys the application, but does not create Azure resources or the database. The first SuperAdmin should be created with the seed settings before public users can be promoted.
