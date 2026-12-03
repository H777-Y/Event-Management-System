# Backend tests

The xUnit integration test project is in `backend/EventManagement.Api.Tests`. It hosts the API in process with a temporary SQLite database and test-only JWT settings. Tests exercise participant role defaults and route restrictions, organizer ownership and report scoping, seat capacity and waitlist promotion, cancellation behavior, last-SuperAdmin protections, and token invalidation after role changes.

Run the suite from the repository root with `dotnet test backend/EventManagement.sln --configuration Release`. GitHub Actions runs the same solution build and test workflow.
