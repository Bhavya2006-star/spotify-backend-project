import { state, recordRecent } from "./store.js";
import { icons, formatDuration, renderArtwork, showToast } from "./ui.js";

let audio;
let onStateChange = () => {};

export function initPlayer(callback) {
  onStateChange = callback || (() => {});
  audio = document.getElementById("audioEngine");
  const playPauseBtn = document.getElementById("playPauseBtn");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const repeatBtn = document.getElementById("repeatBtn");
  const seekBar = document.getElementById("seekBar");
  const volumeBar = document.getElementById("volumeBar");
  const muteBtn = document.getElementById("muteBtn");

  audio.volume = state.volume;
  volumeBar.value = String(state.volume);

  playPauseBtn.addEventListener("click", togglePlayPause);
  prevBtn.addEventListener("click", playPrev);
  nextBtn.addEventListener("click", playNext);

  shuffleBtn.addEventListener("click", () => {
    state.shuffle = !state.shuffle;
    shuffleBtn.classList.toggle("active", state.shuffle);
    showToast(state.shuffle ? "Shuffle enabled" : "Shuffle disabled", "info", 1800);
  });

  repeatBtn.addEventListener("click", () => {
    state.repeat = !state.repeat;
    repeatBtn.classList.toggle("active", state.repeat);
    audio.loop = state.repeat;
    showToast(state.repeat ? "Repeat track enabled" : "Repeat disabled", "info", 1800);
  });

  seekBar.addEventListener("input", () => {
    if (!audio.duration || Number.isNaN(audio.duration)) return;
    const pct = Number(seekBar.value) / 100;
    audio.currentTime = pct * audio.duration;
    updateTimelineUI();
  });

  volumeBar.addEventListener("input", () => {
    state.volume = Number(volumeBar.value);
    state.muted = state.volume === 0;
    audio.volume = state.volume;
    audio.muted = state.muted;
    updateVolumeUI();
  });

  muteBtn.addEventListener("click", () => {
    state.muted = !state.muted;
    audio.muted = state.muted;
    updateVolumeUI();
  });

  audio.addEventListener("play", () => {
    state.isPlaying = true;
    renderPlayerBar();
    onStateChange();
  });

  audio.addEventListener("pause", () => {
    state.isPlaying = false;
    renderPlayerBar();
    onStateChange();
  });

  audio.addEventListener("timeupdate", updateTimelineUI);
  audio.addEventListener("loadedmetadata", updateTimelineUI);

  audio.addEventListener("ended", () => {
    if (!state.repeat) playNext(true);
  });

  audio.addEventListener("error", () => {
    if (!state.currentSong) return;
    state.isPlaying = false;
    renderPlayerBar();
    onStateChange();
    showToast(`Could not load audio stream for "${state.currentSong.title}".`, "error", 3800);
  });

  renderPlayerBar();
}

export function playSong(song, queue = null) {
  if (!song) return;

  if (Array.isArray(queue) && queue.length) {
    state.queue = [...queue];
    state.queueIndex = queue.findIndex((s) => s._id === song._id);
  } else if (state.songs.length) {
    state.queue = [...state.songs];
    state.queueIndex = state.songs.findIndex((s) => s._id === song._id);
  }

  // If clicking currently active playable song, toggle play/pause
  if (state.currentSong?._id === song._id && song.audioUrl) {
    togglePlayPause();
    return;
  }

  state.currentSong = song;
  recordRecent(song._id);

  // Stop any previous audio
  audio.pause();
  audio.currentTime = 0;

  if (!song.audioUrl) {
    audio.removeAttribute("src");
    audio.load();
    state.isPlaying = false;
    renderPlayerBar();
    onStateChange();
    showToast(
      `No audio source attached to "${song.title}". Edit the song to add an audio URL for playback.`,
      "info",
      4000
    );
    return;
  }

  audio.src = song.audioUrl;
  audio.loop = state.repeat;
  renderPlayerBar();
  audio.play().catch(() => {
    state.isPlaying = false;
    renderPlayerBar();
    onStateChange();
    showToast(`Playback blocked or invalid audio URL for "${song.title}".`, "error", 3800);
  });
}

