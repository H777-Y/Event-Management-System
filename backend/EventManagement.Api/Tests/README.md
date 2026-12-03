# Backend tests

There is not yet a .NET test project. The current manual smoke checks cover registration, role assignment, owner scoping, booking capacity, duplicate rejection, waitlist promotion, cancellation, deletion guards, and immediate JWT invalidation after a role change.

Add an xUnit test project here before production use. Automate at least those authorization and booking scenarios against an isolated SQLite database, and include the project in the GitHub Actions workflow.
