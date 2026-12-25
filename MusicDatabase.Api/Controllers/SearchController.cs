using Microsoft.AspNetCore.Mvc;
using MusicDatabase.Contracts;
using MusicDatabase.Core.Services;

[ApiController]
[Route("/[controller]")]
public class SearchController(SearchService search, CacheService cache) : ControllerBase
{
    private readonly SearchService _search = search;
    private readonly CacheService _cache = cache;

    [HttpGet]
    public async Task<IActionResult> Search(
        CancellationToken ctg,
        [FromQuery] string searchLine = ""
    )
    {
        string url = "/search/" + searchLine;

        var result = await _cache.GetCachedResult<SearchResultDTO>(url);
        if (result == null)
        {
            result = await _search.Search(searchLine, ctg);
            await _cache.SetCachedResult(url, result);
        }

        return Ok(result);
    }
}