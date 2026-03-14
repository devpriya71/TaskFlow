using Taskflow.Core.Enums;

namespace Taskflow.Application.DTOs;

// Auth
public record RegisterDto(string Email, string Password, string DisplayName, UserRole Role = UserRole.Player);
public record LoginDto(string Email, string Password);
public record AuthResponseDto(string Token, UserDto User);
public record UserDto(Guid Id, string Email, string DisplayName, UserRole Role);

// Scenario
public record ScenarioDto(Guid Id, string Title, string Description, List<ScenarioRoleDto> Roles);
public record ScenarioRoleDto(Guid Id, string Name, string PublicDescription, string SecretObjectives, string Constraints);
public record CreateScenarioDto(string Title, string Description, List<CreateRoleDto> Roles);
public record CreateRoleDto(string Name, string PublicDescription, string SecretObjectives, string Constraints);

// Session
public record SessionListDto(Guid Id, string Code, string ScenarioTitle, string FacilitatorName,
    SessionStatus Status, int CurrentRound, int TotalRounds, int ParticipantCount, int RequiredPlayers);
public record SessionDetailDto(Guid Id, string Code, string ScenarioTitle, string FacilitatorName,
    SessionStatus Status, int CurrentRound, int TotalRounds, int RoundDurationSeconds,
    List<ParticipantDto> Participants, List<ScenarioRoleDto> Roles);
public record ParticipantDto(Guid UserId, string DisplayName, string RoleName, bool IsYou);
public record CreateSessionDto(Guid ScenarioId, int TotalRounds = 3, int RoundDurationSeconds = 300);
public record JoinSessionResponseDto(Guid SessionId, string Code, ScenarioRoleDto AssignedRole);

// Offer
public record OfferDto(Guid Id, string FromRoleName, string ToRoleName, string Summary,
    string Details, ConcessionLevel ConcessionLevel, OfferStatus Status, int Round, DateTime CreatedAt, string FromUserName);
public record CreateOfferDto(string Summary, string Details, string ToRoleName, ConcessionLevel ConcessionLevel);
public record UpdateOfferStatusDto(OfferStatus Status);

// Chat
public record ChatMessageDto(Guid Id, string UserName, string Text, DateTime CreatedAt);
public record SendChatDto(string Text);

// Debrief
public record DebriefDto(
    Guid SessionId, bool DealReached, string Outcome,
    List<PlayerStatDto> PlayerStats,
    List<OfferCountDto> OfferCounts,
    List<OfferDto> AllOffers
);
public record PlayerStatDto(string DisplayName, string RoleName, int OffersSent, int OffersAccepted, int OffersRejected, int MessagesSent);
public record OfferCountDto(string RoleName, int Count);
