const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const router = express.Router();

// Environment variables
const JWT_SECRET =
  process.env.JWT_SECRET || "16cd8b7401d54cac7d6bafdcd32fefd345ac731b";

// Import models (you'll need to create these)
const User = require("../models/User");

// Check if registration should be allowed
const canRegister = async () => {
  const userCount = await User.countDocuments();
  return userCount < 2; // Allow only 2 users total
};

// Auth routes
router.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ msg: "Username and password required" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ msg: "Password must be at least 6 characters" });
  }

  try {
    // Check if we can register more users
    const registrationAllowed = await canRegister();
    if (!registrationAllowed) {
      return res.status(403).json({
        msg: "Maximum user limit reached. Registration is closed.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // First user becomes admin, second becomes user
    const userCount = await User.countDocuments();
    const role = userCount === 0 ? "admin" : "user";

    const user = new User({
      username,
      password: hashedPassword,
      role,
    });

    await user.save();

    res.json({
      msg: "Registration successful!",
      user: { id: user._id, username: user.username, role: user.role },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ msg: "Username already exists" });
    }
    res.status(500).json({ msg: "Server error" });
  }
});

// Check registration status
router.get("/registration-status", async (req, res) => {
  try {
    const registrationAllowed = await canRegister();
    res.json({ registrationAllowed });
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ msg: "Username and password required" });
  }

  try {
    const user = await User.findOne({ username });

    if (!user) {
      return res.status(400).json({ msg: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Incorrect password" });
    }

    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    res
      .cookie("token", token, {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      .json({
        msg: "Logged in successfully",
        user: { id: user._id, username: user.username, role: user.role },
      });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

router.get("/me", async (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.json({ loggedIn: false });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findOne({
      _id: decoded.id,
      isActive: true,
    }).select("username role");

    if (!user) {
      return res.json({ loggedIn: false });
    }

    res.json({ loggedIn: true, user });
  } catch (e) {
    res.json({ loggedIn: false });
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie("token").json({ msg: "Logged out successfully" });
});

module.exports = router;
