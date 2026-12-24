export interface PagedResult<T> {
    items: T[];
    hasMore: boolean;
}

export interface SearchResult {
    artists: PagedResult<Artist>;
    albums: PagedResult<Album>;
    tracks: PagedResult<Track>;
}

export interface Artist {
    name: string;
    imageUrl: string;
    id: string;
}

export interface Album {
    title: string;
    artistName: string;
    artistId: string;
    releaseYear: number;
    imageUrl: string;
    id: string;
}

export interface Track {
    title: string;
    albumTitle: string;
    albumImageUrl: string;
    albumId: string;
    artistName: string;
    artistId: string;
    others: Artist[];
    id: string;
}