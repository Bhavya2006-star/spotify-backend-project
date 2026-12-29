const mongoose = require("mongoose");
const Playlist = require("../models/playlist.model");
const Song = require("../models/song.model");

const createPlaylist = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const description = (req.body.description || "").trim();
    const songs = Array.isArray(req.body.songs)
      ? req.body.songs.filter((id) => mongoose.isValidObjectId(id))
      : [];

    if (!name) {
      return res.status(400).json({ message: "Playlist name is required" });
    }

    const playlist = await Playlist.create({
      name,
      description,
      songs,
      owner: req.user.userId,
      isFeatured: false
    });
    const populated = await playlist.populate("songs");
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to create playlist" });
  }
};

// Returns ONLY the logged-in user's personal playlists
const getPlaylists = async (req, res) => {
  try {
    const playlists = await Playlist.find({ owner: req.user.userId })
      .sort({ updatedAt: -1 })
      .populate("songs");
    res.json(playlists);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch playlists" });
  }
};

// Public read-only featured playlists
const getFeaturedPlaylists = async (req, res) => {
  try {
    const playlists = await Playlist.find({ isFeatured: true })
      .sort({ createdAt: 1 })
      .populate("songs");
    res.json(playlists);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch featured playlists" });
  }
};

// Copy a featured playlist into the logged-in user's personal library
const clonePlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid playlist ID" });
    }
    const source = await Playlist.findOne({
      _id: id,
      $or: [{ isFeatured: true }, { owner: req.user.userId }]
    });
    if (!source) {
      return res.status(404).json({ message: "Playlist not found" });
    }
    const copy = await Playlist.create({
      name: source.name,
      description: source.description,
      songs: source.songs || [],
      owner: req.user.userId,
      isFeatured: false
    });
    const populated = await copy.populate("songs");
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: "Failed to copy playlist" });
  }
};

const updatePlaylist = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid playlist ID" });
    }
    const updateData = {};
    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) return res.status(400).json({ message: "Playlist name cannot be empty" });
      updateData.name = name;
    }
    if (req.body.description !== undefined) {
      updateData.description = String(req.body.description).trim();
    }
    if (Array.isArray(req.body.songs)) {
      updateData.songs = req.body.songs.filter((id) => mongoose.isValidObjectId(id));
    }

    const updatedPlaylist = await Playlist.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.userId },
      updateData,
      { new: true }
    ).populate("songs");

    if (!updatedPlaylist) {
      return res.status(404).json({ message: "Playlist not found or access denied" });
    }

    res.json(updatedPlaylist);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to update playlist" });
  }
};

const deletePlaylist = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid playlist ID" });
    }
    const deleted = await Playlist.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.userId
    });
    if (!deleted) {
      return res.status(404).json({ message: "Playlist not found or access denied" });
    }
    res.json({ message: "Playlist Deleted Successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete playlist" });
  }
};

const addSongToPlaylist = async (req, res) => {
  try {
    const { id } = req.params;
    const { songId } = req.body;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(songId)) {
      return res.status(400).json({ message: "Invalid playlist or song ID" });
    }
    const song = await Song.findById(songId);
    if (!song) {
      return res.status(404).json({ message: "Song not found" });
    }
    const updated = await Playlist.findOneAndUpdate(
      { _id: id, owner: req.user.userId },
      { $addToSet: { songs: songId } },
      { new: true }
    ).populate("songs");
    if (!updated) {
      return res.status(404).json({ message: "Playlist not found or access denied" });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Failed to add song to playlist" });
  }
};

const removeSongFromPlaylist = async (req, res) => {
  try {
    const { id, songId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(songId)) {
      return res.status(400).json({ message: "Invalid playlist or song ID" });
    }
    const updated = await Playlist.findOneAndUpdate(
      { _id: id, owner: req.user.userId },
      { $pull: { songs: songId } },
      { new: true }
    ).populate("songs");
    if (!updated) {
      return res.status(404).json({ message: "Playlist not found or access denied" });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Failed to remove song from playlist" });
  }
};

module.exports = {
  createPlaylist,
  getPlaylists,
  getFeaturedPlaylists,
  clonePlaylist,
  updatePlaylist,
  deletePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist
};