export function togglePlayPause() {
  if (!state.currentSong) {
    const firstPlayable = state.songs.find((s) => s.audioUrl);
    if (firstPlayable) {
      playSong(firstPlayable, state.songs);
    } else if (state.songs.length) {
      playSong(state.songs[0], state.songs);
    } else {
      showToast("No songs available yet. Add a song to get started.", "info");
    }
    return;
  }

  if (!state.currentSong.audioUrl) {
    showToast(
      `"${state.currentSong.title}" has no audio source. Playback is only enabled when an audio URL is set.`,
      "info",
      3800
    );
    return;
  }

  if (audio.paused) {
    audio.play().catch(() => {
      showToast("Unable to start audio playback.", "error");
    });
  } else {
    audio.pause();
  }
}

export function playNext(auto = false) {
  if (!state.queue.length) return;
  let nextIdx;
  if (state.shuffle && state.queue.length > 1) {
    do {
      nextIdx = Math.floor(Math.random() * state.queue.length);
    } while (nextIdx === state.queueIndex);
  } else {
    nextIdx = (state.queueIndex + 1) % state.queue.length;
    if (auto && nextIdx === 0) {
      state.isPlaying = false;
      renderPlayerBar();
      onStateChange();
      return;
    }
  }
  state.queueIndex = nextIdx;
  playSong(state.queue[nextIdx], state.queue);
}

export function playPrev() {
  if (!state.queue.length) return;
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  const prevIdx = (state.queueIndex - 1 + state.queue.length) % state.queue.length;
  state.queueIndex = prevIdx;
  playSong(state.queue[prevIdx], state.queue);
}

function updateTimelineUI() {
  const seekBar = document.getElementById("seekBar");
  const curEl = document.getElementById("currentTime");
  const durEl = document.getElementById("durationTime");
  const hasAudio = Boolean(state.currentSong?.audioUrl && audio.duration && !Number.isNaN(audio.duration));

  curEl.textContent = formatDuration(audio.currentTime || 0);
  durEl.textContent = hasAudio
    ? formatDuration(audio.duration)
    : formatDuration(state.currentSong?.duration || 0);

  seekBar.disabled = !hasAudio;
  seekBar.value = hasAudio ? String((audio.currentTime / audio.duration) * 100) : "0";
}

function updateVolumeUI() {
  const volumeBar = document.getElementById("volumeBar");
  const volumeIcon = document.getElementById("volumeIcon");
  const isMuted = state.muted || state.volume === 0;
  volumeBar.value = String(state.muted ? 0 : state.volume);
  volumeIcon.innerHTML = isMuted
    ? `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>`
    : `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/>`;
}

export function renderPlayerBar() {
  const cover = document.getElementById("playerCover");
  const title = document.getElementById("playerTitle");
  const artist = document.getElementById("playerArtist");
  const badge = document.getElementById("playerSourceBadge");
  const playPauseBtn = document.getElementById("playPauseBtn");

  if (!state.currentSong) {
    cover.innerHTML = icons.music;
    cover.classList.add("placeholder");
    title.textContent = "No track selected";
    artist.textContent = "Select a song to start";
    badge.classList.add("hidden");
  } else {
    cover.classList.remove("placeholder");
    cover.innerHTML = renderArtwork({
      title: state.currentSong.title,
      seed: `${state.currentSong.title}-${state.currentSong.artist}`,
      coverUrl: state.currentSong.coverUrl,
      size: "small"
    });
    title.textContent = state.currentSong.title;
    artist.textContent = state.currentSong.artist || "Unknown Artist";
    badge.classList.remove("hidden");
    if (state.currentSong.audioUrl) {
      badge.className = "source-pill has-audio";
      badge.textContent = "Audio";
    } else {
      badge.className = "source-pill no-audio";
      badge.textContent = "No audio";
    }
  }

  playPauseBtn.innerHTML = state.isPlaying ? icons.pause : icons.play;
  playPauseBtn.setAttribute("aria-label", state.isPlaying ? "Pause" : "Play");
  updateTimelineUI();
  updateVolumeUI();
}
