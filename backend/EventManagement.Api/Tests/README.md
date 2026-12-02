# Tests

Add an xUnit test project here (for example `dotnet new xunit -n EventManagement.Api.Tests`) and cover:
- registration always assigns Participant
- unauthenticated access to protected endpoints is rejected
- role restrictions
- event date/capacity validation
- duplicate booking rejection
- full capacity waitlist and promotion after cancellation

The included CI restores and builds the API and frontend. It does not run automated tests until a test project is added.
