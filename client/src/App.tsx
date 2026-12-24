import { useState, useEffect } from 'react';
import './App.css';
import { type Track, type Artist, type Album, type SearchResult } from './Types.tsx';
import ArtistElement from './Artist.tsx';
import AlbumElement from './Album.tsx';
import TrackElement from './Track.tsx';

export default function App() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  const [searchQuery, setSearchQuery] = useState<string>('');

  const performSearch = (query: string) => {
    setLoading(true);
    fetch(`/search?searchLine=${encodeURIComponent(query)}`)
      .then(response => {
        if (!response.ok) throw new Error("Network error");
        return response.json();
      })
      .then((result: SearchResult) => {
        const artistsData = result.artists || (result as any).Artists;
        const albumsData = result.albums || (result as any).Albums;
        const tracksData = result.tracks || (result as any).Tracks;

        setArtists(artistsData?.items || []);
        setAlbums(albumsData?.items || []);
        setTracks(tracksData?.items || []);
        setLoading(false);
      })
      .catch(err => {
        console.error("Ошибка при запросе:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    performSearch('');
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(searchQuery);
  };

  return (
    <>
      <form onSubmit={handleSearchSubmit} className="input-group mb-3">
        <input 
          type="text" 
          className="form-control" 
          placeholder="Введите название трека, артиста или альбома..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <button className="btn btn-outline-secondary" type="submit">Поиск</button>
      </form>

      {loading && <div>Загрузка данных...</div>}

      <div>
        <ul>
          {artists.map(a => (
            <ArtistElement key={a.id} {...a} />
          ))}
        </ul>
      </div>

      <div>
        <ul>
          {albums.map(a => (
            <AlbumElement key={a.id} {...a} />
          ))}
        </ul>
      </div>

      <div>
        <ul>
          {tracks.map(t => (
            <TrackElement key={t.id} {...t} />
          ))}
        </ul>
      </div>
    </>
  );
}