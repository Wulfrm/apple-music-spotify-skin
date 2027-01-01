export interface LyricLine {
  timeMs: number;
  text: string;
}

export interface Track {
  id: string;
  uri: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  artworkUrl: string;
  durationMs: number;
  explicit?: boolean;
  isSaved?: boolean;
  palette: [string, string, string];
  demoLyrics?: LyricLine[];
}

export interface Album {
  id: string;
  uri: string;
  title: string;
  artist: string;
  artistId: string;
  artworkUrl: string;
  year: string;
  genre: string;
  tracks: Track[];
  palette: [string, string, string];
  qualityTag?: string;
}

export interface Playlist {
  id: string;
  uri: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  curator: string;
  description: string;
  artworkUrl: string;
  tracks: Track[];
  palette: [string, string, string];
  featured?: boolean;
}

export interface Artist {
  id: string;
  uri: string;
  name: string;
  artworkUrl: string;
  followers?: number;
  genres?: string[];
  topTracks: Track[];
  albums: Album[];
  palette: [string, string, string];
}

export interface SpotifyDevice {
  id: string;
  name: string;
  type: 'Smartphone' | 'Computer' | 'Speaker' | 'TV';
  isActive: boolean;
  volumePercent: number;
}

export interface SpotifyUserProfile {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  product?: 'premium' | 'free' | 'open';
}

export type RepeatMode = 'off' | 'context' | 'track';

export type ThemePreference = 'system' | 'light' | 'dark';

export type LibrarySection = 'playlists' | 'artists' | 'albums' | 'songs' | 'recent';

export type AppRoute =
  | { screen: 'home' }
  | { screen: 'library' }
  | { screen: 'search' }
  | { screen: 'library-sub'; section: LibrarySection }
  | { screen: 'detail'; kind: 'album' | 'playlist' | 'artist'; id: string };

export interface SearchResults {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  playlists: Playlist[];
}
