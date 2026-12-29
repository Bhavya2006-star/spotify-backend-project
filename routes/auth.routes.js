const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth.middleware");

const {
  register,
  login,
  logout,
  getMe,
  getLikes,
  toggleLike
} = require("../controllers/auth.controller");

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authMiddleware, getMe);
router.get("/likes", authMiddleware, getLikes);
router.post("/likes/:songId", authMiddleware, toggleLike);

module.exports = router;
