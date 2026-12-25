import { useEffect, useState, type FormEvent } from 'react';
import { AlbumCard, ArtistCard, Section, TrackRow } from './components/Cards';
import { isAdmin, json, payload, request, username } from './services/api';
import type {
  Album,
  AlbumDetail,
  Artist,
  ArtistDetail,
  Page,
  SearchResult,
  Track,
  TrackDetail,
} from './types/music';

const emptyResults: SearchResult = {
  artists: { items: [], hasMore: false },
  albums: { items: [], hasMore: false },
  tracks: { items: [], hasMore: false },
};
const id = new URLSearchParams(location.search).get('id') ?? '';
const route = location.pathname.replace(/\.html$/, '').toLowerCase();
const href = (path: string) => {
  location.href = path;
};

function Header() {
  const name = username();
  const logout = () => {
    localStorage.removeItem('token');
    location.reload();
  };

  return (
    <header className="app-header">
      <a className="brand" href="/">
        <h1>MusicDatabase</h1>
        <small>by AlexHysel</small>
      </a>
      <nav className="auth-nav">
        {name ? (
          <>
            <a className="auth-user-pill" href="/account">
              {name}
            </a>
            {isAdmin() && (
              <a className="button" href="/manage/album/new">
                New Album
              </a>
            )}
            <button className="button" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <a className="button" href="/sign-in">Login</a>
            <a className="button" href="/register">Sign up</a>
          </>
        )}
      </nav>
    </header>
  );
}

function PageMessage({ error }: { error?: string }) {
  return (
    <div className={error ? 'notice error' : 'notice'}>
      {error || 'Loading…'}
    </div>
  );
}

