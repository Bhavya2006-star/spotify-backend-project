const API_BASE = "";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Health
  health: () => request("/health"),

  // Auth & User Likes
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),
  getLikes: () => request("/auth/likes"),
  toggleLike: (songId) => request(`/auth/likes/${songId}`, { method: "POST" }),

  // Songs
  getSongs: () => request("/songs/all"),
  createSong: (payload) =>
    request("/songs/create", { method: "POST", body: JSON.stringify(payload) }),
  updateSong: (id, payload) =>
    request(`/songs/update/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteSong: (id) =>
    request(`/songs/delete/${id}`, { method: "DELETE" }),

  // Playlists (strictly per-user + public featured)
  getFeaturedPlaylists: () => request("/playlists/featured"),
  getPlaylists: () => request("/playlists/all"),
  createPlaylist: (payload) =>
    request("/playlists/create", { method: "POST", body: JSON.stringify(payload) }),
  clonePlaylist: (id) =>
    request(`/playlists/${id}/clone`, { method: "POST" }),
  updatePlaylist: (id, payload) =>
    request(`/playlists/update/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deletePlaylist: (id) =>
    request(`/playlists/delete/${id}`, { method: "DELETE" }),
  addSongToPlaylist: (playlistId, songId) =>
    request(`/playlists/${playlistId}/songs`, {
      method: "POST",
      body: JSON.stringify({ songId })
    }),
  removeSongFromPlaylist: (playlistId, songId) =>
    request(`/playlists/${playlistId}/songs/${songId}`, {
      method: "DELETE"
    })
};
