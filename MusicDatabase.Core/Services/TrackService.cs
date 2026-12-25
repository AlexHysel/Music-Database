using MusicDatabase.Data;
using MusicDatabase.Contracts;
using MusicDatabase.Domain;
using MusicDatabase.Common;

namespace MusicDatabase.Core.Services;

public class TrackService
{
    private readonly IMusicManager _manager;

    public TrackService(MusicManager manager)
    {
        _manager = manager;
    }

    public async Task<Result<PagedResult<TrackDTO>>> GetArtistTracksAsync(Guid artistId, int toSkip, int toTake, CancellationToken ctg = default)
    {
        PagedResult<Track> tracks = await _manager.Tracks.GetArtistTracksAsync(artistId, toSkip, toTake, ctg);
        return Result<PagedResult<TrackDTO>>.Ok(tracks.Map(TrackDTO.FromTrack));
    }

    public async Task<PagedResult<TrackDTO>> GetMatchingTracksAsync(string title, int toSkip, int toTake, CancellationToken ctg = default)
    {
        return (await _manager.Tracks.GetMatchingTracksAsync(title, toSkip, toTake, ctg))
            .Map(TrackDTO.FromTrack);
    }
    
    public async Task<Result<TrackDetailDTO>> GetTrackDetailAsync(Guid id, CancellationToken ctg = default)
    {
        Track? track = await _manager.Tracks.GetTrackDetailAsync(id, false, ctg);
        if (track == null)
            return Result<TrackDetailDTO>.NotFound("Track.NotFound", "Track not found");

        var detail = TrackDetailDTO.FromTrack(track);
        var tags = await GetTrackTagsAsync(id, 20, ctg);
        if (tags.IsSuccess)
            detail = detail with { Tags = tags.Value.ToArray() };

        return Result<TrackDetailDTO>.Ok(detail);
    }

    public async Task<Result<List<Tag>>> GetUserTrackTagsAsync(Guid trackId, Guid userId, CancellationToken ctg = default)
    {
        if (!await _manager.Tracks.TrackExistsAsync(trackId, ctg))
            return Result<List<Tag>>.NotFound("Track.NotFound", "Track not found");

        User? user = await _manager.Users.GetUserAsync(userId, false, ctg);
        if (user == null)
            return Result<List<Tag>>.NotFound("User.NotFound", "User not found");

        var tags = await _manager.Tags.GetUserTrackTagsAsync(trackId, user, ctg);
        return Result<List<Tag>>.Ok(tags);
    }

    public async Task<Result<List<TagDetailDTO>>> GetTrackTagsAsync(Guid trackId, int numberOfTags, CancellationToken ctg = default)
    {
        if (!await _manager.Tracks.TrackExistsAsync(trackId, ctg))
            return Result<List<TagDetailDTO>>.NotFound("Track.NotFound", "Track not found");

        var tags = await _manager.Tags.GetTrackTagStatsAsync(trackId, numberOfTags, ctg);
        return Result<List<TagDetailDTO>>.Ok(tags.Select(t => new TagDetailDTO(t.Tag.Name, t.VoteCount)).ToList());
    }

    public async Task<Result> RemoveTagOnTrackAsync(RemoveTagOnTrackRequest request, Guid userId, CancellationToken ctg = default)
    {
        if (string.IsNullOrWhiteSpace(request.TagName))
            return Result.Validation("Tag.Empty", "Tag name cannot be empty.");

        if (!await _manager.Tracks.TrackExistsAsync(request.TrackId, ctg))
            return Result.NotFound("Track.NotFound", "Track not found");

        User? user = await _manager.Users.GetUserAsync(userId, true, ctg);
        if (user == null)
            return Result.NotFound("User.NotFound", "User not found");

        Tag tag = await _manager.Tags.EnsureTagCreatedAsync(request.TagName, ctg);
        if (await _manager.Tags.RemoveTrackTagVoteAsync(request.TrackId, tag, user, ctg))
        {
            await _manager.SaveChangesAsync();
            return Result.Ok();
        }

        return Result.NotFound("TrackTag.NotFound", "You have not added this tag to this track.");
    }

    public async Task<Result> UpdateTrackAsync(UpdateTrackRequest patch, CancellationToken ctg = default)
    {
        if (!Track.ValidateTitle(patch.Title))
            return Result.Validation("Track.InvalidTitle", "Invalid title provided");

        Track? track = await _manager.Tracks.GetTrackDetailAsync(patch.Id, true, ctg);
        if (track == null)
            return Result.NotFound("Track.NotFound", "Track not found");

        track.SetTitle(patch.Title);

        var normalizedOthers = (patch.Others ?? Array.Empty<string>())
            .Select(name => name.Trim())
            .Where(name => !string.IsNullOrWhiteSpace(name))
            .Distinct()
            .ToArray();

        var others = new List<Artist>();
        foreach (string name in normalizedOthers)
            others.Add(await _manager.Artists.EnsureArtistCreated(name, ctg));

        track.SetOthers(others);

        await _manager.SaveChangesAsync();
        return Result.Ok();
    }

    public async Task<Result> AddTagOnTrackAsync(AddTagOnTrackRequest request, Guid userId, CancellationToken ctg = default)
    {
        if (!Tag.ValidateName(request.TagName))
            return Result.Validation("Tag.InvalidName", "Invalid tag name provided");
        if (!await _manager.Tracks.TrackExistsAsync(request.TrackId))
            return Result.NotFound("Track.NotFound", "Track not found.");

        var tag = await _manager.Tags.EnsureTagCreatedAsync(request.TagName, ctg);
        User? user = await _manager.Users.GetUserAsync(userId, true, ctg);
        if (user == null)
            return Result.NotFound("User.NotFound", "User not found");
        
        if (await _manager.Tags.VoteForTrackTagAsync(request.TrackId, tag, user, ctg))
        {
            await _manager.SaveChangesAsync();
            return Result.Ok();
        }
        return Result.Conflict("TrackTag.VoteDuplicate", "You've already added this tag");
    }
}