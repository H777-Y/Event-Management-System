# Pop & Plan Event — Project Report

**Project:** Event Management System  
**Prepared for:** Wipro .NET COE Capstone  
**Repository:** [H777-Y/Event-Management-System](https://github.com/H777-Y/Event-Management-System)  
**Live application:** [Pop & Plan Event](https://white-flower-03f1a2100.5.azurestaticapps.net)  
**API host:** [Azure App Service](https://popplanevent-ceepaqbdgthze6fx.centralindia-01.azurewebsites.net)  
**Report date:** 4 December 2026

## 1. Executive summary

Pop & Plan Event is a full-stack event management application that replaces manual event registration with authenticated, role-based workflows. Participants can discover and book published events; organisers manage their own events and registrations; Super Admins manage users and access system-wide reporting.

The application is built with Angular and ASP.NET Core Web API. Entity Framework Core connects the API to Azure SQL Database in the deployed environment. GitHub Actions builds and deploys the API to Azure App Service and the Angular site to Azure Static Web Apps.

## 2. Problem and goals

The capstone addresses common issues in spreadsheet- and email-based event registration:

- Duplicate registrations and inaccurate seat counts
- Limited control over event ownership and permissions
- Difficulty tracking participant registrations
- Manual reporting and dashboard preparation

The system provides centralised event, booking, user-role, and reporting workflows.

## 3. Technology and architecture

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | Angular 20, standalone components | Public event browsing, login, role-aware dashboards and forms |
| Backend | ASP.NET Core Web API on .NET 10 | REST APIs, validation, authorization and business rules |
| Authentication | ASP.NET Core Identity and JWT bearer tokens | User accounts, password policy, token validation and role claims |
| Data access | Entity Framework Core | Entity mapping and SQL migrations |
| Local database | SQLite | Development and integration-test use |
| Deployed database | Azure SQL Database | Persistent production/demo data |
| Hosting | Azure Static Web Apps and Azure App Service | Static Angular frontend and API hosting |
| CI/CD | GitHub Actions | Build, test and manual Azure deployment |

At a high level, the Angular client calls the ASP.NET Core API over HTTPS. The API authenticates users with JWT, applies role and ownership checks, then accesses event and booking data through EF Core.

## 4. Roles and workflows

### Super Admin

- View and manage user accounts and assign supported roles.
- View all events and registrations.
- Access administrative dashboards and reports.
- Manage events across organisers.
- Role changes invalidate previously issued access tokens through security-stamp validation.

### Event Organiser

- Create events and manage events they own.
- Edit event details and capacity, publish or cancel events.
- View registrations and participant information for their events.
- Access event-scoped reports.
- Cannot modify events owned by another organiser unless also a Super Admin.

### Participant

- Register and sign in as a participant.
- Browse published events and event details.
- Book a seat and view booking history/status.
- Cancel their own booking.
- Cannot access organiser or administrator-only operations.

## 5. Main functionality and safeguards

- **Event lifecycle:** create, edit, publish, cancel and delete when no registration history exists.
- **Booking lifecycle:** create, view, cancel, and promote the next waitlisted booking when a confirmed seat is released.
- **Duplicate prevention:** an active booking for the same participant/event is rejected.
- **Capacity control:** confirmed seats are counted against event capacity; additional requests are waitlisted.
- **Concurrent updates:** serializable database transactions protect booking and capacity operations.
- **Validation:** event dates must be valid and future-dated; capacity cannot be reduced below confirmed bookings.
- **Access control:** API endpoints enforce authentication, role restrictions and ownership checks server-side.
- **Token security:** JWT issuer, audience, lifetime and signing key are validated; the signing key is supplied through deployment configuration rather than committed to source.
- **CORS:** the API is configured to accept the deployed frontend origin.

## 6. API overview

Representative API routes include:

| Route | Purpose |
| --- | --- |
| `POST /api/auth/register` | Register a participant account |
| `POST /api/auth/login` | Authenticate and issue a JWT |
| `GET /api/events` | Browse published events; privileged users may request permitted drafts |
| `POST /api/events` | Create an event as an organiser or Super Admin |
| `PUT /api/events/{id}` | Update an event the caller is permitted to manage |
| `PUT /api/events/{id}/publish` | Publish an event |
| `POST /api/bookings` | Book or waitlist a participant for an event |
| `GET /api/bookings/mine` | View the signed-in participant’s bookings |
| `DELETE /api/bookings/{id}` | Cancel an owned booking or a booking managed by an authorised event role |
| `GET /api/reports/dashboard` | View role-scoped dashboard/report data |
| `GET /api/users` | Super Admin user administration |
| `PUT /api/users/{id}/role` | Assign a role as Super Admin |
| `GET /health` | Lightweight API health response |

Swagger is enabled in Development. The production API root `/` is not a user-facing page and can return 404; use the frontend URL or the `/health` endpoint instead.

## 7. Database and data relationships

The core data model includes user accounts and roles, events, and bookings. Events are associated with their organiser; bookings link a participant to an event and track booking state and timestamps. This supports ownership checks, registration history, capacity calculations, cancellation, and waitlist promotion.

Development uses SQLite. The Azure deployment uses SQL Server migrations against the configured Azure SQL database. The deployment workflow applies migrations before publishing the API.

## 8. Build, tests and deployment

The repository contains two GitHub Actions workflows:

- **Full Stack CI:** validates the .NET solution and Angular frontend on the configured GitHub events.
- **Deploy to Azure:** manually triggered through `workflow_dispatch`; builds and publishes the API, applies database migrations, builds Angular, and deploys both hosting targets.

### Deployment result

The Azure deployment workflow completed successfully on **4 December 2026** after the API database migration, API publish/deploy, Angular build, and Static Web App upload all succeeded. The successful deployment used commit `68393d4` (the restore-before-migration fix).

The deployment initially exposed two environment issues that were resolved before success: the SQL login secret needed correction and the serverless database needed to be online. No secret values are included in this report.

- **Frontend:** [https://white-flower-03f1a2100.5.azurestaticapps.net](https://white-flower-03f1a2100.5.azurestaticapps.net)
- **API health route:** [https://popplanevent-ceepaqbdgthze6fx.centralindia-01.azurewebsites.net/health](https://popplanevent-ceepaqbdgthze6fx.centralindia-01.azurewebsites.net/health)

## 9. Local run guide

Prerequisites: .NET 10 SDK, Node.js 22 and npm.

1. Configure backend JWT and optional Super Admin seed values with .NET user-secrets; do not commit credentials.
2. From `backend/EventManagement.Api`, run `dotnet restore` and `dotnet run`.
3. From `frontend/event-management-ui`, run `npm ci` and `npm start`.
4. Open `http://localhost:4200`. The API is available at the configured local URL (default `http://127.0.0.1:5080`).
5. Create the initial Super Admin through the documented local seed configuration, then create/assign organiser and participant accounts for role testing.

For the exact secret configuration and commands, see the repository [README](../README.md).

## 10. Demo checklist

1. Open the live frontend and show the public event listing.
2. Sign in as a participant, book an event, show booking status/history, then cancel.
3. Sign in as an organiser, create and publish an event, edit its details, and inspect its registrations/report.
4. Sign in as Super Admin, show user-role management and system-level dashboard/report access.
5. Show the GitHub Actions deployment run with successful API and frontend jobs.
6. Show the Azure Static Web App and App Service resources and the API health route.

Use the Super Admin account configured in the Azure App Service seed settings. Never include the password or JWT signing key in a presentation, report, repository, screenshot, or chat.

## 11. Known operational notes

- Azure SQL is configured on a serverless/free offer. It may pause or need time to resume; first requests can be slower. Free-tier availability and limits depend on the Azure offer and subscription.
- The root of the API host is not the frontend. Share the Static Web App link as the user-facing application URL.
- Keep database credentials, publish profiles, Static Web Apps deployment tokens, and JWT keys in GitHub/Azure secrets or secure application settings.
- Angular dependency audit advisories appeared during the successful CI deployment build. Review and remediate applicable advisories as a separate maintenance task.

## 12. Conclusion

Pop & Plan Event demonstrates a full-stack .NET event-management solution with three role-based workflows, secure API authorization, event capacity and booking controls, reporting, source control, CI/CD, and Azure hosting. The successful GitHub Actions deployment confirms that the current repository revision builds and deploys to the configured Azure resources.
