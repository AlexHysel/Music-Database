using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;

using MusicDatabase.Core.Services;
using MusicDatabase.Contracts;
using MusicDatabase.Common;
using MusicDatabase.Api;
using System.Security.Claims;

[ApiController]
[Route("/[controller]")]
public class TrackController(TrackService tracks, CacheService cache) : ControllerBase
{
    private readonly TrackService _tracks = tracks;
    private readonly CacheService _cache = cache;

    [HttpGet]
    public async Task<IActionResult> Get(
        CancellationToken ctg,
        [FromQuery] Guid id)
    {
        var url = "track/" + id.ToString();
        var track = await _cache.GetCachedResult<TrackDetailDTO>(url);
        
        if (track == null)
        {
            var result = await _tracks.GetTrackDetailAsync(id, ctg);
            await _cache.SetCachedResult(url, track);
            return result.ToActionResult(this);
        }

        return Result<TrackDetailDTO>.Ok(track).ToActionResult(this);
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search(
        CancellationToken ctg,
        [FromQuery] string title = "",
        [FromQuery, Range(0, int.MaxValue)] int toSkip = 0,
        [FromQuery, Range(1, 50)] int toTake = 5)
    {
        PagedResult<TrackDTO> found = await _tracks.GetMatchingTracksAsync(title, toSkip, toTake, ctg);
        return Ok(found);
    }

    [HttpPut]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Put(
        CancellationToken ctg,
        [FromBody] UpdateTrackRequest patch)
    {
        if (patch == null)
            return BadRequest("Request body is required.");

        if (string.IsNullOrWhiteSpace(patch.Title))
            return BadRequest("Title is required.");

        var result = await _tracks.UpdateTrackAsync(patch, ctg);
        return result.ToActionResult(this);
    }

    [HttpPut("addtag")]
    [Authorize]
    public async Task<IActionResult> AddTag(
        CancellationToken ctg,
        [FromBody] AddTagOnTrackRequest request)
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdStr, out Guid userId))
            return NotFound("Invalid userId");

        if (request.TagName.IsWhiteSpace()) return BadRequest("Empty tag provided");

        var result = await _tracks.AddTagOnTrackAsync(request, userId, ctg);
        return result.ToActionResult(this);
    }

    [HttpGet("mytags")]
    [Authorize]
    public async Task<IActionResult> GetUserTags(
        CancellationToken ctg,
        [FromQuery] Guid trackId, Guid userId)
    {
        var result = await _tracks.GetUserTrackTagsAsync(trackId, userId, ctg);
        return result.ToActionResult(this);
    }

    [HttpDelete("mytags")]
    [Authorize]
    public async Task<IActionResult> RemoveUserTag(
        CancellationToken ctg,
        [FromBody] RemoveTagOnTrackRequest request)
    {
        var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdStr, out Guid userId))
            return NotFound("Invalid userId");

        var result = await _tracks.RemoveTagOnTrackAsync(request, userId, ctg);
        return result.ToActionResult(this);
    }
    
    [HttpGet("tags")]
    public async Task<IActionResult> GetUserTags(
        CancellationToken ctg,
        [FromQuery] Guid trackId,
        [FromQuery, Range(0, 20)] int numberOfTags)
    {
        var result = await _tracks.GetTrackTagsAsync(trackId, numberOfTags, ctg);
        return result.ToActionResult(this);
    }
}