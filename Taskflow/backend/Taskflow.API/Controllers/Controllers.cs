using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Taskflow.Application.DTOs;
using Taskflow.Application.Interfaces;

namespace Taskflow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(IAuthService auth) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        try { return Ok(await auth.RegisterAsync(dto)); }
        catch (InvalidOperationException ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        try { return Ok(await auth.LoginAsync(dto)); }
        catch (UnauthorizedAccessException ex) { return Unauthorized(new { error = ex.Message }); }
    }

    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        var email = User.FindFirstValue(ClaimTypes.Email) ?? User.FindFirstValue("email");
        var role = User.FindFirstValue(ClaimTypes.Role);
        var name = User.FindFirstValue("displayName");
        return Ok(new { id, email, role, displayName = name });
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ScenariosController(IScenarioService scenarios) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await scenarios.GetAllAsync());

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var s = await scenarios.GetByIdAsync(id);
        return s == null ? NotFound() : Ok(s);
    }

    [HttpPost]
    [Authorize(Roles = "Facilitator")]
    public async Task<IActionResult> Create(CreateScenarioDto dto)
    {
        var userId = GetUserId();
        var result = await scenarios.CreateAsync(dto, userId);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    private Guid GetUserId() =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                   ?? User.FindFirstValue("sub")!);
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SessionsController(ISessionService sessionService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetActive() =>
        Ok(await sessionService.GetActiveSessionsAsync());

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var s = await sessionService.GetSessionDetailAsync(id, GetUserId());
        return s == null ? NotFound() : Ok(s);
    }

    [HttpPost]
    [Authorize(Roles = "Facilitator")]
    public async Task<IActionResult> Create(CreateSessionDto dto)
    {
        try
        {
            var result = await sessionService.CreateSessionAsync(dto, GetUserId());
            return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
        }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
    }

    [HttpPost("{code}/join")]
    public async Task<IActionResult> Join(string code)
    {
        try { return Ok(await sessionService.JoinSessionAsync(code, GetUserId())); }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
        catch (InvalidOperationException ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPost("{id:guid}/start")]
    [Authorize(Roles = "Facilitator")]
    public async Task<IActionResult> Start(Guid id)
    {
        try { await sessionService.StartSessionAsync(id, GetUserId()); return NoContent(); }
        catch (UnauthorizedAccessException ex) { return Forbid(); }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
    }

    [HttpGet("{id:guid}/results")]
    public async Task<IActionResult> GetResults(Guid id, [FromServices] IDebriefService debrief)
    {
        try { return Ok(await debrief.GetDebriefAsync(id)); }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
    }

    private Guid GetUserId() =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                   ?? User.FindFirstValue("sub")!);
}

[ApiController]
[Route("api/sessions/{sessionId:guid}/offers")]
[Authorize]
public class OffersController(IOfferService offerService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll(Guid sessionId) =>
        Ok(await offerService.GetSessionOffersAsync(sessionId));

    [HttpPost]
    public async Task<IActionResult> Create(Guid sessionId, CreateOfferDto dto)
    {
        try
        {
            var result = await offerService.CreateOfferAsync(sessionId, GetUserId(), dto);
            return CreatedAtAction(nameof(GetAll), new { sessionId }, result);
        }
        catch (UnauthorizedAccessException ex) { return Forbid(); }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
    }

    [HttpPatch("{offerId:guid}/status")]
    public async Task<IActionResult> UpdateStatus(Guid sessionId, Guid offerId, UpdateOfferStatusDto dto)
    {
        try { return Ok(await offerService.UpdateOfferStatusAsync(offerId, GetUserId(), dto)); }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
    }

    private Guid GetUserId() =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                   ?? User.FindFirstValue("sub")!);
}

[ApiController]
[Route("api/sessions/{sessionId:guid}/chat")]
[Authorize]
public class ChatController(IChatService chatService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll(Guid sessionId) =>
        Ok(await chatService.GetSessionChatAsync(sessionId));

    [HttpPost]
    public async Task<IActionResult> Send(Guid sessionId, SendChatDto dto)
    {
        try
        {
            var result = await chatService.SendMessageAsync(sessionId, GetUserId(), dto);
            return Ok(result);
        }
        catch (KeyNotFoundException ex) { return NotFound(new { error = ex.Message }); }
    }

    private Guid GetUserId() =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                   ?? User.FindFirstValue("sub")!);
}
