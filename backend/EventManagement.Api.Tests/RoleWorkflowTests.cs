using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace EventManagement.Api.Tests;

public sealed class RoleWorkflowTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Registration_defaults_to_participant_and_protects_role_endpoints()
    {
        using var client = factory.CreateClient();
        var email = UniqueEmail("participant-one");
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/users")).StatusCode);

        await Register(client, "Participant", email);
        var participant = await Login(client, email, "TestUser@12345");
        using var participantClient = AuthenticatedClient(participant.Token);

        Assert.Contains("Participant", participant.Roles);
        Assert.DoesNotContain("SuperAdmin", participant.Roles);
        Assert.Equal(HttpStatusCode.Forbidden, (await participantClient.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await participantClient.GetAsync("/api/reports/dashboard")).StatusCode);
    }

    [Fact]
    public async Task Organisers_are_scoped_and_participants_get_capacity_and_waitlist_behavior()
    {
        using var client = factory.CreateClient();
        var organizerOneEmail = UniqueEmail("organizer-one");
        var organizerTwoEmail = UniqueEmail("organizer-two");
        var participantOneEmail = UniqueEmail("booking-one");
        var participantTwoEmail = UniqueEmail("booking-two");
        var admin = await Login(client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        using var adminClient = AuthenticatedClient(admin.Token);

        await Register(client, "Organizer One", organizerOneEmail);
        await Register(client, "Organizer Two", organizerTwoEmail);
        var organizerOne = await Login(client, organizerOneEmail, "TestUser@12345");
        var organizerTwo = await Login(client, organizerTwoEmail, "TestUser@12345");
        await SetRole(adminClient, organizerOne.UserId, "EventOrganiser");
        await SetRole(adminClient, organizerTwo.UserId, "EventOrganiser");
        organizerOne = await Login(client, organizerOneEmail, "TestUser@12345");
        organizerTwo = await Login(client, organizerTwoEmail, "TestUser@12345");
        using var organizerOneClient = AuthenticatedClient(organizerOne.Token);
        using var organizerTwoClient = AuthenticatedClient(organizerTwo.Token);

        var start = DateTime.UtcNow.AddDays(5);
        var eventRequest = new
        {
            title = "Capacity Test",
            description = "Integration workflow event",
            category = "Test",
            location = "Test venue",
            startsAtUtc = start,
            endsAtUtc = start.AddHours(2),
            capacity = 1
        };
        var create = await organizerOneClient.PostAsJsonAsync("/api/events", eventRequest);
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var createdEvent = await create.Content.ReadFromJsonAsync<EventDto>();
        Assert.NotNull(createdEvent);
        Assert.Equal(organizerOne.UserId, createdEvent.OrganiserId);
        Assert.Equal(HttpStatusCode.NoContent, (await organizerOneClient.PutAsync($"/api/events/{createdEvent.Id}/publish", JsonContent.Create(new { }))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await organizerTwoClient.PutAsJsonAsync($"/api/events/{createdEvent.Id}", eventRequest)).StatusCode);
        var secondOrganizerRows = await organizerTwoClient.GetFromJsonAsync<BookingReportRow[]>("/api/reports/bookings");
        Assert.NotNull(secondOrganizerRows);
        Assert.Empty(secondOrganizerRows);

        await Register(client, "Participant One", participantOneEmail);
        await Register(client, "Participant Two", participantTwoEmail);
        var participantOne = await Login(client, participantOneEmail, "TestUser@12345");
        var participantTwo = await Login(client, participantTwoEmail, "TestUser@12345");
        using var participantOneClient = AuthenticatedClient(participantOne.Token);
        using var participantTwoClient = AuthenticatedClient(participantTwo.Token);

        Assert.Equal(HttpStatusCode.OK, (await participantOneClient.GetAsync("/api/events")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await participantOneClient.PostAsJsonAsync("/api/bookings", new { eventId = createdEvent.Id })).StatusCode);
        var waitlisted = await participantTwoClient.PostAsJsonAsync("/api/bookings", new { eventId = createdEvent.Id });
        Assert.Equal(HttpStatusCode.OK, waitlisted.StatusCode);
        Assert.Contains("Waitlisted", await waitlisted.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.Conflict, (await participantOneClient.PostAsJsonAsync("/api/bookings", new { eventId = createdEvent.Id })).StatusCode);

        var rows = await organizerOneClient.GetFromJsonAsync<BookingReportRow[]>("/api/reports/bookings");
        Assert.NotNull(rows);
        Assert.Equal(2, rows.Length);
        var confirmedRow = Assert.Single(rows, row => row.ParticipantId == participantOne.UserId);
        Assert.Equal(HttpStatusCode.NoContent, (await organizerOneClient.DeleteAsync($"/api/bookings/{confirmedRow.Id}")).StatusCode);

        rows = await organizerOneClient.GetFromJsonAsync<BookingReportRow[]>("/api/reports/bookings");
        Assert.NotNull(rows);
        Assert.Equal("Confirmed", Assert.Single(rows, row => row.ParticipantId == participantTwo.UserId).Status);
        Assert.Equal(HttpStatusCode.NoContent, (await organizerOneClient.PutAsync($"/api/events/{createdEvent.Id}/cancel", JsonContent.Create(new { }))).StatusCode);
        rows = await organizerOneClient.GetFromJsonAsync<BookingReportRow[]>("/api/reports/bookings");
        Assert.NotNull(rows);
        Assert.All(rows, row => Assert.Equal("Cancelled", row.Status));
        Assert.Equal(HttpStatusCode.Conflict, (await adminClient.DeleteAsync($"/api/events/{createdEvent.Id}")).StatusCode);
    }

    [Fact]
    public async Task Role_changes_revoke_old_tokens_and_last_superadmin_is_protected()
    {
        using var client = factory.CreateClient();
        var email = UniqueEmail("promoted");
        var admin = await Login(client, ApiFactory.AdminEmail, ApiFactory.AdminPassword);
        using var adminClient = AuthenticatedClient(admin.Token);

        Assert.Equal(HttpStatusCode.Conflict, (await adminClient.PutAsJsonAsync($"/api/users/{admin.UserId}/role", new { role = "Participant" })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await adminClient.DeleteAsync($"/api/users/{admin.UserId}")).StatusCode);

        await Register(client, "Promoted User", email);
        var user = await Login(client, email, "TestUser@12345");
        await SetRole(adminClient, user.UserId, "EventOrganiser");
        user = await Login(client, email, "TestUser@12345");
        using var oldOrganizerClient = AuthenticatedClient(user.Token);
        Assert.Equal(HttpStatusCode.OK, (await oldOrganizerClient.GetAsync("/api/reports/dashboard")).StatusCode);

        await SetRole(adminClient, user.UserId, "Participant");
        Assert.Equal(HttpStatusCode.Unauthorized, (await oldOrganizerClient.GetAsync("/api/reports/dashboard")).StatusCode);
        var demoted = await Login(client, email, "TestUser@12345");
        using var demotedClient = AuthenticatedClient(demoted.Token);
        Assert.Equal(HttpStatusCode.Forbidden, (await demotedClient.GetAsync("/api/reports/dashboard")).StatusCode);
    }

    private HttpClient AuthenticatedClient(string token)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    private static string UniqueEmail(string prefix) => $"{prefix}-{Guid.NewGuid():N}@tests.local";

    private static async Task Register(HttpClient client, string name, string email)
    {
        var response = await client.PostAsJsonAsync("/api/auth/register", new { fullName = name, email, password = "TestUser@12345" });
        Assert.True(response.StatusCode == HttpStatusCode.OK,
            $"Registration failed with {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
    }

    private static async Task<AuthDto> Login(HttpClient client, string email, string password)
    {
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<AuthDto>())!;
    }

    private static async Task SetRole(HttpClient client, string userId, string role)
    {
        var response = await client.PutAsJsonAsync($"/api/users/{userId}/role", new { role });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    private sealed record AuthDto(string Token, string UserId, string[] Roles);
    private sealed record EventDto(int Id, string OrganiserId);
    private sealed record BookingReportRow(int Id, string Status, string ParticipantId);
}
