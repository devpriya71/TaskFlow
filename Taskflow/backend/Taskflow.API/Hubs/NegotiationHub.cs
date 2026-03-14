using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Taskflow.Application.DTOs;
using Taskflow.Application.Interfaces;

namespace Taskflow.API.Hubs;

[Authorize]
public class NegotiationHub(IOfferService offerService, IChatService chatService, ISessionService sessionService) : Hub
{
    // Client calls this after connecting to subscribe to a session's group
    public async Task JoinSession(string sessionId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, sessionId);

        var userId = GetUserId();
        var session = await sessionService.GetSessionDetailAsync(Guid.Parse(sessionId), userId);
        if (session == null) return;

        var participant = session.Participants.FirstOrDefault(p => p.UserId == userId);
        var roleName = participant?.RoleName ?? "Observer";

        await Clients.Group(sessionId).SendAsync("UserJoined", new
        {
            userId,
            displayName = GetDisplayName(),
            roleName,
            sessionId
        });
    }

    public async Task LeaveSession(string sessionId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, sessionId);
        await Clients.Group(sessionId).SendAsync("UserLeft", new { userId = GetUserId() });
    }

    // Send a new offer — persists via OfferService, then broadcasts
    public async Task SendOffer(string sessionId, CreateOfferDto dto)
    {
        try
        {
            var userId = GetUserId();
            var offer = await offerService.CreateOfferAsync(Guid.Parse(sessionId), userId, dto);
            await Clients.Group(sessionId).SendAsync("OfferReceived", offer);
        }
        catch (Exception ex)
        {
            await Clients.Caller.SendAsync("Error", new { message = ex.Message });
        }
    }

    // Accept / Reject / Counter an offer
    public async Task RespondToOffer(string sessionId, Guid offerId, string status)
    {
        try
        {
            var parsed = Enum.Parse<Core.Enums.OfferStatus>(status, true);
            var updated = await offerService.UpdateOfferStatusAsync(offerId, GetUserId(),
                new UpdateOfferStatusDto(parsed));
            await Clients.Group(sessionId).SendAsync("OfferStatusChanged", updated);
        }
        catch (Exception ex)
        {
            await Clients.Caller.SendAsync("Error", new { message = ex.Message });
        }
    }

    // Send a chat message — persists, then broadcasts
    public async Task SendChat(string sessionId, string text)
    {
        try
        {
            var userId = GetUserId();
            var msg = await chatService.SendMessageAsync(Guid.Parse(sessionId), userId,
                new SendChatDto(text));
            await Clients.Group(sessionId).SendAsync("ChatMessage", msg);
        }
        catch (Exception ex)
        {
            await Clients.Caller.SendAsync("Error", new { message = ex.Message });
        }
    }

    // Facilitator-only: advance the round
    public async Task NextRound(string sessionId)
    {
        await Clients.Group(sessionId).SendAsync("RoundChanged", new
        {
            sessionId,
            message = "Round advanced by facilitator"
        });
    }

    // Facilitator-only: end session
    public async Task EndSession(string sessionId)
    {
        await Clients.Group(sessionId).SendAsync("SessionEnded", new { sessionId });
    }

    // Broadcast timer tick (called by a background service or facilitator client)
    public async Task TimerTick(string sessionId, int secondsRemaining)
    {
        await Clients.Group(sessionId).SendAsync("TimerTick", new { secondsRemaining });
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        await base.OnDisconnectedAsync(exception);
    }

    private Guid GetUserId() =>
        Guid.Parse(Context.User?.FindFirstValue(ClaimTypes.NameIdentifier)
                   ?? Context.User?.FindFirstValue("sub")
                   ?? Guid.Empty.ToString());

    private string GetDisplayName() =>
        Context.User?.FindFirstValue("displayName") ?? "Unknown";
}
