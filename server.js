// require("dotenv").config();

// // If .env fails, use these hardcoded values as fallback
// const MONGODB_URI =
//   process.env.MONGODB_URI ||
//   "mongodb+srv://shorinwaafolabi_db_user:kFH0G4yXGpRLgk3J@iv-generator.vzt9id7.mongodb.net/wedding_iv";
// const JWT_SECRET =
//   process.env.JWT_SECRET || "16cd8b7401d54cac7d6bafdcd32fefd345ac731b";
// const PORT = process.env.PORT || 5000;
// const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

// console.log("🔧 Configuration:");
// console.log("MongoDB URI:", MONGODB_URI ? "Loaded" : "Using fallback");
// console.log("JWT Secret:", JWT_SECRET ? "Loaded" : "Using fallback");
// console.log("Port:", PORT);
// console.log("Client URL:", CLIENT_URL);

// const express = require("express");
// const jwt = require("jsonwebtoken");
// const bcrypt = require("bcryptjs");
// const cors = require("cors");
// const cookieParser = require("cookie-parser");
// const mongoose = require("mongoose");

// const app = express();

// // MongoDB connection
// mongoose
//   .connect(MONGODB_URI, {
//     useNewUrlParser: true,
//     useUnifiedTopology: true,
//   })
//   .then(() => console.log("✅ Connected to MongoDB"))
//   .catch((err) => {
//     console.error("❌ MongoDB connection error:", err);
//     process.exit(1);
//   });

// // User Schema
// const userSchema = new mongoose.Schema({
//   username: { type: String, required: true, unique: true },
//   password: { type: String, required: true },
//   role: { type: String, default: "user" },
//   isActive: { type: Boolean, default: true },
//   createdAt: { type: Date, default: Date.now },
// });

// const User = mongoose.model("User", userSchema);

// // Invitation Schema
// const invitationSchema = new mongoose.Schema({
//   guestName: { type: String, required: true },
//   createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
//   createdAt: { type: Date, default: Date.now },
// });

// const Invitation = mongoose.model("Invitation", invitationSchema);

// // Check if registration should be allowed
// const canRegister = async () => {
//   const userCount = await User.countDocuments();
//   return userCount < 2; // Allow only 2 users total
// };

// // Middleware
// app.use(express.json());
// app.use(cookieParser());
// app.use(
//   cors({
//     origin: CLIENT_URL,
//     credentials: true,
//   })
// );

// // Auth routes
// app.post("/auth/register", async (req, res) => {
//   const { username, password } = req.body;

//   if (!username || !password) {
//     return res.status(400).json({ msg: "Username and password required" });
//   }

//   if (password.length < 6) {
//     return res
//       .status(400)
//       .json({ msg: "Password must be at least 6 characters" });
//   }

//   try {
//     // Check if we can register more users
//     const registrationAllowed = await canRegister();
//     if (!registrationAllowed) {
//       return res.status(403).json({
//         msg: "Maximum user limit reached. Registration is closed.",
//       });
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);

//     // First user becomes admin, second becomes user
//     const userCount = await User.countDocuments();
//     const role = userCount === 0 ? "admin" : "user";

//     const user = new User({
//       username,
//       password: hashedPassword,
//       role,
//     });

//     await user.save();

//     res.json({
//       msg: "Registration successful!",
//       user: { id: user._id, username: user.username, role: user.role },
//     });
//   } catch (err) {
//     if (err.code === 11000) {
//       return res.status(400).json({ msg: "Username already exists" });
//     }
//     res.status(500).json({ msg: "Server error" });
//   }
// });

// // Check registration status
// app.get("/auth/registration-status", async (req, res) => {
//   try {
//     const registrationAllowed = await canRegister();
//     res.json({ registrationAllowed });
//   } catch (err) {
//     res.status(500).json({ msg: "Server error" });
//   }
// });

// app.post("/auth/login", async (req, res) => {
//   const { username, password } = req.body;

//   if (!username || !password) {
//     return res.status(400).json({ msg: "Username and password required" });
//   }

//   try {
//     const user = await User.findOne({ username });

//     if (!user) {
//       return res.status(400).json({ msg: "User not found" });
//     }

//     const isMatch = await bcrypt.compare(password, user.password);
//     if (!isMatch) {
//       return res.status(400).json({ msg: "Incorrect password" });
//     }

//     const token = jwt.sign(
//       {
//         id: user._id,
//         username: user.username,
//         role: user.role,
//       },
//       JWT_SECRET,
//       {
//         expiresIn: "7d",
//       }
//     );

//     res
//       .cookie("token", token, {
//         httpOnly: true,
//         secure: false,
//         sameSite: "lax",
//         maxAge: 7 * 24 * 60 * 60 * 1000,
//       })
//       .json({
//         msg: "Logged in successfully",
//         user: { id: user._id, username: user.username, role: user.role },
//       });
//   } catch (err) {
//     console.error("Login error:", err);
//     res.status(500).json({ msg: "Server error" });
//   }
// });

// app.get("/auth/me", async (req, res) => {
//   const token = req.cookies.token;
//   if (!token) return res.json({ loggedIn: false });

//   try {
//     const decoded = jwt.verify(token, JWT_SECRET);

