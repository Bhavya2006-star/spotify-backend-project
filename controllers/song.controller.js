const mongoose = require("mongoose");
const Song = require("../models/song.model");
const Playlist = require("../models/playlist.model");
const User = require("../models/user.model");

const pickSongFields = (body = {}) => {
  const fields = {};
  if (body.title !== undefined) fields.title = String(body.title).trim();
  if (body.artist !== undefined) fields.artist = String(body.artist).trim();
  if (body.album !== undefined) fields.album = String(body.album).trim() || "Single";
  if (body.duration !== undefined) fields.duration = Math.max(0, Number(body.duration) || 0);
  if (body.genre !== undefined) fields.genre = String(body.genre).trim();
  if (body.coverUrl !== undefined) fields.coverUrl = String(body.coverUrl).trim();
  if (body.audioUrl !== undefined) fields.audioUrl = String(body.audioUrl).trim();
  return fields;
};

// Create Song
const createSong = async (req, res) => {
  try {
    const data = pickSongFields(req.body);
    if (!data.title || !data.artist) {
      return res.status(400).json({ message: "Title and artist are required" });
    }
    const song = await Song.create(data);
    res.status(201).json(song);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to create song" });
  }
};

// Get All Songs
const getSongs = async (req, res) => {
  try {
    const songs = await Song.find().sort({ createdAt: -1 });
    res.json(songs);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch songs" });
  }
};

// Update Song
const updateSong = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid song ID" });
    }
    const data = pickSongFields(req.body);
    const updatedSong = await Song.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    );
    if (!updatedSong) {
      return res.status(404).json({ message: "Song not found" });
    }
    res.json(updatedSong);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to update song" });
  }
};

// Delete Song
const deleteSong = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid song ID" });
    }
    const deleted = await Song.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Song not found" });
    }
    await Promise.all([
      Playlist.updateMany(
        { songs: req.params.id },
        { $pull: { songs: req.params.id } }
      ),
      User.updateMany(
        { likedSongs: req.params.id },
        { $pull: { likedSongs: req.params.id } }
      )
    ]);
    res.json({
      message: "Song Deleted Successfully"
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete song" });
  }
};

module.exports = {
  createSong,
  getSongs,
  updateSong,
  deleteSong
};
