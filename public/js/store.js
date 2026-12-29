const SIDEBAR_KEY = "spotify_sidebar_collapsed_v1";

function recentKeyFor(user) {
  return `spotify_recent_song_ids_v2_${user?._id || "guest"}`;
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const state = {
  user: null,
  authChecked: false,
  songs: [],
  playlists: [],           // Current logged-in user's personal playlists ONLY
  featuredPlaylists: [],   // Read-only featured playlists visible to everyone
  likedSongIds: [],        // Current logged-in user's liked song IDs
  loadingSongs: true,
  loadingPlaylists: true,
  loadError: null,

  recentIds: loadJson(recentKeyFor(null), []),
  sidebarCollapsed: Boolean(loadJson(SIDEBAR_KEY, false)),

  searchQuery: "",
  songsFilterGenre: "All",
  songsSort: "newest",

  queue: [],
  queueIndex: -1,
  currentSong: null,
  isPlaying: false,
  shuffle: false,
  repeat: false,
  volume: 0.8,
  muted: false
};

export function syncUserContext(user) {
  state.user = user || null;
  state.likedSongIds = Array.isArray(user?.likedSongs)
    ? user.likedSongs.map((id) => String(id))
    : [];
  state.recentIds = loadJson(recentKeyFor(state.user), []);
  if (!state.user) {
    state.playlists = [];
    state.likedSongIds = [];
  }
}

export function isSongLiked(songId) {
  return state.likedSongIds.includes(String(songId));
}

export function recordRecent(songId) {
  if (!songId) return;
  state.recentIds = [songId, ...state.recentIds.filter((id) => id !== songId)].slice(0, 12);
  try {
    localStorage.setItem(recentKeyFor(state.user), JSON.stringify(state.recentIds));
  } catch {}
}

export function getRecentSongs() {
  const byId = new Map(state.songs.map((s) => [s._id, s]));
  return state.recentIds.map((id) => byId.get(id)).filter(Boolean);
}

export function getLikedSongs() {
  const set = new Set(state.likedSongIds.map(String));
  return state.songs.filter((s) => set.has(String(s._id)));
}

export function toggleSidebarCollapsed() {
  state.sidebarCollapsed = !state.sidebarCollapsed;
  try {
    localStorage.setItem(SIDEBAR_KEY, JSON.stringify(state.sidebarCollapsed));
  } catch {}
  return state.sidebarCollapsed;
}

export function deriveArtists(songs = state.songs) {
  const map = new Map();
  for (const s of songs) {
    const name = (s.artist || "Unknown Artist").trim();
    if (!map.has(name)) {
      map.set(name, { name, songs: [], albums: new Set(), coverUrl: s.coverUrl || "" });
    }
    const entry = map.get(name);
    entry.songs.push(s);
    if (s.album) entry.albums.add(s.album);
    if (!entry.coverUrl && s.coverUrl) entry.coverUrl = s.coverUrl;
  }
  return Array.from(map.values())
    .map((a) => ({ ...a, albumCount: a.albums.size }))
    .sort((a, b) => b.songs.length - a.songs.length);
}

export function deriveAlbums(songs = state.songs) {
  const map = new Map();
  for (const s of songs) {
    const title = (s.album || "Single").trim();
    const artist = (s.artist || "Unknown Artist").trim();
    const key = `${title.toLowerCase()}::${artist.toLowerCase()}`;
    if (!map.has(key)) {
      map.set(key, { title, artist, songs: [], coverUrl: s.coverUrl || "" });
    }
    const entry = map.get(key);
    entry.songs.push(s);
    if (!entry.coverUrl && s.coverUrl) entry.coverUrl = s.coverUrl;
  }
  return Array.from(map.values()).sort((a, b) => b.songs.length - a.songs.length);
}

export function deriveGenres(songs = state.songs) {
  const counts = new Map();
  for (const s of songs) {
    const g = (s.genre || "").trim();
    if (g) counts.set(g, (counts.get(g) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}
