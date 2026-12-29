import { api } from "./api.js";
import { state, syncUserContext, toggleSidebarCollapsed } from "./store.js";
import {
  esc,
  icons,
  renderPlaylistArtwork,
  showToast,
  openModal,
  closeModal
} from "./ui.js";
import { initPlayer, playSong } from "./player.js";
import {
  renderHomeView,
  renderSearchView,
  renderSongsView,
  renderLikedView,
  renderPlaylistsView,
  renderPlaylistDetailView,
  renderAuthView
} from "./views.js";

const mainContent = document.getElementById("mainContent");
const topbarAuth = document.getElementById("topbarAuth");
const topbarSearchSlot = document.getElementById("topbarSearchSlot");
const sidebarPlaylists = document.getElementById("sidebarPlaylists");
const appShell = document.getElementById("app");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");

let searchTimer = null;

function currentPath() {
  return window.location.pathname || "/";
}

function navigate(path, replace = false) {
  if (replace) {
    window.history.replaceState({}, "", path);
  } else if (currentPath() !== path) {
    window.history.pushState({}, "", path);
  }
  closeMobileSidebar();
  renderRoute();
}

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.classList.remove("open");
}

function requireAuth(message = "Please log in to manage your personal playlists.") {
  if (state.user) return true;
  showToast(message, "info", 3200);
  navigate("/login");
  return false;
}

function findPlaylistById(id) {
  return (
    (state.user ? state.playlists.find((p) => p._id === id) : null) ||
    state.featuredPlaylists.find((p) => p._id === id) ||
    null
  );
}

function renderTopbarAuth() {
  if (!state.user) {
    topbarAuth.innerHTML = `
      <a href="/register" data-link class="btn btn-ghost btn-sm">Sign up</a>
      <a href="/login" data-link class="btn btn-light btn-sm">Log in</a>
    `;
    return;
  }
  const initial = (state.user.username || state.user.email || "U")[0].toUpperCase();
  topbarAuth.innerHTML = `
    <span class="user-menu-btn" title="${esc(state.user.email)}">
      <span class="user-avatar">${esc(initial)}</span>
      <span class="desktop-only">${esc(state.user.username)}</span>
    </span>
    <button type="button" class="icon-btn" id="logoutBtn" title="Log out" aria-label="Log out">
      ${icons.logout}
    </button>
  `;
}

function renderTopbarSearch(isSearchRoute) {
  if (!isSearchRoute) {
    topbarSearchSlot.innerHTML = "";
    return;
  }
  if (!topbarSearchSlot.querySelector("#globalSearchInput")) {
    topbarSearchSlot.innerHTML = `
      <div class="search-input-wrap">
        ${icons.search}
        <input id="globalSearchInput" class="search-input" type="search"
               placeholder="What do you want to listen to?"
               value="${esc(state.searchQuery)}" aria-label="Search songs, artists, albums, playlists" />
        <button type="button" class="search-clear-btn ${state.searchQuery ? "" : "hidden"}"
                id="searchClearBtn" aria-label="Clear search">${icons.close}</button>
      </div>
    `;
    const input = document.getElementById("globalSearchInput");
    const clearBtn = document.getElementById("searchClearBtn");
    input.addEventListener("input", () => {
      state.searchQuery = input.value;
      clearBtn.classList.toggle("hidden", !state.searchQuery);
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (currentPath() === "/search") {
          mainContent.innerHTML = renderSearchView();
        }
      }, 120);
    });
    clearBtn.addEventListener("click", () => {
      state.searchQuery = "";
      input.value = "";
      clearBtn.classList.add("hidden");
      input.focus();
      mainContent.innerHTML = renderSearchView();
    });
  } else {
    const input = document.getElementById("globalSearchInput");
    const clearBtn = document.getElementById("searchClearBtn");
    if (input && input.value !== state.searchQuery) input.value = state.searchQuery;
    if (clearBtn) clearBtn.classList.toggle("hidden", !state.searchQuery);
  }
}

