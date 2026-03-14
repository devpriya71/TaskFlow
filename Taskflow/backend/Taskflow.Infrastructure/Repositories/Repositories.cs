using Microsoft.EntityFrameworkCore;
using Taskflow.Core.Entities;
using Taskflow.Core.Interfaces;
using Taskflow.Infrastructure.Data;

namespace Taskflow.Infrastructure.Repositories;

public class Repository<T>(AppDbContext db) : IRepository<T> where T : class
{
    protected readonly AppDbContext _db = db;
    protected readonly DbSet<T> _set = db.Set<T>();

    public async Task<T?> GetByIdAsync(Guid id) => await _set.FindAsync(id);
    public async Task<IEnumerable<T>> GetAllAsync() => await _set.ToListAsync();
    public async Task<T> AddAsync(T entity) { _set.Add(entity); await _db.SaveChangesAsync(); return entity; }
    public async Task UpdateAsync(T entity) { _set.Update(entity); await _db.SaveChangesAsync(); }
    public async Task DeleteAsync(Guid id) { var e = await _set.FindAsync(id); if (e != null) { _set.Remove(e); await _db.SaveChangesAsync(); } }
}

public class UserRepository(AppDbContext db) : Repository<User>(db), IUserRepository
{
    public async Task<User?> GetByEmailAsync(string email)
        => await _set.FirstOrDefaultAsync(u => u.Email == email.ToLower());
}

public class SessionRepository(AppDbContext db) : Repository<Session>(db), ISessionRepository
{
    public async Task<Session?> GetByCodeAsync(string code)
        => await _set.Include(s => s.Scenario).ThenInclude(sc => sc.Roles)
                     .Include(s => s.Participants).ThenInclude(p => p.User)
                     .Include(s => s.Participants).ThenInclude(p => p.AssignedRole)
                     .FirstOrDefaultAsync(s => s.Code == code);

    public async Task<Session?> GetWithDetailsAsync(Guid id)
        => await _set.Include(s => s.Scenario).ThenInclude(sc => sc.Roles)
                     .Include(s => s.Participants).ThenInclude(p => p.User)
                     .Include(s => s.Participants).ThenInclude(p => p.AssignedRole)
                     .Include(s => s.Facilitator)
                     .FirstOrDefaultAsync(s => s.Id == id);

    public async Task<IEnumerable<Session>> GetActiveSessionsAsync()
        => await _set.Include(s => s.Scenario)
                     .Include(s => s.Facilitator)
                     .Include(s => s.Participants)
                     .Where(s => s.Status != Core.Enums.SessionStatus.Completed)
                     .OrderByDescending(s => s.CreatedAt)
                     .ToListAsync();
}

public class OfferRepository(AppDbContext db) : Repository<Offer>(db), IOfferRepository
{
    public async Task<IEnumerable<Offer>> GetBySessionAsync(Guid sessionId)
        => await _set.Include(o => o.FromUser)
                     .Where(o => o.SessionId == sessionId)
                     .OrderBy(o => o.CreatedAt)
                     .ToListAsync();
}

public class ChatRepository(AppDbContext db) : Repository<ChatMessage>(db), IChatRepository
{
    public async Task<IEnumerable<ChatMessage>> GetBySessionAsync(Guid sessionId)
        => await _set.Include(c => c.User)
                     .Where(c => c.SessionId == sessionId)
                     .OrderBy(c => c.CreatedAt)
                     .ToListAsync();
}

public class ScenarioRepository(AppDbContext db) : Repository<Scenario>(db), IScenarioRepository
{
    public async Task<Scenario?> GetWithRolesAsync(Guid id)
        => await _set.Include(s => s.Roles).Include(s => s.CreatedBy)
                     .FirstOrDefaultAsync(s => s.Id == id);

    public async Task<IEnumerable<Scenario>> GetAllWithRolesAsync()
        => await _set.Include(s => s.Roles).Include(s => s.CreatedBy).ToListAsync();
}