function SearchPage() {
  const [query, setQuery] = useState(new URLSearchParams(location.search).get('q') ?? '');
  const [results, setResults] = useState<SearchResult>(emptyResults);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState('');

  const search = async (value: string) => {
    setBusy(true);
    setError('');
    try {
      setResults(
        await request<SearchResult>(
          `/search?searchLine=${encodeURIComponent(value)}`,
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const loadMore = async (kind: 'artists' | 'albums' | 'tracks') => {
    setLoadingMore(kind);
    setError('');

    const current = results[kind];
    const endpoint = {
      artists: `/artist/search?name=${encodeURIComponent(query)}`,
      albums: `/album/search?title=${encodeURIComponent(query)}`,
      tracks: `/track/search?title=${encodeURIComponent(query)}`,
    }[kind];

    try {
      const page = await request<Page<Artist | Album | Track>>(
        `${endpoint}&toSkip=${current.items.length}&toTake=5`,
      );
      setResults(previous => ({
        ...previous,
        [kind]: {
          items: [...previous[kind].items, ...page.items],
          hasMore: page.hasMore,
        },
      }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingMore('');
    }
  };

  useEffect(() => { void search(query); }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const url = query ? `/?q=${encodeURIComponent(query)}` : '/';
    history.replaceState(null, '', url);
    void search(query);
  };

  return (
    <>
      <section className="search-hero">
        <p className="eyebrow">YOUR MUSIC, ORGANIZED</p>
        <h2>Find your next favorite.</h2>
        <form className="search-form" onSubmit={submit}>
          <input
            aria-label="Search music"
            placeholder="Artist, album, or track"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button className="primary">Search</button>
        </form>
      </section>
      {busy && <p className="muted">Searching…</p>}
      {error && <PageMessage error={error} />}
      <Section
        title="Artists"
        items={results.artists.items}
        render={item => <ArtistCard item={item} />}
        hasMore={results.artists.hasMore}
        loadingMore={loadingMore === 'artists'}
        onLoadMore={() => void loadMore('artists')}
      />
      <Section
        title="Albums"
        items={results.albums.items}
        render={item => <AlbumCard item={item} />}
        hasMore={results.albums.hasMore}
        loadingMore={loadingMore === 'albums'}
        onLoadMore={() => void loadMore('albums')}
      />
      <Section
        title="Tracks"
        items={results.tracks.items}
        layout="vertical"
        render={item => <TrackRow item={item} />}
        hasMore={results.tracks.hasMore}
        loadingMore={loadingMore === 'tracks'}
        onLoadMore={() => void loadMore('tracks')}
      />
    </>
  );
}
function AuthPage({ signup = false }: { signup?: boolean }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));

    try {
      if (signup) {
        await request(
          'user/signup',
          json('POST', {
            username: data.username,
            password: data.password,
          }),
        );
        href('/sign-in');
      } else {
        const result = await request<{ token: string }>(
          'user/login',
          json('POST', {
            username: data.username,
            password: data.password,
          }),
        );
        localStorage.setItem('token', result.token);
        href('/');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card auth-card">
      <p className="eyebrow">MUSIC DATABASE</p>
      <h2>{signup ? 'Create account' : 'Welcome back'}</h2>
      <form onSubmit={submit}>
        <label>
          Username
          <input name="username" required minLength={3} maxLength={20} />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={signup ? 8 : undefined}
            maxLength={30}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy
            ? 'Please wait…'
            : signup
              ? 'Create account'
              : 'Log in'}
        </button>
      </form>
      <p className="muted">
        {signup ? 'Already registered?' : 'New here?'}{' '}
        <a href={signup ? '/sign-in' : '/register'}>
          {signup ? 'Log in' : 'Create an account'}
        </a>
      </p>
    </div>
  );
}

function Meta({ created, updated }: { created?: string; updated?: string }) {
  return (
    <p className="detail-meta">
      {created && <>Created {new Date(created).toLocaleDateString()}</>}
      {updated && <> · Updated {new Date(updated).toLocaleDateString()}</>}
    </p>
  );
}

function TagList({
  tags: initialTags,
  kind,
  resourceId,
}: {
  tags?: { name: string; votes: number }[];
  kind: 'album' | 'track';
  resourceId: string;
}) {
  const [tags, setTags] = useState(initialTags ?? []);
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => setTags(initialTags ?? []), [initialTags]);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    const userId = payload()?.nameid ?? payload()?.sub;
    if (!userId) {
      setError('Please sign in to add a tag.');
      return;
    }

    setError('');
    setStatus('');
    try {
      await request(
        `/${kind}/addtag`,
        json('PUT', {
          tagName: value.trim(),
          [`${kind}Id`]: resourceId,
          userId,
        }),
      );
      const refreshed = await request<{
        tags: { name: string; votes: number }[];
      }>(`/${kind}?id=${resourceId}`);
      setTags(refreshed.tags ?? []);
      setValue('');
      setAdding(false);
      setStatus('Tag added.');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <section className="community-tags">
      <div className="community-tags-header">
        <h2>Community tags</h2>
        {username() && (
          <button
            type="button"
            onClick={() => {
              setAdding(!adding);
              setError('');
            }}
          >
            + Add tag
          </button>
        )}
      </div>
      <p className="muted">The community’s top tags for this release.</p>
      {tags.length ? (
        <ul className="tag-list">
          {tags.map(tag => (
            <li key={tag.name}>
              #{tag.name}<span>{tag.votes}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No tags yet. Help describe this {kind}.</p>
      )}
      {!username() && (
        <p className="muted">
          <a href="/sign-in">Sign in</a> to add your tags.
        </p>
      )}
      {adding && (
        <form className="tag-form" onSubmit={add}>
          <label>
            Describe the sound
            <input
              value={value}
              onChange={e => setValue(e.target.value)}
              placeholder="e.g. dream pop"
              maxLength={20}
              required
            />
          </label>
          <button className="primary">Add tag</button>
          <button type="button" onClick={() => setAdding(false)}>
            Cancel
          </button>
        </form>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {status && <p className="muted" role="status">{status}</p>}
    </section>
  );
}
function DetailPage<T extends AlbumDetail | ArtistDetail | TrackDetail>({ kind }: { kind: 'album' | 'artist' | 'track' }) {
  const [item, setItem] = useState<T | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void request<T>(`/${kind}?id=${encodeURIComponent(id)}`)
      .then(setItem)
      .catch(e => setError((e as Error).message));
  }, []);

  if (error) return <PageMessage error={error} />;
  if (!item) return <PageMessage />;

  const remove = async () => {
    if (!confirm(`Remove this ${kind}?`)) return;
    try {
      await request(`/${kind}?id=${id}`, { method: 'DELETE' });
      href('/');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (kind === 'album') {
    const album = item as AlbumDetail;

    return (
      <div className="albumBig">
        <div className="left">
          <img
            className="detail-cover"
            src={album.imageUrl || '/favicon.svg'}
            alt={`${album.title} cover`}
          />
          <h1>{album.title}</h1>
          <a href={`/page/artist?id=${album.artistId}`}>{album.artistName}</a>
          <p className="muted">
            {album.releaseYear} · {album.type}
          </p>
          <TagList kind="album" resourceId={album.id} tags={album.tags} />
          <Meta created={album.createdAt} updated={album.updatedAt} />
          {isAdmin() && (
            <div className="actions">
              <a className="button" href={`/manage/album/edit?id=${id}`}>
                Edit
              </a>
              <button className="danger" onClick={remove}>
                Remove
              </button>
            </div>
          )}
        </div>
        <ol className="detail-track-list">
          {album.tracks.map(track => (
            <li className="track-album" key={track.id}>
              <span className="track-number-badge">
                {track.numberInTheAlbum}
              </span>
              <div className="track-album-info">
                <a
                  className="track-album-title"
                  href={`/page/track?id=${track.id}`}
                >
                  {track.title}
                </a>
                <span className="track-album-artist">
                  {track.artistName}
                  {track.others?.length
                    ? ` · ${track.others.map(a => a.name).join(', ')}`
                    : ''}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  if (kind === 'artist') {
    const artist = item as ArtistDetail;

    return (
      <>
        <div className="artistBig">
          <div className="artist-hero">
            <img src={artist.imageUrl || '/favicon.svg'} alt="" />
            <div className="artist-hero-overlay">
              <p className="eyebrow">ARTIST</p>
              <h1>{artist.name}</h1>
            </div>
          </div>
          <section className="artist-summary" aria-labelledby="artist-summary-title">
            <h2 id="artist-summary-title">Summary</h2>
          </section>
        </div>
        <Meta created={artist.createdAt} updated={artist.updatedAt} />
        {isAdmin() && <ArtistEdit artist={artist} onRemove={remove} />}
        <Section
          title="Albums"
          items={artist.albums}
          render={album => <AlbumCard item={album} />}
        />
        <Section
          title="Tracks"
          items={artist.tracks}
          layout="vertical"
          render={track => <TrackRow item={track} />}
        />
        <Section
          title="Appears on"
          items={artist.appearsOn}
          layout="vertical"
          render={track => <TrackRow item={track} />}
        />
      </>
    );
  }
  const track = item as TrackDetail;
  return (
    <div className="trackBig">
      <img
        className="detail-cover"
        src={track.albumImageUrl || '/favicon.svg'}
        alt=""
      />
      <div className="trackBigInfo">
        <p className="eyebrow">TRACK</p>
        <h1>{track.title}</h1>
        <p>
          <a href={`/page/artist?id=${track.artistId}`}>{track.artistName}</a>
          {' · '}
          <a href={`/page/album?id=${track.albumId}`}>{track.albumTitle}</a>
        </p>
        <TagList kind="track" resourceId={track.id} tags={track.tags} />
        <Meta created={track.createdAt} updated={track.updatedAt} />
        {isAdmin() && <TrackEdit track={track} />}
      </div>
    </div>
  );
}
function ArtistEdit({
  artist,
  onRemove,
}: {
  artist: ArtistDetail;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(artist.name);
  const [imageUrl, setImage] = useState(artist.imageUrl ?? '');
  const [error, setError] = useState('');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await request(
        '/artist',
        json('PUT', { id: artist.id, name, imageUrl }),
      );
      location.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (editing) {
    return (
      <form className="inline-edit" onSubmit={save}>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
        <input
          value={imageUrl}
          onChange={e => setImage(e.target.value)}
          placeholder="Image URL"
        />
        <button className="primary">Save</button>
        <button type="button" onClick={() => setEditing(false)}>
          Cancel
        </button>
        {error && <p className="form-error">{error}</p>}
      </form>
    );
  }

  return (
    <div className="actions">
      <button className="button" onClick={() => setEditing(true)}>
        Edit artist
      </button>
      <button className="danger" onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}

function TrackEdit({ track }: { track: TrackDetail }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(track.title);
  const [error, setError] = useState('');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await request(
        '/track',
        json('PUT', {
          id: track.id,
          title,
          others: track.others?.map(artist => artist.name) ?? [],
        }),
      );
      location.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (editing) {
    return (
      <form className="inline-edit" onSubmit={save}>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />
        <button className="primary">Save</button>
        <button type="button" onClick={() => setEditing(false)}>
          Cancel
        </button>
        {error && <p className="form-error">{error}</p>}
      </form>
    );
  }

  return (
    <div className="actions">
      <button className="button" onClick={() => setEditing(true)}>
        Edit track
      </button>
    </div>
  );
}
function AlbumForm({ editing = false }: { editing?: boolean }) {
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [previewStatus, setPreviewStatus] = useState<
    'empty' | 'loading' | 'loaded' | 'error'
  >('empty');
  const [tracks, setTracks] = useState<
    {
      key: string;
      id?: string;
      title: string;
      artistName: string;
      others: string[];
    }[]
  >([{ key: crypto.randomUUID(), title: '', artistName: '', others: [] }]);

  useEffect(() => {
    if (!editing) return;
    void request<AlbumDetail>(`/album?id=${encodeURIComponent(id)}`)
      .then(loadedAlbum => {
        setAlbum(loadedAlbum);
        setImageUrl(loadedAlbum.imageUrl ?? '');
        setPreviewStatus(loadedAlbum.imageUrl ? 'loading' : 'empty');
        setTracks(
          loadedAlbum.tracks.map(track => ({
            key: track.id || crypto.randomUUID(),
            id: track.id,
            title: track.title,
            artistName: track.artistName,
            others: track.others?.map(artist => artist.name) ?? [],
          })),
        );
      })
      .catch(e => setError((e as Error).message));
  }, []);

  const addTrack = () => {
    setTracks(current => [
      ...current,
      {
        key: crypto.randomUUID(),
        title: '',
        artistName: '',
        others: [],
      },
    ]);
  };

  const updateTrack = (
    trackKey: string,
    update: (track: (typeof tracks)[number]) => (typeof tracks)[number],
  ) => {
    setTracks(current =>
      current.map(track => (track.key === trackKey ? update(track) : track)),
    );
  };

  const moveTrack = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= tracks.length) return;

    setTracks(current => {
      const updated = [...current];
      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];
      return updated;
    });
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    const data = new FormData(e.currentTarget);
    if (tracks.length === 0 || tracks.some(track => !track.title.trim())) {
      setError('Add at least one track and enter a title for every track.');
      setBusy(false);
      return;
    }

    const common = {
      title: String(data.get('title')).trim(),
      artistName: String(data.get('artistName')).trim(),
      imageUrl: imageUrl.trim(),
      releaseYear: Number(data.get('releaseYear')),
    };
    const normalizedTracks = tracks.map((track, index) => ({
      ...(track.id ? { id: track.id } : {}),
      title: track.title.trim(),
      artistName: track.artistName.trim() || common.artistName,
      others: track.others.map(name => name.trim()).filter(Boolean),
      numberInTheAlbum: index + 1,
    }));
    const body = editing
      ? { ...common, id, tracks: normalizedTracks }
      : {
          ...common,
          tracks: normalizedTracks.map(track => ({
            title: track.title,
            others: track.others,
          })),
        };

    try {
      await request('/album', json(editing ? 'PUT' : 'POST', body));
      href(editing ? `/page/album?id=${id}` : '/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (editing && !album && !error) return <PageMessage />;

  return (
    <section className="card album-create-card">
      <p className="eyebrow">LIBRARY MANAGEMENT</p>
      <h2>{editing ? 'Edit album' : 'Add an album'}</h2>
      {error && <p className="form-error">{error}</p>}
      <form key={album?.id ?? 'new-album'} onSubmit={submit}>
        <div className="album-details-layout">
          <div className="cover-preview-block">
            <div className="cover-preview-frame">
              {imageUrl.trim() ? (
                <img
                  key={imageUrl}
                  src={imageUrl}
                  alt="Album cover preview"
                  onLoad={() => setPreviewStatus('loaded')}
                  onError={() => setPreviewStatus('error')}
                />
              ) : (
                <span className="muted">Cover preview</span>
              )}
            </div>
            <p className={`cover-preview-status ${previewStatus}`}>
              {previewStatus === 'loading' && 'Loading cover…'}
              {previewStatus === 'loaded' && 'Cover loaded'}
              {previewStatus === 'error' && 'Could not load this cover URL'}
              {previewStatus === 'empty' && 'Enter a cover URL to preview it'}
            </p>
          </div>
          <div className="album-form-fields">
            <label>
              Title
              <input name="title" required defaultValue={album?.title} />
            </label>
            <label>
              Artist
              <input
                name="artistName"
                required
                defaultValue={album?.artistName}
              />
            </label>
            <label>
              Cover URL
              <input
                name="imageUrl"
                type="url"
                value={imageUrl}
                onChange={event => {
                  const nextUrl = event.target.value;
                  setImageUrl(nextUrl);
                  setPreviewStatus(nextUrl.trim() ? 'loading' : 'empty');
                }}
              />
            </label>
            <label>
              Release year
              <input
                name="releaseYear"
                type="number"
                min="1900"
                max="2100"
                required
                defaultValue={album?.releaseYear ?? new Date().getFullYear()}
              />
            </label>
          </div>
        </div>
        <section className="album-track-editor">
          <div className="track-editor-heading">
            <div>
              <h3>Tracks</h3>
              <p className="muted">
                Set the order and add featured artists for each track.
              </p>
            </div>
            <button type="button" onClick={addTrack}>
              + Add track
            </button>
          </div>
          {tracks.map((track, index) => (
            <article className="album-track-card" key={track.key}>
              <div className="track-card-header">
                <strong>Track {index + 1}</strong>
                <div className="track-card-actions">
                  <button
                    type="button"
                    aria-label={`Move track ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => moveTrack(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move track ${index + 1} down`}
                    disabled={index === tracks.length - 1}
                    onClick={() => moveTrack(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    className="danger"
                    type="button"
                    disabled={tracks.length === 1}
                    onClick={() =>
                      setTracks(current =>
                        current.filter(item => item.key !== track.key),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              </div>
              <label>
                Track title
                <input
                  value={track.title}
                  onChange={event =>
                    updateTrack(track.key, current => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <div className="featured-artists">
                <h4>Featured artists</h4>
                {track.others.map((artistName, artistIndex) => (
                  <div
                    className="album-other-row"
                    key={`${track.key}-${artistIndex}`}
                  >
                    <input
                      aria-label={`Featured artist ${artistIndex + 1} for track ${index + 1}`}
                      placeholder="Artist name"
                      value={artistName}
                      onChange={event =>
                        updateTrack(track.key, current => ({
                          ...current,
                          others: current.others.map((name, index) =>
                            index === artistIndex ? event.target.value : name,
                          ),
                        }))
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateTrack(track.key, current => ({
                          ...current,
                          others: current.others.filter(
                            (_, index) => index !== artistIndex,
                          ),
                        }))
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  className="add-featured-artist"
                  type="button"
                  onClick={() =>
                    updateTrack(track.key, current => ({
                      ...current,
                      others: [...current.others, ''],
                    }))
                  }
                >
                  + Add featured artist
                </button>
              </div>
            </article>
          ))}
        </section>
        <div className="actions">
          <button className="primary" disabled={busy}>
            {busy
              ? 'Saving…'
              : editing
                ? 'Save album'
                : 'Create album'}
          </button>
          <a className="button" href={editing ? `/page/album?id=${id}` : '/'}>
            Cancel
          </a>
        </div>
      </form>
    </section>
  );
}
function UserPage() {
  const [error, setError] = useState('');
  const [user, setUser] = useState<{
    name: string;
    role: string;
    id: string;
  } | null>(null);
  const [users, setUsers] = useState<
    { name: string; role: string; id: string }[]
  >([]);

  useEffect(() => {
    const tokenPayload = payload();
    const userId =
      new URLSearchParams(location.search).get('id') ??
      tokenPayload?.userId ??
      tokenPayload?.nameid ??
      tokenPayload?.sub;

    if (userId) {
      void request<typeof user>(`/user?id=${userId}`)
        .then(value => setUser(value!))
        .catch(e => setError((e as Error).message));
    }
    if (isAdmin()) {
      void request<{ items: typeof users }>('/user/search?toTake=50')
        .then(result => setUsers(result.items))
        .catch(() => undefined);
    }
  }, []);

  const removeUser = async (userToRemove: (typeof users)[number]) => {
    if (!confirm(`Remove ${userToRemove.name}?`)) return;
    await request(`/user?id=${userToRemove.id}`, { method: 'DELETE' });
    setUsers(current => current.filter(item => item.id !== userToRemove.id));
  };

  return (
    <>
      <section className="card">
        <p className="eyebrow">ACCOUNT</p>
        <h1>{user?.name ?? username() ?? 'User'}</h1>
        <p>{user?.role}</p>
        {error && <p className="form-error">{error}</p>}
      </section>
      {isAdmin() && (
        <Section
          title="Users"
          items={users}
          render={adminUser => (
            <li className="user-item">
              <a href={`/account?id=${adminUser.id}`}>{adminUser.name}</a>
              <span>{adminUser.role}</span>
              <button
                className="danger"
                onClick={() => void removeUser(adminUser)}
              >
                Remove
              </button>
            </li>
          )}
        />
      )}
    </>
  );
}

export default function App() {
  let content;
  if (route === '/sign-in' || route === '/login') {
    content = <AuthPage />;
  } else if (route === '/register' || route === '/signup') {
    content = <AuthPage signup />;
  } else if (route === '/manage/album/edit') {
    content = <AlbumForm editing />;
  } else if (route === '/manage/album/new') {
    content = <AlbumForm />;
  } else if (route === '/page/artist') {
    content = <DetailPage<ArtistDetail> kind="artist" />;
  } else if (route === '/page/track') {
    content = <DetailPage<TrackDetail> kind="track" />;
  } else if (route === '/page/album') {
    content = <DetailPage<AlbumDetail> kind="album" />;
  } else if (route === '/account' || route === '/user') {
    content = <UserPage />;
  } else {
    content = <SearchPage />;
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="container">{content}</main>
      <footer>
        MusicDatabase <span>·</span> Keep the music you love close.
      </footer>
    </div>
  );
}
