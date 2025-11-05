# Express Node Server + MySQL Setup Guide

## Step 0: setup youor computer

Install Homebrew

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Install NVM

```bash
brew install nvm
```

Install Node 24

```bash
nvm install 24
```

Install MySQL

```bash
brew install mysql
```

Activate Mysql

```bash
brew service start mysql
```

## Step 1: Initialize Project

```bash
mkdir express-api-test
cd express-api-test
npm init -y
```

## Step 2: Configure ES6 Modules

Add to `package.json`:

```json
{
  "type": "module"
}
```

## Step 3: Install Dependencies

```bash
npm install express mysql2 bcrypt jsonwebtoken dotenv cors helmet express-rate-limit zod
npm install --save-dev nodemon
```

### Dependencies Explained

**Production Dependencies:**

- **express**: Fast, minimalist web framework for Node.js to build APIs and web applications
- **mysql2**: MySQL client for Node.js with focus on performance and support for Promises
- **bcrypt**: Library to hash passwords securely using bcrypt algorithm
- **jsonwebtoken**: Implementation of JSON Web Tokens (JWT) for authentication
- **dotenv**: Loads environment variables from .env file into process.env
- **cors**: Middleware to enable Cross-Origin Resource Sharing (CORS)
- **helmet**: Secures Express apps by setting various HTTP headers
- **express-rate-limit**: Middleware to limit repeated requests to APIs and/or endpoints
- **zod**: TypeScript-first schema validation library with static type inference

**Development Dependencies:**

- **nodemon**: Automatically restarts the server when file changes are detected during development

## Step 4: Create Project Structure

```
express-api-test/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   └── init.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── users.js
│   │   └── posts.js
│   └── server.js
├── .env
└── package.json
```

## Step 5: Configure Environment Variables

Create `.env` file:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=mydatabase
JWT_SECRET=your-secret-key-here
```

## Step 6: Setup Database Connection

Create `src/config/database.js`:

```javascript
import mysql from "mysql2";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

export default pool.promise();
```

## Step 7: Create Database Initialization with Mock Data

Create `src/config/mockData.js`:

```javascript
export const mockUsers = [
  {
    username: "johndoe",
    email: "john@example.com",
    password: "password123",
  },
  {
    username: "janedoe",
    email: "jane@example.com",
    password: "password456",
  },
];

export const mockPosts = [
  {
    title: "Getting Started with Node.js",
    content:
      "Node.js is a powerful JavaScript runtime built on Chrome's V8 engine. It allows developers to build scalable network applications.",
    user_id: 1,
  },
  {
    title: "Understanding Express Framework",
    content:
      "Express is a minimal and flexible Node.js web application framework that provides a robust set of features for web and mobile applications.",
    user_id: 1,
  },
  {
    title: "MySQL Best Practices",
    content:
      "When working with MySQL, it's important to follow best practices such as using prepared statements, indexing properly, and normalizing your data.",
    user_id: 2,
  },
  {
    title: "REST API Design Principles",
    content:
      "RESTful APIs should be stateless, cacheable, and follow standard HTTP methods. Proper resource naming and status codes are essential.",
    user_id: 2,
  },
  {
    title: "JWT Authentication Explained",
    content:
      "JSON Web Tokens provide a secure way to transmit information between parties. They consist of three parts: header, payload, and signature.",
    user_id: 1,
  },
];
```

Create `src/config/init.js`:

```javascript
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { mockUsers, mockPosts } from "./mockData.js";

dotenv.config();

