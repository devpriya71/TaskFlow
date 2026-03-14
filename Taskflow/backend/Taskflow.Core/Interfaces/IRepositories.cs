using Taskflow.Core.Entities;

namespace Taskflow.Core.Interfaces;

public interface IRepository<T> where T : class
{
    Task<T?> GetByIdAsync(Guid id);
    Task<IEnumerable<T>> GetAllAsync();
    Task<T> AddAsync(T entity);
    Task UpdateAsync(T entity);
    Task DeleteAsync(Guid id);
}

public interface IUserRepository : IRepository<User>
{
    Task<User?> GetByEmailAsync(string email);
}

public interface ISessionRepository : IRepository<Session>
{
    Task<Session?> GetByCodeAsync(string code);
    Task<Session?> GetWithDetailsAsync(Guid id);
    Task<IEnumerable<Session>> GetActiveSessionsAsync();
}

public interface IOfferRepository : IRepository<Offer>
{
    Task<IEnumerable<Offer>> GetBySessionAsync(Guid sessionId);
}

public interface IChatRepository : IRepository<ChatMessage>
{
    Task<IEnumerable<ChatMessage>> GetBySessionAsync(Guid sessionId);
}

public interface IScenarioRepository : IRepository<Scenario>
{
    Task<Scenario?> GetWithRolesAsync(Guid id);
    Task<IEnumerable<Scenario>> GetAllWithRolesAsync();
}
