const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");

const app = express();
const PORT = 5000;

// ===== Middleware =====
app.use(cors());
app.use(bodyParser.json());

// ===== MongoDB Connection =====
const MONGO_URI =
  "mongodb+srv://clearandconnect:apxgp2025@clusterdb.rrzoqml.mongodb.net/recycleDB?retryWrites=true&w=majority&appName=ClusterDB";

mongoose
  .connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("✅ MongoDB connected to recycleDB"))
  .catch((err) => console.log("❌ MongoDB connection error:", err));

// ===== Schema =====
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  phone: String,
  greenPoints: { type: Number, default: 0 },
  history: [
    {
      material: String,
      kg: Number,
      points: Number,
      date: { type: Date, default: Date.now },
    },
  ],
});
const User = mongoose.model("User", userSchema);

// ===== Serve Frontend =====
const frontendPath = path.join(__dirname, "frontend");
app.use(express.static(frontendPath));

// Routes for frontend pages
app.get("/", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});
app.get("/profile.html", (req, res) => {
  res.sendFile(path.join(frontendPath, "profile.html"));
});
app.get("/calculate.html", (req, res) => {
  res.sendFile(path.join(frontendPath, "calculator.html"));
});

// ===== API Routes =====

// Save or update profile (signup/login)
app.post("/api/profile", async (req, res) => {
  const { name, email, phone } = req.body;
  try {
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({ name, email, phone });
      await user.save();
    } else {
      user.name = name;
      user.phone = phone;
      await user.save();
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err });
  }
});

// Get user profile by email
app.get("/api/profile/:email", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Calculate and update Green Points
app.post("/api/calculate", async (req, res) => {
  const { email, plastic, paper, metal, glass, ewaste } = req.body;

  let points = 0;
  points += (plastic || 0) * 10;
  points += (paper || 0) * 10;
  points += Math.floor((metal || 0) / 5) * 10;
  points += Math.floor((glass || 0) / 5) * 10;
  points += Math.floor((ewaste || 0) / 10) * 10;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    user.greenPoints += points;
    user.history.push({
      material: "Mixed",
      kg:
        (plastic || 0) +
        (paper || 0) +
        (metal || 0) +
        (glass || 0) +
        (ewaste || 0),
      points,
    });
    await user.save();

    res.json({ success: true, totalPoints: user.greenPoints, earned: points });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err });
  }
});

// ===== Start server =====
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