function renderSidebarPlaylists() {
  const path = currentPath();

  if (!state.user) {
    sidebarPlaylists.innerHTML = `
      <div class="sidebar-cta-box">
        <h4>Your personal library</h4>
        <p>Log in to create private playlists &amp; save Liked Songs.</p>
        <a href="/login" data-link class="btn btn-light btn-sm">Log in</a>
      </div>
    `;
    return;
  }

  if (state.loadingPlaylists) {
    sidebarPlaylists.innerHTML = Array.from({ length: 3 }).map(() => `
      <div style="display:flex;align-items:center;gap:10px;padding:6px 8px;">
        <div class="skeleton" style="width:42px;height:42px;flex-shrink:0;"></div>
        <div style="flex:1;">
          <div class="skeleton" style="height:12px;width:70%;margin-bottom:6px;"></div>
          <div class="skeleton" style="height:10px;width:45%;"></div>
        </div>
      </div>
    `).join("");
    return;
  }

  const likedHtml = `
    <a href="/liked" data-link class="sidebar-playlist-item ${path === "/liked" ? "active" : ""}" title="Liked Songs">
      <div class="sidebar-playlist-thumb">
        <div class="liked-thumb">${icons.heartFilled}</div>
      </div>
      <div class="sidebar-playlist-info">
        <div class="sidebar-playlist-name">Liked Songs</div>
        <div class="sidebar-playlist-meta">Private · ${state.likedSongIds.length} ${state.likedSongIds.length === 1 ? "song" : "songs"}</div>
      </div>
    </a>
  `;

  if (!state.playlists.length) {
    sidebarPlaylists.innerHTML = likedHtml + `
      <div class="sidebar-cta-box">
        <h4>Create your first playlist</h4>
        <p>Private to ${esc(state.user.username)}.</p>
        <button type="button" class="btn btn-light btn-sm" data-open-playlist-modal>Create playlist</button>
      </div>
    `;
    return;
  }

  sidebarPlaylists.innerHTML =
    likedHtml +
    state.playlists.map((pl) => {
      const active = path === `/playlists/${pl._id}`;
      const count = Array.isArray(pl.songs) ? pl.songs.length : 0;
      return `
        <a href="/playlists/${esc(pl._id)}" data-link class="sidebar-playlist-item ${active ? "active" : ""}" title="${esc(pl.name)}">
          <div class="sidebar-playlist-thumb">${renderPlaylistArtwork(pl, "small")}</div>
          <div class="sidebar-playlist-info">
            <div class="sidebar-playlist-name">${esc(pl.name)}</div>
            <div class="sidebar-playlist-meta">Playlist · ${count} ${count === 1 ? "song" : "songs"}</div>
          </div>
        </a>
      `;
    }).join("");
}

function updateActiveNav() {
  const path = currentPath();
  const active =
    path === "/" ? "home"
    : path.startsWith("/search") ? "search"
    : path.startsWith("/songs") ? "songs"
    : path.startsWith("/playlists") || path === "/liked" ? "playlists"
    : "";

  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.classList.toggle("active", el.dataset.nav === active);
  });
}

function renderRoute() {
  const path = currentPath();
  updateActiveNav();
  renderTopbarAuth();
  renderSidebarPlaylists();
  renderTopbarSearch(path.startsWith("/search"));

  if (path === "/") {
    mainContent.innerHTML = renderHomeView();
  } else if (path === "/search") {
    mainContent.innerHTML = renderSearchView();
    const inp = document.getElementById("globalSearchInput");
    if (inp && document.activeElement !== inp) inp.focus();
  } else if (path === "/songs") {
    mainContent.innerHTML = renderSongsView();
  } else if (path === "/liked") {
    mainContent.innerHTML = renderLikedView();
  } else if (path === "/playlists") {
    mainContent.innerHTML = renderPlaylistsView();
  } else if (path.startsWith("/playlists/")) {
    const id = path.split("/playlists/")[1].split("/")[0];
    mainContent.innerHTML = renderPlaylistDetailView(id);
  } else if (path === "/login") {
    mainContent.innerHTML = renderAuthView("login");
    bindAuthForm();
  } else if (path === "/register") {
    mainContent.innerHTML = renderAuthView("register");
    bindAuthForm();
  } else {
    mainContent.innerHTML = renderHomeView();
  }

  mainContent.scrollTop = 0;
}

