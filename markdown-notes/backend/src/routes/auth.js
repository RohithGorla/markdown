const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db/database");

const router = express.Router();

// ── Helper: generate JWT ────────────────────────────────────────────────────
const signToken = (user) =>
  jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

// ── POST /api/auth/signup ───────────────────────────────────────────────────
router.post("/signup", async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: "All fields are required." });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ error: "Password must be at least 6 characters." });
  }

  try {
    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ? OR username = ?")
      .get(email, username);

    if (existingUser) {
      return res
        .status(409)
        .json({ error: "Email or username already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const result = db
      .prepare(
        "INSERT INTO users (username, email, password) VALUES (?, ?, ?)"
      )
      .run(username, email, hashedPassword);

    const newUser = db
      .prepare("SELECT id, username, email FROM users WHERE id = ?")
      .get(result.lastInsertRowid);

    const token = signToken(newUser);

    res.status(201).json({
      message: "Account created successfully.",
      token,
      user: newUser,
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

// ── POST /api/auth/login ────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const user = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email);

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const safeUser = { id: user.id, username: user.username, email: user.email };
    const token = signToken(safeUser);

    res.json({
      message: "Logged in successfully.",
      token,
      user: safeUser,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
});

// ── GET /api/auth/me ────────────────────────────────────────────────────────
const authMiddleware = require("../middleware/auth");

router.get("/me", authMiddleware, (req, res) => {
  const user = db
    .prepare("SELECT id, username, email, created_at FROM users WHERE id = ?")
    .get(req.user.id);

  if (!user) return res.status(404).json({ error: "User not found." });
  res.json({ user });
});

module.exports = router;
