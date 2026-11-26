import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

app.use(cors());
app.use(express.json());

// The JSON file acts as a tiny local database for development.
async function readUsers() {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    return JSON.parse(await readFile(USERS_FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeUsers(users) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

// Demo sessions live in memory. User accounts remain saved in users.json.
const sessions = new Map();

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function requireAuth(request, response, next) {
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, "");
  const userId = token ? sessions.get(token) : null;
  if (!userId) {
    return response.status(401).json({ message: "Please log in to continue." });
  }
  request.userId = userId;
  next();
}

app.post("/api/auth/register", async (request, response) => {
  try {
    const name = String(request.body.name || "").trim();
    const email = String(request.body.email || "").trim().toLowerCase();
    const password = String(request.body.password || "");

    if (!name || !email || !password) {
      return response.status(400).json({ message: "Name, email, and password are required." });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return response.status(400).json({ message: "Please enter a valid email address." });
    }
    if (password.length < 6) {
      return response.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const users = await readUsers();
    if (users.some(user => user.email === email)) {
      return response.status(409).json({ message: "This email already exists. Please log in instead." });
    }

    const user = {
      id: randomUUID(),
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      createdAt: new Date().toISOString()
    };
    users.push(user);
    await writeUsers(users);

    const token = randomUUID();
    sessions.set(token, user.id);
    return response.status(201).json({ user: publicUser(user), token });
  } catch (error) {
    console.error("Registration error:", error);
    return response.status(500).json({ message: "Could not create the account. Please try again." });
  }
});

app.post("/api/auth/login", async (request, response) => {
  try {
    const email = String(request.body.email || "").trim().toLowerCase();
    const password = String(request.body.password || "");
    const users = await readUsers();
    const user = users.find(item => item.email === email);

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ message: "Incorrect email or password." });
    }

    const token = randomUUID();
    sessions.set(token, user.id);
    return response.json({ user: publicUser(user), token });
  } catch (error) {
    console.error("Login error:", error);
    return response.status(500).json({ message: "Could not log in. Please try again." });
  }
});

app.get("/api/auth/me", requireAuth, async (request, response) => {
  const users = await readUsers();
  const user = users.find(item => item.id === request.userId);
  if (!user) return response.status(404).json({ message: "Account not found." });
  return response.json({ user: publicUser(user) });
});

app.post("/api/auth/logout", requireAuth, (request, response) => {
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, "");
  sessions.delete(token);
  return response.json({ message: "Logged out." });
});

app.get("/api/health", (_request, response) => response.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Local note backend is running at http://localhost:${PORT}`);
});
