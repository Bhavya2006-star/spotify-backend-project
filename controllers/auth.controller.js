const mongoose = require("mongoose");
const User = require("../models/user.model");
const Song = require("../models/song.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

const sanitizeUser = (user) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  likedSongs: Array.isArray(user.likedSongs)
    ? user.likedSongs.map((s) => (typeof s === "object" && s._id ? s._id : s))
    : []
});

const register = async (req, res) => {
  try {
    const username = (req.body.username || "").trim();
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Username, email, and password are required"
      });
    }

    if (username.length < 3) {
      return res.status(400).json({
        message: "Username must be at least 3 characters"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const userExists =
      (await User.findOne({ email })) ||
      (await User.findOne({ username }));

    if (userExists) {
      return res.status(400).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
      likedSongs: []
    });

    const token = jwt.sign(
      { userId: newUser._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, COOKIE_OPTIONS);

    res.status(201).json({
      message: "Registration Successful",
      user: sanitizeUser(newUser)
    });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(400).json({ message: "User already exists" });
    }
    res.status(500).json({ message: "Failed to register user" });
  }
};

const login = async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "User not found"
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid password"
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, COOKIE_OPTIONS);

    res.status(200).json({
      message: "Login Successful",
      user: sanitizeUser(user)
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to login" });
  }
};

const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  });
  res.status(200).json({ message: "Logout Successful" });
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

const getLikes = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select("likedSongs")
      .populate("likedSongs");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user.likedSongs || []);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch liked songs" });
  }
};

const toggleLike = async (req, res) => {
  try {
    const { songId } = req.params;
    if (!mongoose.isValidObjectId(songId)) {
      return res.status(400).json({ message: "Invalid song ID" });
    }
    const song = await Song.findById(songId);
    if (!song) {
      return res.status(404).json({ message: "Song not found" });
    }
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const exists = (user.likedSongs || []).some((id) => id.toString() === songId);
    if (exists) {
      user.likedSongs = user.likedSongs.filter((id) => id.toString() !== songId);
    } else {
      user.likedSongs.push(songId);
    }
    await user.save();

    res.json({
      liked: !exists,
      likedSongs: user.likedSongs.map((id) => id.toString())
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update liked songs" });
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  getLikes,
  toggleLike
};
