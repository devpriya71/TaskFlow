using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Taskflow.Application.DTOs;
using Taskflow.Application.Interfaces;
using Taskflow.Core.Entities;
using Taskflow.Core.Enums;
using Taskflow.Core.Interfaces;

namespace Taskflow.Application.Services;

// ── Auth Service ──────────────────────────────────────────
public class AuthService(IUserRepository users, IConfiguration config) : IAuthService
{
    public async Task<AuthResponseDto> RegisterAsync(RegisterDto dto)
    {
        var existing = await users.GetByEmailAsync(dto.Email);
        if (existing != null) throw new InvalidOperationException("Email already registered.");

        var user = new User
        {
            Email = dto.Email.ToLower(),
            DisplayName = dto.DisplayName,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = dto.Role
        };
        await users.AddAsync(user);
        return new AuthResponseDto(GenerateToken(user), MapUser(user));
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
    {
        var user = await users.GetByEmailAsync(dto.Email)
            ?? throw new UnauthorizedAccessException("Invalid credentials.");
        if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid credentials.");
        return new AuthResponseDto(GenerateToken(user), MapUser(user));
    }

    private string GenerateToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Secret"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
            new Claim("displayName", user.DisplayName)
        };
        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddDays(1),
            signingCredentials: creds);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static UserDto MapUser(User u) => new(u.Id, u.Email, u.DisplayName, u.Role);
}

// ── Session Service ───────────────────────────────────────
public class SessionService(ISessionRepository sessions, IScenarioRepository scenarios, IUserRepository users) : ISessionService
{
    public async Task<IEnumerable<SessionListDto>> GetActiveSessionsAsync()
    {
        var list = await sessions.GetActiveSessionsAsync();
        return list.Select(s => new SessionListDto(
            s.Id, s.Code, s.Scenario.Title, s.Facilitator.DisplayName,
            s.Status, s.CurrentRound, s.TotalRounds,
            s.Participants.Count, s.Scenario.Roles.Count));
    }

    public async Task<SessionDetailDto?> GetSessionDetailAsync(Guid sessionId, Guid requestingUserId)
    {
        var s = await sessions.GetWithDetailsAsync(sessionId);
        if (s == null) return null;
        return MapDetail(s, requestingUserId);
    }

    public async Task<JoinSessionResponseDto> JoinSessionAsync(string code, Guid userId)
    {
        var session = await sessions.GetByCodeAsync(code)
            ?? throw new KeyNotFoundException("Session not found.");
        if (session.Status == SessionStatus.Completed)
            throw new InvalidOperationException("Session already completed.");

        var alreadyIn = session.Participants.Any(p => p.UserId == userId);
        if (alreadyIn)
        {
            var existing = session.Participants.First(p => p.UserId == userId);
            return new JoinSessionResponseDto(session.Id, session.Code, MapRole(existing.AssignedRole));
        }

        var takenRoleIds = session.Participants.Select(p => p.AssignedRoleId).ToHashSet();
        var availableRole = session.Scenario.Roles.FirstOrDefault(r => !takenRoleIds.Contains(r.Id))
            ?? throw new InvalidOperationException("Session is full.");

        var participant = new SessionParticipant
        {
            SessionId = session.Id, UserId = userId, AssignedRoleId = availableRole.Id
        };
        session.Participants.Add(participant);
        await sessions.UpdateAsync(session);
        return new JoinSessionResponseDto(session.Id, session.Code, MapRole(availableRole));
    }

    public async Task<SessionDetailDto> CreateSessionAsync(CreateSessionDto dto, Guid facilitatorId)
    {
        var scenario = await scenarios.GetWithRolesAsync(dto.ScenarioId)
            ?? throw new KeyNotFoundException("Scenario not found.");
        var session = new Session
        {
            ScenarioId = dto.ScenarioId,
            FacilitatorId = facilitatorId,
            TotalRounds = dto.TotalRounds,
            RoundDurationSeconds = dto.RoundDurationSeconds,
            Status = SessionStatus.Waiting
        };
        await sessions.AddAsync(session);
        var full = await sessions.GetWithDetailsAsync(session.Id) ?? session;
        full.Scenario = scenario;
        var facilitator = await users.GetByIdAsync(facilitatorId);
        full.Facilitator = facilitator!;
        return MapDetail(full, facilitatorId);
    }

