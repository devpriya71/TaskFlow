using Taskflow.Core.Enums;

namespace Taskflow.Core.Entities;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Player;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<SessionParticipant> Participations { get; set; } = new List<SessionParticipant>();
}

public class Scenario
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public Guid CreatedById { get; set; }
    public User CreatedBy { get; set; } = null!;
    public ICollection<ScenarioRole> Roles { get; set; } = new List<ScenarioRole>();
    public ICollection<Session> Sessions { get; set; } = new List<Session>();
}

public class ScenarioRole
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ScenarioId { get; set; }
    public Scenario Scenario { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public string PublicDescription { get; set; } = string.Empty;
    public string SecretObjectives { get; set; } = string.Empty;
    public string Constraints { get; set; } = string.Empty;
}

public class Session
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Code { get; set; } = GenerateCode();
    public Guid ScenarioId { get; set; }
    public Scenario Scenario { get; set; } = null!;
    public Guid FacilitatorId { get; set; }
    public User Facilitator { get; set; } = null!;
    public SessionStatus Status { get; set; } = SessionStatus.Waiting;
    public int TotalRounds { get; set; } = 3;
    public int CurrentRound { get; set; } = 1;
    public int RoundDurationSeconds { get; set; } = 300;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<SessionParticipant> Participants { get; set; } = new List<SessionParticipant>();
    public ICollection<Offer> Offers { get; set; } = new List<Offer>();
    public ICollection<ChatMessage> ChatMessages { get; set; } = new List<ChatMessage>();

    private static string GenerateCode()
    {
        return Guid.NewGuid().ToString("N")[..6].ToUpper();
    }
}

public class SessionParticipant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid SessionId { get; set; }
    public Session Session { get; set; } = null!;
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public Guid AssignedRoleId { get; set; }
    public ScenarioRole AssignedRole { get; set; } = null!;
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
}

public class Offer
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid SessionId { get; set; }
    public Session Session { get; set; } = null!;
    public Guid FromUserId { get; set; }
    public User FromUser { get; set; } = null!;
    public string FromRoleName { get; set; } = string.Empty;
    public string ToRoleName { get; set; } = "All";
    public string Summary { get; set; } = string.Empty;
    public string Details { get; set; } = string.Empty;
    public ConcessionLevel ConcessionLevel { get; set; } = ConcessionLevel.Balanced;
    public OfferStatus Status { get; set; } = OfferStatus.Pending;
    public int Round { get; set; } = 1;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class ChatMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid SessionId { get; set; }
    public Session Session { get; set; } = null!;
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public string Text { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
