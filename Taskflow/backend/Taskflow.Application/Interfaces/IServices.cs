using Taskflow.Application.DTOs;

namespace Taskflow.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterDto dto);
    Task<AuthResponseDto> LoginAsync(LoginDto dto);
}

public interface ISessionService
{
    Task<IEnumerable<SessionListDto>> GetActiveSessionsAsync();
    Task<SessionDetailDto?> GetSessionDetailAsync(Guid sessionId, Guid requestingUserId);
    Task<JoinSessionResponseDto> JoinSessionAsync(string code, Guid userId);
    Task<SessionDetailDto> CreateSessionAsync(CreateSessionDto dto, Guid facilitatorId);
    Task StartSessionAsync(Guid sessionId, Guid facilitatorId);
}

public interface IOfferService
{
    Task<IEnumerable<OfferDto>> GetSessionOffersAsync(Guid sessionId);
    Task<OfferDto> CreateOfferAsync(Guid sessionId, Guid userId, CreateOfferDto dto);
    Task<OfferDto> UpdateOfferStatusAsync(Guid offerId, Guid userId, UpdateOfferStatusDto dto);
}

public interface IChatService
{
    Task<IEnumerable<ChatMessageDto>> GetSessionChatAsync(Guid sessionId);
    Task<ChatMessageDto> SendMessageAsync(Guid sessionId, Guid userId, SendChatDto dto);
}

public interface IDebriefService
{
    Task<DebriefDto> GetDebriefAsync(Guid sessionId);
}

public interface IScenarioService
{
    Task<IEnumerable<ScenarioDto>> GetAllAsync();
    Task<ScenarioDto?> GetByIdAsync(Guid id);
    Task<ScenarioDto> CreateAsync(CreateScenarioDto dto, Guid facilitatorId);
}
