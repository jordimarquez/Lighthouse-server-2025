// Import required packages
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import createTables from "./config/init.js";
import userRoutes from "./routes/users.js";
import postRoutes from "./routes/posts.js";

// Load environment variables from .env file
dotenv.config();

// Initialize Express application
const app = express();
// Create HTTP server and integrate Socket.io for real-time communication
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Configure this to your frontend URL in production
    methods: ["GET", "POST"],
  },
});
const PORT = process.env.PORT || 3000;

// Initialize database and create tables if they don't exist
await createTables();

// Middleware setup
// Helmet: Adds security headers to protect against common vulnerabilities
app.use(helmet());

// CORS: Enable Cross-Origin Resource Sharing for frontend communication
app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

// Rate limiting: Prevent abuse by limiting requests per IP
// Allows 100 requests per 15 minutes per IP address
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes in milliseconds
  max: 100, // Maximum 100 requests per windowMs
});
app.use(limiter);

// In-memory store for active users
const activeUsers = new Map();

// Socket.io connection handling
io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Handle user joining
  socket.on("user-join", (userData) => {
    activeUsers.set(socket.id, {
      socketId: socket.id,
      username: userData.username || "Anonymous",
      joinedAt: new Date(),
    });

    // Broadcast updated user list to all connected clients
    io.emit("users-update", Array.from(activeUsers.values()));
    console.log(`Active users: ${activeUsers.size}`);
  });

  // Handle user disconnection
  socket.on("disconnect", () => {
    activeUsers.delete(socket.id);
    io.emit("users-update", Array.from(activeUsers.values()));
    console.log(`User disconnected: ${socket.id}`);
    console.log(`Active users: ${activeUsers.size}`);
  });
});

// Routes
// Health check endpoint
app.get("/", (req, res) => {
  res.json({ message: "API is running!" });
});

// User management routes (register, login, profile, etc.)
app.use("/api/users", userRoutes);

// Post management routes (create, read, update, delete posts)
app.use("/api/posts", postRoutes);

// Start the server and listen for incoming requests
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