    public async Task StartSessionAsync(Guid sessionId, Guid facilitatorId)
    {
        var session = await sessions.GetByIdAsync(sessionId)
            ?? throw new KeyNotFoundException("Session not found.");
        if (session.FacilitatorId != facilitatorId)
            throw new UnauthorizedAccessException("Only the facilitator can start this session.");
        session.Status = SessionStatus.Active;
        await sessions.UpdateAsync(session);
    }

    private static SessionDetailDto MapDetail(Session s, Guid requestingUserId) =>
        new(s.Id, s.Code, s.Scenario.Title, s.Facilitator?.DisplayName ?? "Facilitator",
            s.Status, s.CurrentRound, s.TotalRounds, s.RoundDurationSeconds,
            s.Participants.Select(p => new ParticipantDto(
                p.UserId, p.User.DisplayName, p.AssignedRole.Name, p.UserId == requestingUserId)).ToList(),
            s.Scenario.Roles.Select(MapRole).ToList());

    private static ScenarioRoleDto MapRole(ScenarioRole r) =>
        new(r.Id, r.Name, r.PublicDescription, r.SecretObjectives, r.Constraints);
}

// ── Offer Service ─────────────────────────────────────────
public class OfferService(IOfferRepository offers, ISessionRepository sessions, IUserRepository users) : IOfferService
{
    public async Task<IEnumerable<OfferDto>> GetSessionOffersAsync(Guid sessionId)
    {
        var list = await offers.GetBySessionAsync(sessionId);
        return list.Select(MapOffer);
    }

    public async Task<OfferDto> CreateOfferAsync(Guid sessionId, Guid userId, CreateOfferDto dto)
    {
        var session = await sessions.GetWithDetailsAsync(sessionId)
            ?? throw new KeyNotFoundException("Session not found.");
        var participant = session.Participants.FirstOrDefault(p => p.UserId == userId)
            ?? throw new UnauthorizedAccessException("Not a participant in this session.");

        var offer = new Offer
        {
            SessionId = sessionId,
            FromUserId = userId,
            FromRoleName = participant.AssignedRole.Name,
            ToRoleName = dto.ToRoleName,
            Summary = dto.Summary,
            Details = dto.Details,
            ConcessionLevel = dto.ConcessionLevel,
            Round = session.CurrentRound
        };
        await offers.AddAsync(offer);
        var user = await users.GetByIdAsync(userId);
        offer.FromUser = user!;
        return MapOffer(offer);
    }

    public async Task<OfferDto> UpdateOfferStatusAsync(Guid offerId, Guid userId, UpdateOfferStatusDto dto)
    {
        var offer = await offers.GetByIdAsync(offerId)
            ?? throw new KeyNotFoundException("Offer not found.");
        offer.Status = dto.Status;
        await offers.UpdateAsync(offer);
        var user = await users.GetByIdAsync(offer.FromUserId);
        offer.FromUser = user!;
        return MapOffer(offer);
    }

    private static OfferDto MapOffer(Offer o) =>
        new(o.Id, o.FromRoleName, o.ToRoleName, o.Summary, o.Details,
            o.ConcessionLevel, o.Status, o.Round, o.CreatedAt,
            o.FromUser?.DisplayName ?? "Unknown");
}

// ── Chat Service ──────────────────────────────────────────
public class ChatService(IChatRepository chat, IUserRepository users) : IChatService
{
    public async Task<IEnumerable<ChatMessageDto>> GetSessionChatAsync(Guid sessionId)
    {
        var messages = await chat.GetBySessionAsync(sessionId);
        return messages.Select(m => new ChatMessageDto(m.Id, m.User.DisplayName, m.Text, m.CreatedAt));
    }

