import {
  state,
  getRecentSongs,
  getLikedSongs,
  isSongLiked,
  deriveArtists,
  deriveAlbums,
  deriveGenres
} from "./store.js";
import {
  esc,
  formatDuration,
  renderArtwork,
  renderPlaylistArtwork,
  icons,
  renderCardSkeletons,
  renderTableSkeletons
} from "./ui.js";

const GENRE_CARDS = [
  { name: "Pop", color: "linear-gradient(135deg,#e91e63,#880e4f)" },
  { name: "Hip-Hop", color: "linear-gradient(135deg,#f57c00,#8d3b00)" },
  { name: "Rock", color: "linear-gradient(135deg,#d32f2f,#4a0e0e)" },
  { name: "Electronic", color: "linear-gradient(135deg,#00acc1,#004d5a)" },
  { name: "Indie", color: "linear-gradient(135deg,#7cb342,#2e4d12)" },
  { name: "Lo-Fi", color: "linear-gradient(135deg,#5e35b1,#24104d)" },
  { name: "Jazz", color: "linear-gradient(135deg,#1e88e5,#0c2c52)" },
  { name: "R&B", color: "linear-gradient(135deg,#c2185b,#3e0c25)" }
];

function greetingText() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function songPlayButton(song, extraClass = "") {
  const isCurrent = state.currentSong?._id === song._id;
  const isPlaying = isCurrent && state.isPlaying;
  return `
    <button
      type="button"
      class="play-fab ${isPlaying ? "playing" : ""} ${extraClass}"
      data-play-song="${esc(song._id)}"
      aria-label="${isPlaying ? "Pause" : "Play"} ${esc(song.title)}"
      title="${song.audioUrl ? (isPlaying ? "Pause" : "Play") : "No audio source attached"}"
    >
      ${isPlaying ? icons.pause : icons.play}
    </button>
  `;
}

