const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const bcrypt = require("bcryptjs");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./db");
const User = require("./models/User");
const quizResultsRoute = require("./routes/quizResults");
const path = require("path");
const nodemailer = require("nodemailer");

dotenv.config({ path: path.resolve(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 5000;

// Connect DB
connectDB();

// Middleware
app.use(express.json());
// app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(cors({ origin: "http://localhost:5174", credentials: true }));


app.use(
  session({
    secret: process.env.SESSION_SECRET || "fallbackSecret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGO_URI, collectionName: "sessions" }),
    cookie: { secure: false, httpOnly: true, maxAge: 1000 * 60 * 60 },
  })
);

// Signup
app.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: "All fields required" });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "User already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashed });

    req.session.user = { _id: user._id, email: user.email, username: user.username };
    res.status(201).json({ message: "User registered", user: req.session.user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: "Invalid credentials" });

    req.session.user = { _id: user._id, email: user.email, username: user.username };
    res.json({ message: "Login successful", user: req.session.user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth middleware for protected routes
const isAuth = (req, res, next) => {
  if (req.session?.user?._id) return next();
  return res.status(401).json({ message: "Unauthorized" });
};
// Root route for testing
app.get("/", (req, res) => {
  res.status(200).send("API Running");
});

// Quiz results routes (protected)
app.use("/api/quiz-results", isAuth, quizResultsRoute);

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASS,
  },
});

app.post("/contact", async (req, res) => {
  const { name, email, message } = req.body;

  try {
    await transporter.sendMail({
      from: email,
      to: process.env.EMAIL,
      subject: "Quiz App Contact Message",
      text: `
Name: ${name}
Email: ${email}
Message: ${message}
      `,
    });

    res.json({ message: "Email sent successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Email failed" });
  }
});

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));


module.exports = app;
