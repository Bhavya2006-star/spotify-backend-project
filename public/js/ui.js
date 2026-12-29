export function esc(str = "") {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  if (!total) return "0:00";
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function hashString(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const PALETTES = [
  ["#1db954", "#0c3d22"],
  ["#7c3aed", "#1e1b4b"],
  ["#e11d48", "#4c0519"],
  ["#0ea5e9", "#0c2d48"],
  ["#f59e0b", "#451a03"],
  ["#ec4899", "#3b0764"],
  ["#14b8a6", "#042f2e"],
  ["#6366f1", "#172554"],
  ["#f97316", "#431407"],
  ["#84cc16", "#1a2e05"]
];

export function paletteFor(seed = "") {
  return PALETTES[hashString(seed) % PALETTES.length];
}

export function initialsFor(text = "?") {
  const parts = String(text).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "♫";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function renderArtwork({ title = "", seed = "", coverUrl = "", size = "", round = false } = {}) {
  const [c1, c2] = paletteFor(seed || title);
  const initials = esc(initialsFor(title || seed));
  const cls = `art-box ${size} ${round ? "round" : ""}`.trim();
  const safeUrl =
    coverUrl && (/^https?:\/\//i.test(coverUrl) || coverUrl.startsWith("/"))
      ? esc(coverUrl)
      : "";

  if (safeUrl) {
    return `
      <div class="${cls}">
        <img src="${safeUrl}" alt="${esc(title)}" loading="lazy"
             onerror="this.remove(); this.nextElementSibling.classList.remove('hidden');" />
        <div class="art-generated hidden" style="background: linear-gradient(145deg, ${c1}, ${c2});">
          <span class="art-initials">${initials}</span>
        </div>
      </div>
    `;
  }

  return `
    <div class="${cls}">
      <div class="art-generated" style="background: linear-gradient(145deg, ${c1}, ${c2});">
        <span class="art-initials">${initials}</span>
      </div>
    </div>
  `;
}

export function renderPlaylistArtwork(playlist, size = "") {
  const songs = Array.isArray(playlist?.songs) ? playlist.songs.filter((s) => s && typeof s === "object") : [];
  if (songs.length >= 4) {
    const tiles = songs.slice(0, 4).map((s) =>
      renderArtwork({ title: s.title, seed: `${s.title}-${s.artist}`, coverUrl: s.coverUrl, size: "tiny" })
    ).join("");
    return `<div class="playlist-collage">${tiles}</div>`;
  }
  const firstCover = songs.find((s) => s.coverUrl)?.coverUrl || "";
  return renderArtwork({
    title: playlist?.name || "PL",
    seed: playlist?._id || playlist?.name || "playlist",
    coverUrl: firstCover,
    size
  });
}

export const icons = {
  play: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86a1 1 0 0 0-1.5.86z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6" y="4.5" width="4.5" height="15" rx="1"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  listPlus: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 12H3M16 6H3M16 18H3M18 9v6M21 12h-6"/></svg>`,
  music: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  search: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
  close: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  volHigh: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`,
  volMute: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  heartFilled: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="currentColor" stroke-width="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  bookmark: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  minusCircle: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
  logo: `<svg viewBox="0 0 24 24" width="38" height="38"><circle cx="12" cy="12" r="12" fill="var(--accent)"/><path d="M6.4 9.1c3.8-1.1 8-.8 11.4.9M7.2 12.5c3.1-.9 6.7-.7 9.6.8M8 15.7c2.4-.7 5.2-.5 7.4.6" stroke="#000" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`
};

export function showToast(message, type = "success", duration = 3200) {
  const root = document.getElementById("toastRoot");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="toast-dot"></span><span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    el.style.transition = "opacity 200ms ease, transform 200ms ease";
    setTimeout(() => el.remove(), 220);
  }, duration);
}

export function renderCardSkeletons(count = 6) {
  return `<div class="card-grid">${Array.from({ length: count }).map(() => `
    <div class="media-card" style="pointer-events:none;">
      <div class="skeleton" style="aspect-ratio:1/1;margin-bottom:12px;"></div>
      <div class="skeleton" style="height:16px;width:72%;margin-bottom:8px;"></div>
      <div class="skeleton" style="height:12px;width:52%;"></div>
    </div>
  `).join("")}</div>`;
}

export function renderTableSkeletons(rows = 5) {
  return Array.from({ length: rows }).map(() => `
    <div style="display:flex;align-items:center;gap:12px;padding:10px 8px;">
      <div class="skeleton" style="width:42px;height:42px;flex-shrink:0;"></div>
      <div style="flex:1;">
        <div class="skeleton" style="height:14px;width:38%;margin-bottom:6px;"></div>
        <div class="skeleton" style="height:11px;width:22%;"></div>
      </div>
      <div class="skeleton" style="height:12px;width:44px;"></div>
    </div>
  `).join("");
}

export function openModal({ title, bodyHtml, onMount }) {
  closeModal();
  const root = document.getElementById("modalRoot");
  if (!root) return;
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-header">
        <h2 class="modal-title">${esc(title)}</h2>
        <button type="button" class="icon-btn" data-close-modal aria-label="Close modal">${icons.close}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    </div>
  `;
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop || e.target.closest("[data-close-modal]")) {
      closeModal();
    }
  });
  root.appendChild(backdrop);
  if (typeof onMount === "function") onMount(backdrop);
  const firstInput = backdrop.querySelector("input, textarea, select");
  if (firstInput) firstInput.focus();
}

export function closeModal() {
  const root = document.getElementById("modalRoot");
  if (root) root.innerHTML = "";
}
