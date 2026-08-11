import express from "express";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import type {
  ChatMessage,
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
} from "./types";

const port = Number(process.env.PORT || 3000);
const MAX_HISTORY = 100;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_USERNAME_LENGTH = 32;

const app = express();
const server = http.createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(server);

const messageHistory: ChatMessage[] = [];
const onlineUsers = new Map<string, string>();

function broadcastUsers(): void {
  io.emit("users", Array.from(onlineUsers.values()).sort((a, b) => a.localeCompare(b)));
}

function addSystemMessage(text: string): void {
  const msg: ChatMessage = {
    id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    username: "System",
    text,
    timestamp: Date.now(),
  };
  messageHistory.push(msg);
  if (messageHistory.length > MAX_HISTORY) {
    messageHistory.shift();
  }
  io.emit("message", msg);
}

function sanitizeUsername(raw: string): string | null {
  const username = raw.trim().replace(/\s+/g, " ");
  if (!username || username.length > MAX_USERNAME_LENGTH) {
    return null;
  }
  if (!/^[\w .-]+$/u.test(username)) {
    return null;
  }
  const taken = Array.from(onlineUsers.values()).some(
    (name) => name.toLowerCase() === username.toLowerCase()
  );
  if (taken) {
    return null;
  }
  return username;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

io.on("connection", (socket) => {
  socket.emit("history", [...messageHistory]);
  socket.emit("users", Array.from(onlineUsers.values()).sort((a, b) => a.localeCompare(b)));

  socket.on("join", (rawUsername) => {
    if (socket.data.username) {
      socket.emit("error", "You are already in the chat.");
      return;
    }

    const username = sanitizeUsername(String(rawUsername ?? ""));
    if (!username) {
      socket.emit("error", "Invalid or taken username. Use letters, numbers, spaces, . - _ (max 32 chars).");
      return;
    }

    socket.data.username = username;
    onlineUsers.set(socket.id, username);
    socket.emit("users", Array.from(onlineUsers.values()).sort((a, b) => a.localeCompare(b)));
    broadcastUsers();
    addSystemMessage(`${username} joined the chat`);
  });

  socket.on("chat", (rawText) => {
    const username = socket.data.username;
    if (!username) {
      socket.emit("error", "Join with a username before sending messages.");
      return;
    }

    const text = String(rawText ?? "").trim();
    if (!text) {
      return;
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
      socket.emit("error", `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
      return;
    }

    const msg: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      username,
      text,
      timestamp: Date.now(),
    };

    messageHistory.push(msg);
    if (messageHistory.length > MAX_HISTORY) {
      messageHistory.shift();
    }

    io.emit("message", msg);
  });

  socket.on("disconnect", () => {
    const username = socket.data.username;
    onlineUsers.delete(socket.id);
    if (username) {
      broadcastUsers();
      addSystemMessage(`${username} left the chat`);
    }
  });
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Chat server listening on :${port}`);
});
