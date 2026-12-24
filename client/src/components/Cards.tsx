import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type WheelEvent,
} from 'react';
import type { Album, Artist, Track } from '../types/music';

export function ArtistCard({ item }: { item: Artist }) {
  return (
    <li className="artist">
      <a href={`/page/artist?id=${item.id}`}>
        <img src={item.imageUrl || '/favicon.svg'} alt="" />
        <h3>{item.name}</h3>
      </a>
    </li>
  );
}

export function AlbumCard({ item }: { item: Album }) {
  return (
    <li className="album">
      <a href={`/page/album?id=${item.id}`}>
        <img src={item.imageUrl || '/favicon.svg'} alt="" />
        <div className="album-info">
          <span className="album-title">{item.title}</span>
          <span className="album-meta">
            {item.artistName}
            {item.releaseYear ? ` · ${item.releaseYear}` : ''}
          </span>
        </div>
      </a>
    </li>
  );
}

export function TrackRow({ item }: { item: Track }) {
  return (
    <li className="track">
      <a href={`/page/track?id=${item.id}`}>
        <img src={item.albumImageUrl || '/favicon.svg'} alt="" />
        <span className="info">
          <span className="title">{item.title}</span>
          <span className="meta">
            {item.artistName} · {item.albumTitle}
          </span>
        </span>
      </a>
    </li>
  );
}

export function Section<T>({
  title,
  items,
  render,
  empty,
  layout = 'horizontal',
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}: {
  title: string;
  items: T[];
  render: (item: T) => ReactNode;
  empty?: string;
  layout?: 'horizontal' | 'vertical';
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const [scrollEdges, setScrollEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const list = listRef.current;
    if (layout !== 'horizontal' || !list) return;

    const updateEdges = () => {
      setScrollEdges({
        left: list.scrollLeft > 1,
        right: list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
      });
    };

    updateEdges();
    list.addEventListener('scroll', updateEdges);
    const observer = new ResizeObserver(updateEdges);
    observer.observe(list);

    return () => {
      list.removeEventListener('scroll', updateEdges);
      observer.disconnect();
    };
  }, [hasMore, items.length, layout]);

  const scrollByCard = (direction: -1 | 1) => {
    listRef.current?.scrollBy({ left: direction * 260, behavior: 'smooth' });
  };
  const handleWheel = (event: WheelEvent<HTMLUListElement>) => {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault();
      event.currentTarget.scrollLeft += event.deltaY;
    }
  };

  return (
    <section className="result-section">
      <h2>
        {title}
        <span>{items.length}</span>
      </h2>
      {items.length ? (
        <div
          className={[
            'list-scroller',
            `${layout}-scroller`,
            scrollEdges.left && 'has-left-scroll',
            scrollEdges.right && 'has-right-scroll',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <ul
            ref={listRef}
            className={`artistList ${layout}-list`}
            onWheel={layout === 'horizontal' ? handleWheel : undefined}
          >
            {items.map((item, index) => (
              <Fragment key={index}>{render(item)}</Fragment>
            ))}
            {layout === 'horizontal' && hasMore && (
              <li className="more-card">
                <button
                  className="more-btn"
                  type="button"
                  onClick={onLoadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? 'Loading…' : 'Load more'}
                </button>
              </li>
            )}
            {layout === 'vertical' && hasMore && (
              <li className="track track-more-card">
                <button
                  className="track-more-btn"
                  type="button"
                  onClick={onLoadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? 'Loading…' : 'Load more tracks'}
                  <span aria-hidden="true">↓</span>
                </button>
              </li>
            )}
          </ul>
          {layout === 'horizontal' && (
            <div className="horizontal-scroll-controls">
              <button
                className="scroll-control"
                type="button"
                aria-label={`Scroll ${title} left`}
                onClick={() => scrollByCard(-1)}
                disabled={!scrollEdges.left}
              >
                ‹
              </button>
              <button
                className="scroll-control"
                type="button"
                aria-label={`Scroll ${title} right`}
                onClick={() => scrollByCard(1)}
                disabled={!scrollEdges.right}
              >
                ›
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="muted">{empty ?? 'No results'}</p>
      )}
    </section>
  );
}
