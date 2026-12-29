const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");

const {
  createPlaylist,
  getPlaylists,
  getFeaturedPlaylists,
  clonePlaylist,
  updatePlaylist,
  deletePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist
} = require("../controllers/playlist.controller");

// Public read-only featured playlists
router.get("/featured", getFeaturedPlaylists);

// Strictly per-user authenticated playlist routes
router.get("/all", authMiddleware, getPlaylists);
router.post("/create", authMiddleware, createPlaylist);
router.post("/:id/clone", authMiddleware, clonePlaylist);
router.put("/update/:id", authMiddleware, updatePlaylist);
router.delete("/delete/:id", authMiddleware, deletePlaylist);
router.post("/:id/songs", authMiddleware, addSongToPlaylist);
router.delete("/:id/songs/:songId", authMiddleware, removeSongFromPlaylist);

module.exports = router;