    public async Task<ChatMessageDto> SendMessageAsync(Guid sessionId, Guid userId, SendChatDto dto)
    {
        var user = await users.GetByIdAsync(userId) ?? throw new KeyNotFoundException("User not found.");
        var msg = new ChatMessage { SessionId = sessionId, UserId = userId, Text = dto.Text, User = user };
        await chat.AddAsync(msg);
        return new ChatMessageDto(msg.Id, user.DisplayName, msg.Text, msg.CreatedAt);
    }
}

// ── Debrief Service ───────────────────────────────────────
public class DebriefService(ISessionRepository sessions, IOfferRepository offers, IChatRepository chat) : IDebriefService
{
    public async Task<DebriefDto> GetDebriefAsync(Guid sessionId)
    {
        var session = await sessions.GetWithDetailsAsync(sessionId)
            ?? throw new KeyNotFoundException("Session not found.");
        var allOffers = (await offers.GetBySessionAsync(sessionId)).ToList();
        var allChats = (await chat.GetBySessionAsync(sessionId)).ToList();
        var dealReached = allOffers.Any(o => o.Status == OfferStatus.Accepted);

        var playerStats = session.Participants.Select(p => new PlayerStatDto(
            p.User.DisplayName, p.AssignedRole.Name,
            allOffers.Count(o => o.FromRoleName == p.AssignedRole.Name),
            allOffers.Count(o => o.FromRoleName == p.AssignedRole.Name && o.Status == OfferStatus.Accepted),
            allOffers.Count(o => o.FromRoleName == p.AssignedRole.Name && o.Status == OfferStatus.Rejected),
            allChats.Count(c => c.UserId == p.UserId)
        )).ToList();

        var offerCounts = allOffers
            .GroupBy(o => o.FromRoleName)
            .Select(g => new OfferCountDto(g.Key, g.Count()))
            .ToList();

        return new DebriefDto(sessionId, dealReached,
            dealReached ? "Deal Reached ✓" : "No Agreement",
            playerStats, offerCounts,
            allOffers.Select(o => new OfferDto(o.Id, o.FromRoleName, o.ToRoleName,
                o.Summary, o.Details, o.ConcessionLevel, o.Status, o.Round,
                o.CreatedAt, o.FromUser?.DisplayName ?? "")).ToList());
    }
}

// ── Scenario Service ──────────────────────────────────────
public class ScenarioService(IScenarioRepository scenarios) : IScenarioService
{
    public async Task<IEnumerable<ScenarioDto>> GetAllAsync()
    {
        var list = await scenarios.GetAllWithRolesAsync();
        return list.Select(MapScenario);
    }

    public async Task<ScenarioDto?> GetByIdAsync(Guid id)
    {
        var s = await scenarios.GetWithRolesAsync(id);
        return s == null ? null : MapScenario(s);
    }

    public async Task<ScenarioDto> CreateAsync(CreateScenarioDto dto, Guid facilitatorId)
    {
        var scenario = new Scenario
        {
            Title = dto.Title,
            Description = dto.Description,
            CreatedById = facilitatorId,
            Roles = dto.Roles.Select(r => new ScenarioRole
            {
                Name = r.Name,
                PublicDescription = r.PublicDescription,
                SecretObjectives = r.SecretObjectives,
                Constraints = r.Constraints
            }).ToList()
        };
        await scenarios.AddAsync(scenario);
        return MapScenario(scenario);
    }

    private static ScenarioDto MapScenario(Scenario s) =>
        new(s.Id, s.Title, s.Description,
            s.Roles.Select(r => new ScenarioRoleDto(r.Id, r.Name, r.PublicDescription, r.SecretObjectives, r.Constraints)).ToList());
}