const createTables = async () => {
  // Create a connection without specifying a database
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });

  try {
    // Create database if it doesn't exist
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``
    );
    console.log("✓ Database ready");

    // Use the database
    await connection.query(`USE \`${process.env.DB_NAME}\``);

    // Create users table
    await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
    console.log("✓ Users table ready");

    // Create posts table
    await connection.query(`
            CREATE TABLE IF NOT EXISTS posts (
                id INT PRIMARY KEY AUTO_INCREMENT,
                title VARCHAR(255) NOT NULL,
                content TEXT NOT NULL,
                user_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);
    console.log("✓ Posts table ready");

    // Check if users table is empty
    const [userRows] = await connection.query(
      "SELECT COUNT(*) as count FROM users"
    );
    if (userRows[0].count === 0) {
      console.log("📝 Populating users with mock data...");
      for (const user of mockUsers) {
        const hashedPassword = await bcrypt.hash(user.password, 10);
        await connection.query(
          "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
          [user.username, user.email, hashedPassword]
        );
      }
      console.log("✓ Mock users created");
    }

    // Check if posts table is empty
    const [postRows] = await connection.query(
      "SELECT COUNT(*) as count FROM posts"
    );
    if (postRows[0].count === 0) {
      console.log("📝 Populating posts with mock data...");
      for (const post of mockPosts) {
        await connection.query(
          "INSERT INTO posts (title, content, user_id) VALUES (?, ?, ?)",
          [post.title, post.content, post.user_id]
        );
      }
      console.log("✓ Mock posts created");
    }

    console.log("Database initialization completed successfully");
  } catch (error) {
    console.error("Error initializing database:", error.message);
    throw error;
  } finally {
    // Close the connection
    await connection.end();
  }
};

export default createTables;
```

Create `src/config/database.js`:

```javascript
import mysql from "mysql2";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

export default pool.promise();
```

Create `src/config/init.js`:

```javascript
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const createTables = async () => {
  // Create a connection without specifying a database
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });

  try {
    // Create database if it doesn't exist
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``
    );
    console.log("✓ Database ready");

    // Use the database
    await connection.query(`USE \`${process.env.DB_NAME}\``);

    // Create users table
    await connection.query(`
                          CREATE TABLE IF NOT EXISTS users (
                                          id INT PRIMARY KEY AUTO_INCREMENT,
                                          username VARCHAR(50) UNIQUE NOT NULL,
                                          email VARCHAR(100) UNIQUE NOT NULL,
                                          password VARCHAR(255) NOT NULL,
                                          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                          )
                                `);
    console.log("✓ Users table ready");

    // Create posts table
    await connection.query(`
                          CREATE TABLE IF NOT EXISTS posts (
                                          id INT PRIMARY KEY AUTO_INCREMENT,
                                          title VARCHAR(255) NOT NULL,
                                          content TEXT NOT NULL,
                                          user_id INT NOT NULL,
                                          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                          )
                                `);
    console.log("✓ Posts table ready");

    console.log("Database initialization completed successfully");
  } catch (error) {
    console.error("Error initializing database:", error.message);
    throw error;
  } finally {
    // Close the connection
    await connection.end();
  }
};

export default createTables;
```

Create `src/config/init.js`:

```javascript
import db from "./database.js";

const createTables = async () => {
  try {
    // Create users table
    await db.query(`
                        CREATE TABLE IF NOT EXISTS users (
                                id INT PRIMARY KEY AUTO_INCREMENT,
                                username VARCHAR(50) UNIQUE NOT NULL,
                                email VARCHAR(100) UNIQUE NOT NULL,
                                password VARCHAR(255) NOT NULL,
                                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                        )
                `);
    console.log("✓ Users table ready");

    // Create posts table
    await db.query(`
                        CREATE TABLE IF NOT EXISTS posts (
                                id INT PRIMARY KEY AUTO_INCREMENT,
                                title VARCHAR(255) NOT NULL,
                                content TEXT NOT NULL,
                                user_id INT NOT NULL,
                                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                        )
                `);
    console.log("✓ Posts table ready");

    console.log("Database initialization completed successfully");
  } catch (error) {
    console.error("Error initializing database:", error.message);
    throw error;
  }
};

export default createTables;
```

## Step 8: Create Authentication Middleware

Create `src/middleware/auth.js`:

```javascript
import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid token" });
  }
};

