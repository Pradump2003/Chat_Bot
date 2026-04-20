import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, ".env") });

import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import connectDB from "./config/database.js";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 5000;

// ✅ Verify Groq Key on startup
console.log("=".repeat(50));
console.log("🚀 Starting Chatbot Server...");
console.log("🤖 AI Provider: Groq (Free)");
console.log("📦 Model: llama-3.3-70b-versatile");
console.log(
  "🔑 Groq Key:",
  process.env.GROQ_API_KEY
    ? `✅ ${process.env.GROQ_API_KEY.substring(0, 15)}...`
    : "❌ NOT FOUND",
);
console.log("=".repeat(50));

// Connect MongoDB
connectDB();

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: "Too many requests, please try again later.",
});

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", limiter);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api", chatRoutes);

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    aiProvider: "Groq",
    model: "llama-3.3-70b-versatile",
    groqKey: process.env.GROQ_API_KEY ? "✅ Loaded" : "❌ Missing",
  });
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n✅ Server running on: http://localhost:${PORT}`);
  console.log(`✅ Health check: http://localhost:${PORT}/health\n`);
});
