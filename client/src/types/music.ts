export type Page<T> = {
  items: T[];
  hasMore: boolean;
};

export type Artist = {
  id: string;
  name: string;
  imageUrl: string;
};

export type Album = {
  id: string;
  title: string;
  artistName: string;
  artistId: string;
  imageUrl: string;
  releaseYear: number;
};

export type Track = {
  id: string;
  title: string;
  albumTitle: string;
  albumImageUrl: string;
  albumId: string;
  artistName: string;
  artistId: string;
  others: Artist[];
};

export type TrackInAlbum = {
  id: string;
  title: string;
  artistName: string;
  artistId: string;
  numberInTheAlbum: number;
  others: Artist[];
};

export type Tag = {
  name: string;
  votes: number;
};

export type SearchResult = {
  artists: Page<Artist>;
  albums: Page<Album>;
  tracks: Page<Track>;
};

export type AlbumDetail = Album & {
  type: string;
  tracks: TrackInAlbum[];
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
};

export type ArtistDetail = Artist & {
  albums: Album[];
  tracks: Track[];
  appearsOn: Track[];
  createdAt: string;
  updatedAt: string;
};

export type TrackDetail = Track & {
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
};