export function renderSongTable(
  songs,
  { playlistId = null, readOnlyPlaylist = false, showHeader = true, emptyMessage = null } = {}
) {
  if (!songs.length) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icons.music}</div>
        <h3>No songs here yet</h3>
        <p>${emptyMessage || (playlistId && !readOnlyPlaylist
        ? "Add songs from the catalog to build your personal playlist."
        : "Add your first song to MongoDB to see it in your library.")}</p>
        ${playlistId && !readOnlyPlaylist
        ? `<button type="button" class="btn btn-primary btn-sm" data-open-add-to-playlist="${esc(playlistId)}">${icons.plus} Add songs</button>`
        : emptyMessage
          ? `<a href="/songs" data-link class="btn btn-primary btn-sm">Browse Songs</a>`
          : `<button type="button" class="btn btn-primary btn-sm" data-open-song-modal>${icons.plus} Add Song</button>`}
      </div>
    `;
  }

  return `
    <div class="song-table-wrap">
      <table class="song-table">
        ${showHeader ? `
          <thead>
            <tr>
              <th class="col-idx">#</th>
              <th>Title</th>
              <th class="col-album">Album</th>
              <th class="col-genre">Source</th>
              <th class="col-dur" title="Duration">${icons.clock}</th>
              <th class="col-actions">Actions</th>
            </tr>
          </thead>
        ` : ""}
        <tbody>
          ${songs.map((song, idx) => {
    const isActive = state.currentSong?._id === song._id;
    const isPlaying = isActive && state.isPlaying;
    const liked = state.user && isSongLiked(song._id);
    return `
              <tr class="song-row ${isActive ? "active" : ""} ${isPlaying ? "playing" : ""}" data-song-id="${esc(song._id)}">
                <td class="col-idx">
                  <button type="button" class="song-row-idx-btn" data-play-song="${esc(song._id)}" ${playlistId ? `data-queue-playlist="${esc(playlistId)}"` : ""} aria-label="Play ${esc(song.title)}">
                    <span class="idx-num">${idx + 1}</span>
                    <span class="play-icon">${isPlaying ? icons.pause : icons.play}</span>
                  </button>
                </td>
                <td>
                  <div class="song-row-main">
                    <div class="song-row-thumb">
                      ${renderArtwork({ title: song.title, seed: `${song.title}-${song.artist}`, coverUrl: song.coverUrl, size: "small" })}
                    </div>
                    <div class="song-row-text">
                      <div class="song-row-title">${esc(song.title)}</div>
                      <div class="song-row-artist">${esc(song.artist)}${song.genre ? ` · <span class="genre-pill">${esc(song.genre)}</span>` : ""}</div>
                    </div>
                  </div>
                </td>
                <td class="col-album">${esc(song.album || "Single")}</td>
                <td class="col-genre">
                  <span class="source-pill ${song.audioUrl ? "has-audio" : "no-audio"}">
                    ${song.audioUrl ? "Playable" : "No audio"}
                  </span>
                </td>
                <td class="col-dur">${formatDuration(song.duration)}</td>
                <td class="col-actions">
                  <div class="row-actions">
                    <button type="button" class="icon-btn ${liked ? "liked" : ""}" data-toggle-like="${esc(song._id)}" title="${liked ? "Unlike" : "Save to Liked Songs"}" aria-label="${liked ? "Unlike" : "Like"} ${esc(song.title)}">
                      ${liked ? icons.heartFilled : icons.heart}
                    </button>
                    ${playlistId && !readOnlyPlaylist
        ? `<button type="button" class="icon-btn danger" data-remove-from-playlist="${esc(playlistId)}" data-song-id="${esc(song._id)}" title="Remove from playlist" aria-label="Remove from playlist">${icons.minusCircle}</button>`
        : `<button type="button" class="icon-btn" data-pick-playlist="${esc(song._id)}" title="Add to my playlist" aria-label="Add to playlist">${icons.listPlus}</button>`}
                    ${!readOnlyPlaylist ? `
                      <button type="button" class="icon-btn" data-edit-song="${esc(song._id)}" title="Edit song" aria-label="Edit song">${icons.edit}</button>
                      <button type="button" class="icon-btn danger" data-delete-song="${esc(song._id)}" title="Delete song" aria-label="Delete song">${icons.trash}</button>
                    ` : ""}
                  </div>
                </td>
              </tr>
            `;
  }).join("")}
        </tbody>
      </table>
    </div>
  `;
}

export function renderSongCard(song) {
  return `
    <article class="media-card" data-play-song="${esc(song._id)}">
      <div class="media-card-art-wrap">
        ${renderArtwork({ title: song.title, seed: `${song.title}-${song.artist}`, coverUrl: song.coverUrl })}
        ${songPlayButton(song)}
      </div>
      <h3 class="media-card-title">${esc(song.title)}</h3>
      <p class="media-card-subtitle">${esc(song.artist || "Unknown Artist")}</p>
    </article>
  `;
}

export function renderPlaylistCard(playlist, { isFeatured = false } = {}) {
  const count = Array.isArray(playlist.songs) ? playlist.songs.length : 0;
  return `
    <article class="media-card" data-navigate="/playlists/${esc(playlist._id)}">
      <div class="media-card-art-wrap">
        ${renderPlaylistArtwork(playlist)}
        <button type="button" class="play-fab" data-play-playlist="${esc(playlist._id)}" aria-label="Play ${esc(playlist.name)}">
          ${icons.play}
        </button>
      </div>
      <h3 class="media-card-title">${esc(playlist.name)}</h3>
      <p class="media-card-subtitle">${isFeatured ? "Featured · " : ""}${esc(playlist.description || `${count} ${count === 1 ? "song" : "songs"}`)}</p>
    </article>
  `;
}

export function renderHomeView() {
  const greeting = `${greetingText()}${state.user ? `, ${esc(state.user.username)}` : ""}`;

  if (state.loadingSongs || state.loadingPlaylists) {
    return `
      <div class="page-enter">
        <h1 class="hero-greeting">${greeting}</h1>
        <section class="section">
          <div class="section-header"><h2 class="section-title">Loading your music...</h2></div>
          ${renderCardSkeletons(6)}
        </section>
      </div>
    `;
  }

  if (state.loadError) {
    return `
      <div class="page-enter">
        <h1 class="hero-greeting">${greeting}</h1>
        <div class="empty-state">
          <h3>Could not reach backend</h3>
          <p>${esc(state.loadError)}</p>
          <button type="button" class="btn btn-primary btn-sm" data-reload-data>Retry</button>
        </div>
      </div>
    `;
  }

  const recent = getRecentSongs();
  const trending = state.songs.slice(0, 6);
  const artists = deriveArtists().slice(0, 6);
  const albums = deriveAlbums().slice(0, 6);
  const myPlaylists = state.user ? state.playlists.slice(0, 6) : [];
  const featured = state.featuredPlaylists.slice(0, 6);
  const quickPool = [
    ...(state.user ? state.playlists.slice(0, 2) : []),
    ...featured.slice(0, 2),
    ...state.songs.slice(0, 6)
  ];
  const quickItems = quickPool.slice(0, 6);

  if (!state.songs.length && !myPlaylists.length && !featured.length) {
    return `
      <div class="page-enter">
        <h1 class="hero-greeting">${greeting}</h1>
        <div class="empty-state" style="margin-top:20px;">
          <div class="empty-state-icon">${icons.music}</div>
          <h3>Your Spotify database is currently empty</h3>
          <p>Connected live to Express &amp; MongoDB. Add songs or create a playlist to populate your home feed.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" data-open-song-modal>${icons.plus} Add First Song</button>
            <button type="button" class="btn btn-secondary" data-open-playlist-modal>${icons.plus} Create Playlist</button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="page-enter">
      <h1 class="hero-greeting">${greeting}</h1>

      ${quickItems.length ? `
        <div class="quick-grid">
          ${quickItems.map((item) => {
    const isPlaylist = Array.isArray(item.songs);
    return isPlaylist
      ? `
                <div class="quick-card" data-navigate="/playlists/${esc(item._id)}">
                  <div class="quick-card-art">${renderPlaylistArtwork(item, "small")}</div>
                  <div class="quick-card-title">${esc(item.name)}</div>
                  <button type="button" class="play-fab" data-play-playlist="${esc(item._id)}" aria-label="Play ${esc(item.name)}">${icons.play}</button>
                </div>
              `
      : `
                <div class="quick-card" data-play-song="${esc(item._id)}">
                  <div class="quick-card-art">${renderArtwork({ title: item.title, seed: `${item.title}-${item.artist}`, coverUrl: item.coverUrl, size: "small" })}</div>
                  <div class="quick-card-title">${esc(item.title)}</div>
                  ${songPlayButton(item)}
                </div>
              `;
  }).join("")}
        </div>
      ` : ""}

      ${recent.length ? `
        <section class="section">
          <div class="section-header">
            <h2 class="section-title">Recently played</h2>
            <a href="/songs" data-link class="section-link">Show all</a>
          </div>
          <div class="card-grid">
            ${recent.slice(0, 6).map(renderSongCard).join("")}
          </div>
        </section>
      ` : ""}

      ${state.user && myPlaylists.length ? `
        <section class="section">
          <div class="section-header">
            <h2 class="section-title">Your playlists</h2>
            <a href="/playlists" data-link class="section-link">Manage</a>
          </div>
          <div class="card-grid">
            ${myPlaylists.map((p) => renderPlaylistCard(p)).join("")}
          </div>
        </section>
      ` : ""}

      ${trending.length ? `
        <section class="section">
          <div class="section-header">
            <h2 class="section-title">Trending songs</h2>
            <a href="/songs" data-link class="section-link">Show all</a>
          </div>
          <div class="card-grid">
            ${trending.map(renderSongCard).join("")}
          </div>
        </section>
      ` : ""}

      ${featured.length ? `
        <section class="section">
          <div class="section-header">
            <h2 class="section-title">Featured playlists</h2>
            <a href="/playlists" data-link class="section-link">Show all</a>
          </div>
          <div class="card-grid">
            ${featured.map((p) => renderPlaylistCard(p, { isFeatured: true })).join("")}
          </div>
        </section>
      ` : ""}

      ${artists.length ? `
        <section class="section">
          <div class="section-header">
            <h2 class="section-title">Popular artists</h2>
          </div>
          <div class="card-grid">
            ${artists.map((a) => `
              <article class="media-card" data-search-artist="${esc(a.name)}">
                <div class="media-card-art-wrap round">
                  ${renderArtwork({ title: a.name, seed: a.name, coverUrl: a.coverUrl, round: true })}
                </div>
                <h3 class="media-card-title">${esc(a.name)}</h3>
                <p class="media-card-subtitle">Artist · ${a.songs.length} ${a.songs.length === 1 ? "track" : "tracks"}</p>
              </article>
            `).join("")}
          </div>
        </section>
      ` : ""}

      ${albums.length ? `
        <section class="section">
          <div class="section-header">
            <h2 class="section-title">Recommended albums</h2>
          </div>
          <div class="card-grid">
            ${albums.map((al) => `
              <article class="media-card" data-search-artist="${esc(al.title)}">
                <div class="media-card-art-wrap">
                  ${renderArtwork({ title: al.title, seed: `${al.title}-${al.artist}`, coverUrl: al.coverUrl })}
                  ${al.songs[0] ? songPlayButton(al.songs[0]) : ""}
                </div>
                <h3 class="media-card-title">${esc(al.title)}</h3>
                <p class="media-card-subtitle">${esc(al.artist)} · ${al.songs.length} ${al.songs.length === 1 ? "track" : "tracks"}</p>
              </article>
            `).join("")}
          </div>
        </section>
      ` : ""}
    </div>
  `;
}

export function renderSearchView() {
  const q = state.searchQuery.trim().toLowerCase();

  if (!q) {
    const dbGenres = deriveGenres().map((g) => g.name);
    const merged = [...GENRE_CARDS];
    dbGenres.forEach((name, idx) => {
      if (!merged.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
        merged.push({ name, color: GENRE_CARDS[idx % GENRE_CARDS.length].color });
      }
    });

    return `
      <div class="page-enter">
        <div class="page-header">
          <div>
            <h1 class="page-title">Search</h1>
            <p class="page-subtitle">Find songs, artists, albums, genres, and playlists.</p>
          </div>
        </div>
        <section class="section">
          <div class="section-header"><h2 class="section-title">Browse all</h2></div>
          <div class="genre-grid">
            ${merged.map((g) => `
              <button type="button" class="genre-card" style="background:${g.color};" data-set-search="${esc(g.name)}">
                <span class="genre-card-label">${esc(g.name)}</span>
                <span class="genre-card-deco">♫</span>
              </button>
            `).join("")}
          </div>
        </section>
      </div>
    `;
  }

  const matchedSongs = state.songs.filter((s) =>
    [s.title, s.artist, s.album, s.genre].some((f) => (f || "").toLowerCase().includes(q))
  );
  const matchedArtists = deriveArtists(matchedSongs);
  const searchablePlaylists = [
    ...(state.user ? state.playlists.map((p) => ({ ...p, _featured: false })) : []),
    ...state.featuredPlaylists.map((p) => ({ ...p, _featured: true }))
  ];
  const matchedPlaylists = searchablePlaylists.filter((p) =>
    [p.name, p.description].some((f) => (f || "").toLowerCase().includes(q))
  );

  if (!matchedSongs.length && !matchedPlaylists.length) {
    return `
      <div class="page-enter">
        <div class="empty-state">
          <div class="empty-state-icon">${icons.search}</div>
          <h3>No results found for "${esc(state.searchQuery)}"</h3>
          <p>Try searching a different song title, artist, album, or genre.</p>
          <button type="button" class="btn btn-secondary btn-sm" data-clear-search>Clear search</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="page-enter">
      <div class="page-header">
        <div>
          <h1 class="page-title">Results for "${esc(state.searchQuery)}"</h1>
          <p class="page-subtitle">${matchedSongs.length} ${matchedSongs.length === 1 ? "song" : "songs"} · ${matchedPlaylists.length} ${matchedPlaylists.length === 1 ? "playlist" : "playlists"}</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-clear-search>Clear search</button>
      </div>

      ${matchedSongs.length ? `
        <section class="section">
          <div class="section-header"><h2 class="section-title">Songs</h2></div>
          ${renderSongTable(matchedSongs)}
        </section>
      ` : ""}

      ${matchedArtists.length ? `
        <section class="section">
          <div class="section-header"><h2 class="section-title">Artists</h2></div>
          <div class="card-grid">
            ${matchedArtists.map((a) => `
              <article class="media-card" data-search-artist="${esc(a.name)}">
                <div class="media-card-art-wrap round">
                  ${renderArtwork({ title: a.name, seed: a.name, coverUrl: a.coverUrl, round: true })}
                </div>
                <h3 class="media-card-title">${esc(a.name)}</h3>
                <p class="media-card-subtitle">Artist · ${a.songs.length} ${a.songs.length === 1 ? "track" : "tracks"}</p>
              </article>
            `).join("")}
          </div>
        </section>
      ` : ""}

      ${matchedPlaylists.length ? `
        <section class="section">
          <div class="section-header"><h2 class="section-title">Playlists</h2></div>
          <div class="card-grid">
            ${matchedPlaylists.map((p) => renderPlaylistCard(p, { isFeatured: p._featured })).join("")}
          </div>
        </section>
      ` : ""}
    </div>
  `;
}

export function renderSongsView() {
  const genres = ["All", ...deriveGenres().map((g) => g.name)];
  let filtered = state.songsFilterGenre === "All"
    ? [...state.songs]
    : state.songs.filter((s) => (s.genre || "").toLowerCase() === state.songsFilterGenre.toLowerCase());

  if (state.songsSort === "title") {
    filtered.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  } else if (state.songsSort === "artist") {
    filtered.sort((a, b) => (a.artist || "").localeCompare(b.artist || ""));
  } else if (state.songsSort === "duration") {
    filtered.sort((a, b) => (b.duration || 0) - (a.duration || 0));
  }

  return `
    <div class="page-enter">
      <div class="page-header">
        <div>
          <h1 class="page-title">All Songs</h1>
          <p class="page-subtitle">${state.songs.length} ${state.songs.length === 1 ? "track" : "tracks"} in the shared catalog</p>
        </div>
        <button type="button" class="btn btn-primary" data-open-song-modal>${icons.plus} Add Song</button>
      </div>

      ${state.loadingSongs ? renderTableSkeletons(6) : `
        ${state.songs.length ? `
          <div class="toolbar-row">
            <div class="filter-pills">
              ${genres.map((g) => `
                <button type="button" class="filter-pill ${state.songsFilterGenre === g ? "active" : ""}" data-filter-genre="${esc(g)}">${esc(g)}</button>
              `).join("")}
            </div>
            <select id="songsSortSelect" class="form-select" style="width:auto;min-width:160px;padding:7px 12px;" aria-label="Sort songs">
              <option value="newest" ${state.songsSort === "newest" ? "selected" : ""}>Sort: Newest</option>
              <option value="title" ${state.songsSort === "title" ? "selected" : ""}>Sort: Title (A–Z)</option>
              <option value="artist" ${state.songsSort === "artist" ? "selected" : ""}>Sort: Artist (A–Z)</option>
              <option value="duration" ${state.songsSort === "duration" ? "selected" : ""}>Sort: Longest</option>
            </select>
          </div>
        ` : ""}
        ${renderSongTable(filtered)}
      `}
    </div>
  `;
}

export function renderLikedView() {
  if (!state.user) {
    return `
      <div class="page-enter">
        <div class="empty-state">
          <div class="empty-state-icon">${icons.lock}</div>
          <h3>Log in to view your Liked Songs</h3>
          <p>Every account has its own private Liked Songs collection saved in MongoDB.</p>
          <a href="/login" data-link class="btn btn-primary btn-sm">Log in</a>
        </div>
      </div>
    `;
  }

  const likedSongs = getLikedSongs();
  const totalSec = likedSongs.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);

  return `
    <div class="page-enter">
      <div class="detail-hero">
        <div class="detail-cover">
          <div class="liked-thumb">
            <svg viewBox="0 0 24 24" width="68" height="68" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </div>
        </div>
        <div class="detail-info">
          <span class="badge-private">Private · ${esc(state.user.username)}</span>
          <h1 class="detail-title">Liked Songs</h1>
          <div class="detail-meta">${likedSongs.length} ${likedSongs.length === 1 ? "song" : "songs"} · ${formatDuration(totalSec)} total</div>
        </div>
      </div>

      ${renderSongTable(likedSongs, {
    emptyMessage: "Tap the heart icon on any song to save it to your personal Liked Songs."
  })}
    </div>
  `;
}

export function renderPlaylistsView() {
  return `
    <div class="page-enter">
      <div class="page-header">
        <div>
          <h1 class="page-title">Your Playlists</h1>
          <p class="page-subtitle">${state.user
      ? `Private library for ${esc(state.user.username)} — only you can see and edit your playlists.`
      : "Log in to create and manage your own personal playlists."}</p>
        </div>
        <button type="button" class="btn btn-primary" data-open-playlist-modal>${icons.plus} Create Playlist</button>
      </div>

      ${!state.user ? `
        <div class="empty-state">
          <div class="empty-state-icon">${icons.lock}</div>
          <h3>Your personal playlists live here</h3>
          <p>Sign up or log in so your playlists stay private and separate from other users.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <a href="/login" data-link class="btn btn-primary btn-sm">Log in</a>
            <a href="/register" data-link class="btn btn-secondary btn-sm">Sign up free</a>
          </div>
        </div>
      ` : state.loadingPlaylists ? renderCardSkeletons(4) : !state.playlists.length ? `
        <div class="empty-state">
          <div class="empty-state-icon">${icons.listPlus}</div>
          <h3>No personal playlists yet</h3>
          <p>Create your first playlist, or copy a featured playlist below into your library.</p>
          <button type="button" class="btn btn-primary btn-sm" data-open-playlist-modal>${icons.plus} Create Playlist</button>
        </div>
      ` : `
        <div class="card-grid">
          ${state.playlists.map((p) => renderPlaylistCard(p)).join("")}
        </div>
      `}

      ${state.featuredPlaylists.length ? `
        <section class="section">
          <div class="section-header">
            <h2 class="section-title">Featured playlists</h2>
          </div>
          <div class="card-grid">
            ${state.featuredPlaylists.map((p) => renderPlaylistCard(p, { isFeatured: true })).join("")}
          </div>
        </section>
      ` : ""}
    </div>
  `;
}

export function renderPlaylistDetailView(id) {
  if (state.loadingPlaylists) {
    return `<div class="page-enter">${renderTableSkeletons(5)}</div>`;
  }

  const owned = state.user ? state.playlists.find((p) => p._id === id) : null;
  const featured = state.featuredPlaylists.find((p) => p._id === id);
  const playlist = owned || featured;
  const isReadOnly = !owned;

  if (!playlist) {
    return `
      <div class="page-enter">
        <div class="empty-state">
          <div class="empty-state-icon">${icons.lock}</div>
          <h3>Playlist not available</h3>
          <p>${state.user
        ? "This playlist does not exist or belongs to another user."
        : "Log in to access private playlists."}</p>
          <div style="display:flex;gap:10px;justify-content:center;">
            ${!state.user ? `<a href="/login" data-link class="btn btn-primary btn-sm">Log in</a>` : ""}
            <a href="/playlists" data-link class="btn btn-secondary btn-sm">Back to Playlists</a>
          </div>
        </div>
      </div>
    `;
  }

  const songs = (Array.isArray(playlist.songs) ? playlist.songs : []).filter((s) => s && typeof s === "object");
  const totalSec = songs.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);

  return `
    <div class="page-enter">
      <div class="detail-hero">
        <div class="detail-cover">${renderPlaylistArtwork(playlist)}</div>
        <div class="detail-info">
          <div class="detail-eyebrow">
            ${isReadOnly
      ? `<span class="badge-featured">Featured Playlist · Read-only</span>`
      : `<span class="badge-private">My Playlist · ${esc(state.user.username)}</span>`}
          </div>
          <h1 class="detail-title">${esc(playlist.name)}</h1>
          ${playlist.description ? `<p class="detail-desc">${esc(playlist.description)}</p>` : ""}
          <div class="detail-meta">${songs.length} ${songs.length === 1 ? "song" : "songs"} · ${formatDuration(totalSec)} total</div>
        </div>
      </div>

      <div class="detail-actions">
        <button type="button" class="play-hero-btn" data-play-playlist="${esc(playlist._id)}" aria-label="Play playlist" ${!songs.length ? "disabled" : ""}>
          ${icons.play}
        </button>
        ${isReadOnly ? `
          <button type="button" class="btn btn-secondary btn-sm" data-clone-playlist="${esc(playlist._id)}">
            ${icons.bookmark} Save to My Playlists
          </button>
        ` : `
          <button type="button" class="btn btn-secondary btn-sm" data-open-add-to-playlist="${esc(playlist._id)}">${icons.plus} Add songs</button>
          <button type="button" class="btn btn-secondary btn-sm" data-edit-playlist="${esc(playlist._id)}">${icons.edit} Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete-playlist="${esc(playlist._id)}">${icons.trash} Delete</button>
        `}
      </div>

      ${renderSongTable(songs, { playlistId: playlist._id, readOnlyPlaylist: isReadOnly })}
    </div>
  `;
}

export function renderAuthView(mode = "login") {
  const isRegister = mode === "register";
  return `
    <div class="auth-wrap page-enter">
      <div class="auth-card">
        <div class="auth-header">
          <div class="brand-logo">${icons.logo}</div>
          <h1>${isRegister ? "Sign up to start listening" : "Log in to Spotify"}</h1>
          <p>${isRegister ? "Get your own private playlists, liked songs, and history." : "Welcome back. Access your personal library and playlists."}</p>
        </div>

        <div id="authAlert" class="form-alert hidden" role="alert"></div>

        <form id="authForm" data-mode="${mode}" novalidate>
          ${isRegister ? `
            <div class="form-group">
              <label class="form-label" for="authUsername">Username</label>
              <input id="authUsername" name="username" class="form-input" type="text" placeholder="Choose a username" autocomplete="username" required />
              <div class="form-error" data-error="username"></div>
            </div>
          ` : ""}

          <div class="form-group">
            <label class="form-label" for="authEmail">Email address</label>
            <input id="authEmail" name="email" class="form-input" type="email" placeholder="name@example.com" autocomplete="email" required />
            <div class="form-error" data-error="email"></div>
          </div>

          <div class="form-group">
            <label class="form-label" for="authPassword">Password</label>
            <div class="password-wrap">
              <input id="authPassword" name="password" class="form-input" type="password" placeholder="${isRegister ? "At least 6 characters" : "Enter your password"}" autocomplete="${isRegister ? "new-password" : "current-password"}" required style="padding-right:42px;" />
              <button type="button" class="password-toggle" id="togglePasswordBtn" aria-label="Toggle password visibility">${icons.eye}</button>
            </div>
            <div class="form-error" data-error="password"></div>
          </div>

          <button type="submit" class="btn btn-primary" style="width:100%;height:46px;margin-top:8px;" id="authSubmitBtn">
            ${isRegister ? "Create Account" : "Log In"}
          </button>
        </form>

        <div class="auth-footer">
          ${isRegister
      ? `Already have an account? <a href="/login" data-link>Log in here</a>`
      : `Don't have an account? <a href="/register" data-link>Sign up for Spotify</a>`}
        </div>
      </div>
    </div>
  `;
}