//     const user = await User.findOne({
//       _id: decoded.id,
//       isActive: true,
//     }).select("username role");

//     if (!user) {
//       return res.json({ loggedIn: false });
//     }

//     res.json({ loggedIn: true, user });
//   } catch (e) {
//     res.json({ loggedIn: false });
//   }
// });

// app.post("/auth/logout", (req, res) => {
//   res.clearCookie("token").json({ msg: "Logged out successfully" });
// });

// // Invitation routes
// app.post("/api/invitations", async (req, res) => {
//   const token = req.cookies.token;
//   if (!token) return res.status(401).json({ msg: "Not authenticated" });

//   try {
//     const decoded = jwt.verify(token, JWT_SECRET);
//     const { guestName } = req.body;

//     if (!guestName) {
//       return res.status(400).json({ msg: "Guest name is required" });
//     }

//     const invitation = new Invitation({
//       guestName,
//       createdBy: decoded.id,
//     });

//     await invitation.save();

//     // Populate creator info
//     await invitation.populate("createdBy", "username");

//     res.json({
//       msg: "Invitation created successfully",
//       invitation,
//     });
//   } catch (e) {
//     res.status(401).json({ msg: "Invalid token" });
//   }
// });

// app.get("/api/invitations", async (req, res) => {
//   const token = req.cookies.token;
//   if (!token) return res.status(401).json({ msg: "Not authenticated" });

//   try {
//     const decoded = jwt.verify(token, JWT_SECRET);

//     let query = Invitation.find().populate("createdBy", "username");

//     // If user is not admin, only show their own invitations
//     if (decoded.role !== "admin") {
//       query = query.where("createdBy").equals(decoded.id);
//     }

//     query = query.sort({ createdAt: -1 });

//     const invitations = await query.exec();

//     res.json({ invitations });
//   } catch (e) {
//     res.status(401).json({ msg: "Invalid token" });
//   }
// });

// // Test route
// app.get("/", (req, res) => {
//   res.json({
//     message: "Wedding Invitation Backend is working",
//     timestamp: new Date().toISOString(),
//   });
// });

// app.listen(PORT, () => {
//   console.log(`🚀 Server running on port ${PORT}`);
//   console.log(`🌐 Client URL: ${CLIENT_URL}`);
// });

require("dotenv").config();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const app = express();

// Environment variables
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://shorinwaafolabi_db_user:kFH0G4yXGpRLgk3J@iv-generator.vzt9id7.mongodb.net/wedding_iv";
const JWT_SECRET =
  process.env.JWT_SECRET || "16cd8b7401d54cac7d6bafdcd32fefd345ac731b";
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

console.log("🔧 Configuration loaded:");
console.log("Port:", PORT);
console.log("Client URL:", CLIENT_URL);
console.log("MongoDB URI: Loaded successfully");

// MongoDB connection - FIXED: Remove deprecated options
mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, default: "user" },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

// Invitation Schema
const invitationSchema = new mongoose.Schema({
  guestName: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);
const Invitation = mongoose.model("Invitation", invitationSchema);

// Check if registration should be allowed
const canRegister = async () => {
  const userCount = await User.countDocuments();
  return userCount < 2; // Allow only 2 users total
};

// Initialize default users (optional - if you want pre-created users)
const initializeUsers = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log("No users found. Registration is open for first 2 users.");
    }
  } catch (error) {
    console.error("Error checking users:", error);
  }
};

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

// Auth routes
app.post("/auth/register", async (req, res) => {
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
app.get("/auth/registration-status", async (req, res) => {
  try {
    const registrationAllowed = await canRegister();
    res.json({ registrationAllowed });
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

app.post("/auth/login", async (req, res) => {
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

app.get("/auth/me", async (req, res) => {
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

app.post("/auth/logout", (req, res) => {
  res.clearCookie("token").json({ msg: "Logged out successfully" });
});

// Invitation routes
app.post("/api/invitations", async (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ msg: "Not authenticated" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const { guestName } = req.body;

    if (!guestName) {
      return res.status(400).json({ msg: "Guest name is required" });
    }

    const invitation = new Invitation({
      guestName,
      createdBy: decoded.id,
    });

    await invitation.save();

    res.json({
      msg: "Invitation created successfully",
      invitation,
    });
  } catch (e) {
    res.status(401).json({ msg: "Invalid token" });
  }
});

app.get("/api/invitations", async (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ msg: "Not authenticated" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    let query = Invitation.find();

    // If user is not admin, only show their own invitations
    if (decoded.role !== "admin") {
      query = query.where("createdBy").equals(decoded.id);
    }

    query = query.sort({ createdAt: -1 });

    const invitations = await query.exec();

    res.json({ invitations });
  } catch (e) {
    res.status(401).json({ msg: "Invalid token" });
  }
});

// Test route
app.get("/", (req, res) => {
  res.json({
    message: "Wedding Invitation Backend is working",
    timestamp: new Date().toISOString(),
  });
});

// Initialize and start server
const startServer = async () => {
  await initializeUsers();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 Client URL: ${CLIENT_URL}`);
    console.log(`📝 Registration: Open for first 2 users`);
  });
};

startServer();
