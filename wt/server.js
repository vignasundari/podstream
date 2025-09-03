const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bodyParser = require("body-parser");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
require("dotenv").config();
const OpenAI = require("openai");

const app = express();
app.use(cors());
app.use(bodyParser.json());

/* ==============================
   🔑 OpenAI setup
================================ */
if (!process.env.OPENAI_API_KEY) {
  console.warn("⚠️ OPENAI_API_KEY not set — AI summary route will fail if used.");
}
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/* ==============================
   📦 Database Connection
================================ */
mongoose.connect("mongodb://localhost:27017/PodStream", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("✅ MongoDB connected to PodStream"))
.catch((err) => console.error("❌ MongoDB connection error:", err));

/* ==============================
   📑 Schemas & Models
================================ */
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, default: "listener" },
});
const User = mongoose.model("User", userSchema);

const episodeSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  genre:       { type: String, required: true },
  description: { type: String },
  audio:       { type: String, required: true },
  thumbnail:   { type: String },
  creator:     { type: String, required: true },
}, { timestamps: true });
const Episode = mongoose.model("Episode", episodeSchema);

const playlistSchema = new mongoose.Schema({
  name: { type: String, required: true },
  episodes: [{ type: mongoose.Schema.Types.ObjectId, ref: "Episode" }],
});
const Playlist = mongoose.model("Playlist", playlistSchema);

/* ==============================
   🔧 Helpers
================================ */
const toPublicPath = (p) => p ? "/" + p.replace(/^\/+/, "") : "";
const toFsPath = (publicPath) => path.join(__dirname, publicPath.replace(/^\/+/, ""));

/* ==============================
   📂 Multer (Uploads)
================================ */
["uploads", "uploads/audio", "uploads/thumbnails"].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "audio") cb(null, "uploads/audio/");
    else if (file.fieldname === "thumbnail") cb(null, "uploads/thumbnails/");
    else cb(null, "uploads/");
  },
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "_")),
});
const upload = multer({ storage });

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* ==============================
   👥 Auth Routes
================================ */
app.post("/signup", async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    const exists = await User.findOne({ $or: [{ username }, { email }] });
    if (exists) return res.json({ success: false, message: "User already exists!" });

    const newUser = new User({ username, email, password, role });
    await newUser.save();
    res.json({ success: true, message: "User registered successfully!" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username, password });
    if (!user) return res.json({ success: false, message: "Invalid credentials" });

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ==============================
   🎙 Episode Routes
================================ */

// Upload Episode
app.post("/episodes/upload", upload.fields([{ name: "audio" }, { name: "thumbnail" }]), async (req, res) => {
  try {
    const { title, genre, description, creator } = req.body;
    if (!req.files["audio"]) {
      return res.status(400).json({ success: false, message: "Audio file is required" });
    }

    const audioPath = toPublicPath(req.files["audio"][0].path);
    const thumbnailPath = req.files["thumbnail"] ? toPublicPath(req.files["thumbnail"][0].path) : "";

    const newEpisode = new Episode({
      title,
      genre,
      description,
      audio: audioPath,
      thumbnail: thumbnailPath,
      creator // already string username
    });
    await newEpisode.save();
    res.json({ success: true, message: "Episode uploaded successfully", episode: newEpisode });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all episodes (global)
app.get("/episodes", async (req, res) => {
  try {
    const episodes = await Episode.find().sort({ createdAt: -1 });
    res.json(episodes);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get episodes by creator username
app.get("/episodes/creator/:username", async (req, res) => {
  try {
    const episodes = await Episode.find({ creator: req.params.username })
      .sort({ createdAt: -1 });
    res.json(episodes);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Sort episodes by creator username (only createdAt now)
app.get("/episodes/creator/:username/sort/:type", async (req, res) => {
  try {
    const { username, type } = req.params;
    if (type !== "createdAt") {
      return res.status(400).json({ success: false, message: "Invalid sort type (only createdAt supported)" });
    }
    const episodes = await Episode.find({ creator: username }).sort({ createdAt: -1 });
    res.json(episodes);
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to sort creator episodes" });
  }
});

/* ==============================
   🌐 Frontend APIs
================================ */
app.get("/api/podcasts", async (req, res) => {
  try {
    const episodes = await Episode.find();
    const grouped = episodes.reduce((acc, ep) => {
      if (!acc[ep.genre]) acc[ep.genre] = [];
      acc[ep.genre].push({
        _id: ep._id,
        title: ep.title,
        genre: ep.genre,
        thumbnail: ep.thumbnail,
        audio: ep.audio,
        creator: ep.creator || "Unknown", // already stored username
      });
      return acc;
    }, {});
    const categories = Object.keys(grouped).map((genre) => ({ name: genre, podcasts: grouped[genre] }));
    res.json(categories);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ==============================
   🤖 AI Summary
================================ */
app.get("/api/summary/:id", async (req, res) => {
  try {
    const ep = await Episode.findById(req.params.id);
    if (!ep) return res.status(404).json({ success: false, message: "Episode not found" });

    const prompt = `Write a concise, engaging summary for this podcast episode:
    Title: ${ep.title}
    Genre: ${ep.genre}
    Uploaded by: ${ep.creator || "Unknown"}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are a helpful assistant that summarizes podcast episodes." },
        { role: "user", content: prompt },
      ],
      max_tokens: 150,
    });

    const summary = response.choices?.[0]?.message?.content || "";
    res.json({ success: true, summary });
  } catch (err) {
    res.status(500).json({ success: false, message: "AI error: " + err.message });
  }
});

/* ==============================
   🚀 Start Server
================================ */
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