async function refreshUserLibrary() {
  if (!state.user) {
    state.playlists = [];
    state.likedSongIds = [];
    return;
  }
  try {
    const [myPlaylists, me] = await Promise.all([api.getPlaylists(), api.me()]);
    state.playlists = Array.isArray(myPlaylists) ? myPlaylists : [];
    if (me?.user) syncUserContext(me.user);
  } catch (err) {
    if (err.status === 401) {
      syncUserContext(null);
    }
  }
}

function bindAuthForm() {
  const form = document.getElementById("authForm");
  if (!form) return;
  const mode = form.dataset.mode;
  const alertEl = document.getElementById("authAlert");
  const submitBtn = document.getElementById("authSubmitBtn");
  const togglePwd = document.getElementById("togglePasswordBtn");
  const pwdInput = document.getElementById("authPassword");

  if (togglePwd && pwdInput) {
    togglePwd.addEventListener("click", () => {
      pwdInput.type = pwdInput.type === "password" ? "text" : "password";
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertEl.classList.add("hidden");
    form.querySelectorAll("[data-error]").forEach((el) => (el.textContent = ""));
    form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));

    const username = form.username?.value.trim() || "";
    const email = form.email.value.trim();
    const password = form.password.value;
    let hasError = false;

    if (mode === "register" && username.length < 3) {
      form.querySelector('[data-error="username"]').textContent = "Username must be at least 3 characters.";
      form.username.classList.add("invalid");
      hasError = true;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      form.querySelector('[data-error="email"]').textContent = "Enter a valid email address.";
      form.email.classList.add("invalid");
      hasError = true;
    }
    if (password.length < 6) {
      form.querySelector('[data-error="password"]').textContent = "Password must be at least 6 characters.";
      form.password.classList.add("invalid");
      hasError = true;
    }
    if (hasError) return;

    submitBtn.disabled = true;
    submitBtn.textContent = mode === "register" ? "Creating account..." : "Logging in...";
    try {
      const res = mode === "register"
        ? await api.register({ username, email, password })
        : await api.login({ email, password });

      syncUserContext(res.user || { username: username || email.split("@")[0], email, likedSongs: [] });
      await refreshUserLibrary();
      showToast(res.message || "Welcome!", "success");
      navigate("/");
    } catch (err) {
      alertEl.textContent = err.message || "Authentication failed";
      alertEl.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = mode === "register" ? "Create Account" : "Log In";
    }
  });
}