export default authMiddleware;
```

## Step 9: Create User Routes

Create `src/routes/users.js`:

```javascript
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import db from "../config/database.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// Register user
router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      "INSERT INTO users (username, email, password) VALUES (?, ?, ?)",
      [username, email, hashedPassword]
    );

    res.status(201).json({ message: "User created", userId: result.insertId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login user
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    if (users.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user profile (protected)
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const [users] = await db.query(
      "SELECT id, username, email FROM users WHERE id = ?",
      [req.user.id]
    );
    res.json(users[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

## Step 10: Create Post Routes

Create `src/routes/posts.js`:

```javascript
import express from "express";
import db from "../config/database.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// Get all posts
router.get("/", async (req, res) => {
  try {
    const [posts] = await db.query(
      "SELECT * FROM posts ORDER BY created_at DESC"
    );
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single post
router.get("/:id", async (req, res) => {
  try {
    const [posts] = await db.query("SELECT * FROM posts WHERE id = ?", [
      req.params.id,
    ]);
    if (posts.length === 0) {
      return res.status(404).json({ error: "Post not found" });
    }
    res.json(posts[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create post (protected)
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { title, content } = req.body;
    const [result] = await db.query(
      "INSERT INTO posts (title, content, user_id) VALUES (?, ?, ?)",
      [title, content, req.user.id]
    );
    res.status(201).json({ message: "Post created", postId: result.insertId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update post (protected)
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { title, content } = req.body;
    const [result] = await db.query(
      "UPDATE posts SET title = ?, content = ? WHERE id = ? AND user_id = ?",
      [title, content, req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Post not found or unauthorized" });
    }

    res.json({ message: "Post updated" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete post (protected)
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM posts WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Post not found or unauthorized" });
    }

    res.json({ message: "Post deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

## Step 11: Create Express Server

Create `src/server.js`:

```javascript
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import createTables from "./config/init.js";
import userRoutes from "./routes/users.js";
import postRoutes from "./routes/posts.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database tables
await createTables();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
});
app.use(limiter);

// Routes
app.get("/", (req, res) => {
  res.json({ message: "API is running!" });
});

app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

## Step 12: Install and Configure Socket.io for Real-Time User Tracking

Install Socket.io:

```bash
npm install socket.io
```

Update `src/server.js` to integrate Socket.io:

1. After `import express from "express";`:

```javascript
import { createServer } from "http";
import { Server } from "socket.io";
```

2. After `const app = express();`:

```javascript
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", // Configure this to your frontend URL in production
    methods: ["GET", "POST"],
  },
});
```

3. After `app.use(limiter);`:

```javascript
// Track active users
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
```

### Client-Side Implementation with Vite + Vue

#### 1. In your Vite + Vue project:

```bash
npm install socket.io-client
```

#### 2. Create a composable for Socket.io (`src/composables/useSocket.js`):

```javascript
import { ref, onMounted, onUnmounted } from "vue";
import { io } from "socket.io-client";

export function useSocket() {
  const socket = ref(null);
  const activeUsers = ref([]);
  const isConnected = ref(false);

  const connectSocket = (username) => {
    socket.value = io("http://localhost:3000");

    socket.value.on("connect", () => {
      isConnected.value = true;
      console.log("Connected to server");

      // Join with user information
      socket.value.emit("user-join", { username });
    });

    socket.value.on("users-update", (users) => {
      activeUsers.value = users;
      console.log("Active users:", users);
    });

    socket.value.on("disconnect", () => {
      isConnected.value = false;
      console.log("Disconnected from server");
    });
  };

  const disconnectSocket = () => {
    if (socket.value) {
      socket.value.disconnect();
    }
  };

  onUnmounted(() => {
    disconnectSocket();
  });

  return {
    socket,
    activeUsers,
    isConnected,
    connectSocket,
    disconnectSocket,
  };
}
```

#### 3. Create an ActiveUsers component (`src/components/ActiveUsers.vue`):

```vue
<script setup>
import { onMounted } from "vue";
import { useSocket } from "../composables/useSocket";

const { activeUsers, isConnected, connectSocket } = useSocket();

onMounted(() => {
  // Replace with actual username from your auth state
  const username = "User" + Math.floor(Math.random() * 1000);
  connectSocket(username);
});
</script>

<template>
  <div class="active-users">
    <h2>Active Users ({{ activeUsers.length }})</h2>
    <div v-if="isConnected" class="connection-status connected">
      🟢 Connected
    </div>
    <div v-else class="connection-status disconnected">🔴 Disconnected</div>

    <div class="users-list">
      <div v-for="user in activeUsers" :key="user.socketId" class="user-item">
        <span class="user-icon">👤</span>
        <span class="user-name">{{ user.username }}</span>
        <span class="online-badge">Online</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.active-users {
  padding: 20px;
  border-radius: 8px;
  background: #f5f5f5;
  max-width: 400px;
}

h2 {
  margin-top: 0;
  color: #333;
}

.connection-status {
  margin-bottom: 15px;
  padding: 8px;
  border-radius: 4px;
  font-weight: bold;
}

.connected {
  background: #d4edda;
  color: #155724;
}

.disconnected {
  background: #f8d7da;
  color: #721c24;
}

.users-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.user-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: white;
  border-radius: 6px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.user-icon {
  font-size: 24px;
}

.user-name {
  flex: 1;
  font-weight: 500;
  color: #333;
}

.online-badge {
  background: #28a745;
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
}
</style>
```

#### 4. Use the component in `src/App.vue`:

```vue
<script setup>
import ActiveUsers from "./components/ActiveUsers.vue";
</script>

<template>
  <div id="app">
    <h1>My Application</h1>
    <ActiveUsers />
  </div>
</template>

<style scoped>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  padding: 40px;
}
</style>
```

This setup will:

- Track all users who connect to your website
- Show real-time updates when users join or leave
- Display active users count and list in a nice Vue component
- Automatically handle connection/disconnection
- Provide visual feedback for connection status

## Step 13: Update package.json Scripts

```json
"scripts": {
        "start": "node src/server.js",
        "dev": "nodemon src/server.js"
}
```

## Step 14: Run the Server

```bash
npm run dev
```

The database tables will be automatically created when the server starts if they don't already exist.

## API Endpoints

### User Routes

- `POST /api/users/register` - Register new user
- `POST /api/users/login` - Login user
- `GET /api/users/profile` - Get user profile (protected)

### Post Routes

- `GET /api/posts` - Get all posts
- `GET /api/posts/:id` - Get single post
- `POST /api/posts` - Create post (protected)
- `PUT /api/posts/:id` - Update post (protected)
- `DELETE /api/posts/:id` - Delete post (protected)
