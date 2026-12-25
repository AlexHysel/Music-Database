using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MusicDatabase.Api;
using MusicDatabase.Common;
using MusicDatabase.Contracts;
using MusicDatabase.Core.Services;

[ApiController]
[Route("/[controller]")]
public class UserController(UserService users) : ControllerBase
{
    private readonly UserService _users = users;

    [HttpGet]
    public async Task<IActionResult> Get(
        CancellationToken ctg,
        [FromQuery] Guid id)
    {
        var result = await _users.GetUserDetailAsync(id, ctg);
        return result.ToActionResult(this);
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search(
        CancellationToken ctg,
        [FromQuery] string name = "",
        [FromQuery, Range(0, int.MaxValue)] int toSkip = 0,
        [FromQuery, Range(1, 50)] int toTake = 5)
    {
        PagedResult<UserDTO> found = await _users.GetMatchingUsersAsync(name, toSkip, toTake, ctg);
        return Ok(found);
    }

    [HttpDelete]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(
        CancellationToken ctg,
        [FromQuery] Guid id)
    {
        var result = await _users.RemoveUserAsync(id, ctg);
        return result.ToActionResult(this);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        CancellationToken ctg,
        [FromBody] LogInRequest request)
    {
        var result = await users.LogInAsync(request.Username, request.Password, ctg);
        return result.ToActionResult(this);
    }

    [HttpPost("signup")]
    public async Task<IActionResult> Signup(
        CancellationToken ctg,
        [FromBody] SignUpRequest request)
    {
        if (request.Username.Trim().Length is < 3 or > 20)
            return BadRequest("Username must be between 3 and 20 chars long.");
        if (request.Username.Trim().ContainsAny([' ', '\n', '\t']))
            return BadRequest("Username must contain no whitespaces.");
        if (request.Password.Trim().Length is < 8 or > 30)
            return BadRequest("Password must be between 8 and 30 chars long.");
        if (request.Password.Trim().ContainsAny([' ', '\n', '\t']))
            return BadRequest("Password must contain no whitespaces.");
        
        var result = await users.CreateUserAsync(request, ctg);
        return result.ToActionResult(this);
    }
}