function openSongModal(song = null) {
  const isEdit = Boolean(song);
  openModal({
    title: isEdit ? "Edit Song" : "Add New Song",
    bodyHtml: `
      <form id="songForm">
        <div class="form-group">
          <label class="form-label" for="songTitle">Title *</label>
          <input id="songTitle" class="form-input" required value="${esc(song?.title || "")}" placeholder="e.g. Midnight Drive" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="songArtist">Artist *</label>
            <input id="songArtist" class="form-input" required value="${esc(song?.artist || "")}" placeholder="e.g. Neon Echo" />
          </div>
          <div class="form-group">
            <label class="form-label" for="songAlbum">Album</label>
            <input id="songAlbum" class="form-input" value="${esc(song?.album || "")}" placeholder="e.g. After Hours" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="songGenre">Genre</label>
            <input id="songGenre" class="form-input" value="${esc(song?.genre || "")}" placeholder="e.g. Electronic" />
          </div>
          <div class="form-group">
            <label class="form-label" for="songDuration">Duration (seconds)</label>
            <input id="songDuration" class="form-input" type="number" min="0" value="${esc(song?.duration ?? "")}" placeholder="e.g. 214" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="songCoverUrl">Album Artwork URL (optional)</label>
          <input id="songCoverUrl" class="form-input" type="url" value="${esc(song?.coverUrl || "")}" placeholder="https://..." />
        </div>
        <div class="form-group">
          <label class="form-label" for="songAudioUrl">Audio Stream URL (optional)</label>
          <input id="songAudioUrl" class="form-input" type="url" value="${esc(song?.audioUrl || "")}" placeholder="https://.../track.mp3" />
          <div class="form-helper">Provide a real MP3/WAV/OGG URL to enable live playback in the player bar.</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "Save Changes" : "Add Song"}</button>
        </div>
      </form>
    `,
    onMount(backdrop) {
      backdrop.querySelector("#songForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
          title: backdrop.querySelector("#songTitle").value.trim(),
          artist: backdrop.querySelector("#songArtist").value.trim(),
          album: backdrop.querySelector("#songAlbum").value.trim() || "Single",
          genre: backdrop.querySelector("#songGenre").value.trim(),
          duration: Number(backdrop.querySelector("#songDuration").value) || 0,
          coverUrl: backdrop.querySelector("#songCoverUrl").value.trim(),
          audioUrl: backdrop.querySelector("#songAudioUrl").value.trim()
        };
        if (!payload.title || !payload.artist) {
          showToast("Title and artist are required.", "error");
          return;
        }
        try {
          if (isEdit) {
            const updated = await api.updateSong(song._id, payload);
            state.songs = state.songs.map((s) => (s._id === updated._id ? updated : s));
            if (state.currentSong?._id === updated._id) state.currentSong = updated;
            await Promise.all([refreshUserLibrary(), refreshFeatured()]);
            showToast(`Updated "${updated.title}"`);
          } else {
            const created = await api.createSong(payload);
            state.songs.unshift(created);
            showToast(`Added "${created.title}"`);
          }
          closeModal();
          renderRoute();
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    }
  });
}

function openPlaylistModal(playlist = null) {
  if (!requireAuth("Please log in to create or edit your playlists.")) return;
  const isEdit = Boolean(playlist);
  openModal({
    title: isEdit ? "Edit Playlist" : "Create Private Playlist",
    bodyHtml: `
      <form id="playlistForm">
        <div class="form-group">
          <label class="form-label" for="plName">Playlist Name *</label>
          <input id="plName" class="form-input" required value="${esc(playlist?.name || "")}" placeholder="e.g. Late Night Coding" />
        </div>
        <div class="form-group">
          <label class="form-label" for="plDesc">Description</label>
          <textarea id="plDesc" class="form-textarea" rows="3" placeholder="Give your playlist a catchy description">${esc(playlist?.description || "")}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-close-modal>Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "Save Changes" : "Create"}</button>
        </div>
      </form>
    `,
    onMount(backdrop) {
      backdrop.querySelector("#playlistForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = backdrop.querySelector("#plName").value.trim();
        const description = backdrop.querySelector("#plDesc").value.trim();
        if (!name) {
          showToast("Playlist name is required.", "error");
          return;
        }
        try {
          if (isEdit) {
            const updated = await api.updatePlaylist(playlist._id, { name, description });
            state.playlists = state.playlists.map((p) => (p._id === updated._id ? updated : p));
            showToast(`Updated "${updated.name}"`);
            closeModal();
            renderRoute();
          } else {
            const created = await api.createPlaylist({ name, description, songs: [] });
            state.playlists.unshift(created);
            showToast(`Created "${created.name}"`);
            closeModal();
            navigate(`/playlists/${created._id}`);
          }
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    }
  });
}

function openPickPlaylistForSongModal(songId) {
  if (!requireAuth("Log in to add songs to your own playlists.")) return;
  const song = state.songs.find((s) => s._id === songId);
  if (!song) return;
  if (!state.playlists.length) {
    showToast("Create your first playlist to add songs.", "info");
    openPlaylistModal();
    return;
  }
  openModal({
    title: `Add "${song.title}" to your playlist`,
    bodyHtml: `
      <div class="picker-list">
        ${state.playlists.map((pl) => {
          const exists = (pl.songs || []).some((s) => (typeof s === "string" ? s : s._id) === songId);
          return `
            <div class="picker-item">
              <div style="min-width:0;">
                <div style="font-weight:700;">${esc(pl.name)}</div>
                <div style="font-size:0.78rem;color:var(--text-secondary);">${(pl.songs || []).length} songs</div>
              </div>
              <button type="button" class="btn ${exists ? "btn-secondary" : "btn-primary"} btn-sm"
                      data-do-add-song="${esc(songId)}" data-target-playlist="${esc(pl._id)}" ${exists ? "disabled" : ""}>
                ${exists ? "Added" : "Add"}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    `,
    onMount(backdrop) {
      backdrop.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-do-add-song]");
        if (!btn) return;
        const plId = btn.dataset.targetPlaylist;
        try {
          const updated = await api.addSongToPlaylist(plId, songId);
          state.playlists = state.playlists.map((p) => (p._id === updated._id ? updated : p));
          btn.textContent = "Added";
          btn.disabled = true;
          btn.classList.remove("btn-primary");
          btn.classList.add("btn-secondary");
          renderSidebarPlaylists();
          showToast(`Added to "${updated.name}"`);
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    }
  });
}

function openAddSongsToPlaylistModal(playlistId) {
  if (!requireAuth()) return;
  const pl = state.playlists.find((p) => p._id === playlistId);
  if (!pl) return;
  if (!state.songs.length) {
    showToast("Add songs to the catalog first.", "info");
    openSongModal();
    return;
  }
  openModal({
    title: `Add songs to "${pl.name}"`,
    bodyHtml: `
      <div class="picker-list">
        ${state.songs.map((s) => {
          const exists = (pl.songs || []).some((x) => (typeof x === "string" ? x : x._id) === s._id);
          return `
            <div class="picker-item">
              <div style="min-width:0;">
                <div style="font-weight:700;">${esc(s.title)}</div>
                <div style="font-size:0.78rem;color:var(--text-secondary);">${esc(s.artist)}</div>
              </div>
              <button type="button" class="btn ${exists ? "btn-secondary" : "btn-primary"} btn-sm"
                      data-add-song-id="${esc(s._id)}" ${exists ? "disabled" : ""}>
                ${exists ? "In playlist" : "Add"}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    `,
    onMount(backdrop) {
      backdrop.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-add-song-id]");
        if (!btn) return;
        try {
          const updated = await api.addSongToPlaylist(playlistId, btn.dataset.addSongId);
          state.playlists = state.playlists.map((p) => (p._id === updated._id ? updated : p));
          btn.textContent = "In playlist";
          btn.disabled = true;
          btn.classList.remove("btn-primary");
          btn.classList.add("btn-secondary");
          renderRoute();
          showToast("Song added to playlist");
        } catch (err) {
          showToast(err.message, "error");
        }
      });
    }
  });
}

async function refreshFeatured() {
  try {
    const featured = await api.getFeaturedPlaylists();
    state.featuredPlaylists = Array.isArray(featured) ? featured : [];
  } catch {}
}

async function loadInitialData() {
  state.loadingSongs = true;
  state.loadingPlaylists = true;
  state.loadError = null;
  renderRoute();

  try {
    const [songs, featured] = await Promise.all([
      api.getSongs(),
      api.getFeaturedPlaylists()
    ]);
    state.songs = Array.isArray(songs) ? songs : [];
    state.featuredPlaylists = Array.isArray(featured) ? featured : [];
  } catch (err) {
    state.loadError = err.message || "Unable to load data from backend.";
    showToast(state.loadError, "error");
  } finally {
    state.loadingSongs = false;
  }

  try {
    const me = await api.me();
    syncUserContext(me?.user || null);
    if (state.user) {
      const myPlaylists = await api.getPlaylists();
      state.playlists = Array.isArray(myPlaylists) ? myPlaylists : [];
    }
  } catch {
    syncUserContext(null);
  } finally {
    state.authChecked = true;
    state.loadingPlaylists = false;
  }

  renderRoute();
}

// Global click delegation
document.addEventListener("click", async (e) => {
  const link = e.target.closest("a[data-link]");
  if (link) {
    e.preventDefault();
    navigate(link.getAttribute("href"));
    return;
  }

  // Logout — immediately clear user-specific playlists, likes & recent tracks
  if (e.target.closest("#logoutBtn")) {
    try {
      await api.logout();
      syncUserContext(null);
      showToast("Logged out successfully");
      navigate("/");
    } catch (err) {
      showToast(err.message, "error");
    }
    return;
  }

  // Like / Unlike song
  const likeBtn = e.target.closest("[data-toggle-like]");
  if (likeBtn) {
    e.stopPropagation();
    if (!requireAuth("Log in to save songs to your Liked Songs.")) return;
    const songId = likeBtn.dataset.toggleLike;
    try {
      const res = await api.toggleLike(songId);
      state.likedSongIds = Array.isArray(res.likedSongs) ? res.likedSongs.map(String) : [];
      showToast(res.liked ? "Saved to Liked Songs" : "Removed from Liked Songs", res.liked ? "success" : "info", 2000);
      renderSidebarPlaylists();
      if (currentPath() === "/liked") {
        renderRoute();
      } else {
        likeBtn.classList.toggle("liked", res.liked);
        likeBtn.innerHTML = res.liked ? icons.heartFilled : icons.heart;
        likeBtn.title = res.liked ? "Unlike" : "Save to Liked Songs";
      }
    } catch (err) {
      showToast(err.message, "error");
    }
    return;
  }

  // Play song
  const playBtn = e.target.closest("[data-play-song]");
  if (playBtn && !e.target.closest(".row-actions")) {
    e.stopPropagation();
    const songId = playBtn.dataset.playSong;
    const plId = playBtn.dataset.queuePlaylist;
    const song = state.songs.find((s) => s._id === songId);
    if (song) {
      let queue = state.songs;
      if (plId) {
        const pl = findPlaylistById(plId);
        if (pl?.songs?.length) queue = pl.songs.filter((s) => s && typeof s === "object");
      }
      playSong(song, queue);
    }
    return;
  }

  // Play playlist
  const playPlBtn = e.target.closest("[data-play-playlist]");
  if (playPlBtn) {
    e.stopPropagation();
    const pl = findPlaylistById(playPlBtn.dataset.playPlaylist);
    const songs = (pl?.songs || []).filter((s) => s && typeof s === "object");
    if (songs.length) {
      const first = songs.find((s) => s.audioUrl) || songs[0];
      playSong(first, songs);
    } else {
      showToast("This playlist has no songs yet.", "info");
    }
    return;
  }

  // Clone featured playlist into user's private library
  const cloneBtn = e.target.closest("[data-clone-playlist]");
  if (cloneBtn) {
    if (!requireAuth("Log in to save this playlist to your library.")) return;
    try {
      const copy = await api.clonePlaylist(cloneBtn.dataset.clonePlaylist);
      state.playlists.unshift(copy);
      showToast(`Saved "${copy.name}" to your playlists!`);
      navigate(`/playlists/${copy._id}`);
    } catch (err) {
      showToast(err.message, "error");
    }
    return;
  }

  // Navigate cards
  const navCard = e.target.closest("[data-navigate]");
  if (navCard && !e.target.closest("button")) {
    navigate(navCard.dataset.navigate);
    return;
  }

  // Open modals
  if (e.target.closest("[data-open-song-modal]")) {
    openSongModal();
    return;
  }
  if (e.target.closest("[data-open-playlist-modal]") || e.target.closest("#sidebarCreatePlaylistBtn")) {
    openPlaylistModal();
    return;
  }
  const addToPlBtn = e.target.closest("[data-open-add-to-playlist]");
  if (addToPlBtn) {
    openAddSongsToPlaylistModal(addToPlBtn.dataset.openAddToPlaylist);
    return;
  }
  const pickPlBtn = e.target.closest("[data-pick-playlist]");
  if (pickPlBtn) {
    e.stopPropagation();
    openPickPlaylistForSongModal(pickPlBtn.dataset.pickPlaylist);
    return;
  }

  // Edit song
  const editSongBtn = e.target.closest("[data-edit-song]");
  if (editSongBtn) {
    e.stopPropagation();
    const song = state.songs.find((s) => s._id === editSongBtn.dataset.editSong);
    if (song) openSongModal(song);
    return;
  }

  // Delete song
  const delSongBtn = e.target.closest("[data-delete-song]");
  if (delSongBtn) {
    e.stopPropagation();
    const id = delSongBtn.dataset.deleteSong;
    const song = state.songs.find((s) => s._id === id);
    if (!song || !confirm(`Delete "${song.title}" from the catalog?`)) return;
    try {
      await api.deleteSong(id);
      state.songs = state.songs.filter((s) => s._id !== id);
      state.likedSongIds = state.likedSongIds.filter((x) => x !== String(id));
      await Promise.all([refreshUserLibrary(), refreshFeatured()]);
      showToast(`Deleted "${song.title}"`);
      renderRoute();
    } catch (err) {
      showToast(err.message, "error");
    }
    return;
  }

  // Edit playlist
  const editPlBtn = e.target.closest("[data-edit-playlist]");
  if (editPlBtn) {
    const pl = state.playlists.find((p) => p._id === editPlBtn.dataset.editPlaylist);
    if (pl) openPlaylistModal(pl);
    return;
  }

  // Delete playlist
  const delPlBtn = e.target.closest("[data-delete-playlist]");
  if (delPlBtn) {
    const id = delPlBtn.dataset.deletePlaylist;
    const pl = state.playlists.find((p) => p._id === id);
    if (!pl || !confirm(`Delete playlist "${pl.name}"?`)) return;
    try {
      await api.deletePlaylist(id);
      state.playlists = state.playlists.filter((p) => p._id !== id);
      showToast(`Deleted "${pl.name}"`);
      navigate("/playlists");
    } catch (err) {
      showToast(err.message, "error");
    }
    return;
  }

  // Remove song from playlist
  const remBtn = e.target.closest("[data-remove-from-playlist]");
  if (remBtn) {
    e.stopPropagation();
    try {
      const updated = await api.removeSongFromPlaylist(
        remBtn.dataset.removeFromPlaylist,
        remBtn.dataset.songId
      );
      state.playlists = state.playlists.map((p) => (p._id === updated._id ? updated : p));
      showToast("Removed from playlist");
      renderRoute();
    } catch (err) {
      showToast(err.message, "error");
    }
    return;
  }

  // Filter genres
  const filterBtn = e.target.closest("[data-filter-genre]");
  if (filterBtn) {
    state.songsFilterGenre = filterBtn.dataset.filterGenre;
    renderRoute();
    return;
  }

  // Search triggers
  const setSearchBtn = e.target.closest("[data-set-search], [data-search-artist]");
  if (setSearchBtn) {
    state.searchQuery = setSearchBtn.dataset.setSearch || setSearchBtn.dataset.searchArtist || "";
    navigate("/search");
    return;
  }
  if (e.target.closest("[data-clear-search]")) {
    state.searchQuery = "";
    renderRoute();
    return;
  }

  if (e.target.closest("[data-reload-data]")) {
    loadInitialData();
    return;
  }
});

// Sort dropdown
document.addEventListener("change", (e) => {
  if (e.target.id === "songsSortSelect") {
    state.songsSort = e.target.value;
    renderRoute();
  }
});

// Sidebar collapse & mobile drawer
document.getElementById("collapseSidebarBtn").addEventListener("click", () => {
  const collapsed = toggleSidebarCollapsed();
  appShell.classList.toggle("sidebar-collapsed", collapsed);
});

document.getElementById("mobileMenuBtn").addEventListener("click", () => {
  sidebar.classList.add("open");
  sidebarBackdrop.classList.add("open");
});

sidebarBackdrop.addEventListener("click", closeMobileSidebar);

document.getElementById("historyBackBtn").addEventListener("click", () => window.history.back());
document.getElementById("historyFwdBtn").addEventListener("click", () => window.history.forward());

window.addEventListener("popstate", renderRoute);

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    if (e.key === "Escape") document.activeElement.blur();
    return;
  }
  if (e.key === "Escape") closeModal();
  if (e.key === "/") {
    e.preventDefault();
    navigate("/search");
  }
  if (e.code === "Space" && state.currentSong) {
    e.preventDefault();
    document.getElementById("playPauseBtn").click();
  }
});

// Init
if (state.sidebarCollapsed) {
  appShell.classList.add("sidebar-collapsed");
}
initPlayer(() => {
  if (currentPath() !== "/search" || document.activeElement?.id !== "globalSearchInput") {
    document.querySelectorAll("[data-play-song]").forEach((btn) => {
      const id = btn.dataset.playSong;
      const isPlaying = state.currentSong?._id === id && state.isPlaying;
      if (btn.classList.contains("play-fab")) {
        btn.classList.toggle("playing", isPlaying);
        btn.innerHTML = isPlaying ? icons.pause : icons.play;
      }
    });
    document.querySelectorAll(".song-row").forEach((row) => {
      const id = row.dataset.songId;
      const isActive = state.currentSong?._id === id;
      const isPlaying = isActive && state.isPlaying;
      row.classList.toggle("active", isActive);
      row.classList.toggle("playing", isPlaying);
      const iconSpan = row.querySelector(".song-row-idx-btn .play-icon");
      if (iconSpan) iconSpan.innerHTML = isPlaying ? icons.pause : icons.play;
    });
  }
});

loadInitialData();
