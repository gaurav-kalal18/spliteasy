import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import groupRoutes from "./routes/groups.js";
import expenseRoutes from "./routes/expenses.js";
import { requireAuth } from "./middleware/auth.js";
import { loadGroup } from "./middleware/loadGroup.js";

const app = express();

// Only the React app may call this API from a browser.
// CLIENT_URL can hold one address, or several separated by commas.
function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || "http://localhost:5173";
  const origins = [];
  for (const part of raw.split(",")) {
    const origin = part.trim().replace(/\/+$/, "");
    if (origin !== "") {
      origins.push(origin);
    }
  }
  return origins;
}

app.use(
  cors({
    origin: function (origin, callback) {
      // Postman, curl and the health check send no Origin header. Let them through.
      if (!origin) {
        return callback(null, true);
      }
      callback(null, getAllowedOrigins().includes(origin));
    },
  })
);
app.use(express.json());

// A request with no body leaves req.body undefined. Make it an empty object
// so the routes can safely read req.body.name and friends.
app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }
  next();
});

// Used to check that a deployed server is awake.
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(200).json({ status: "ok", database: connected ? "connected" : "disconnected" });
});

app.use("/api/auth", authRoutes);
app.use("/api/groups", requireAuth, groupRoutes);
app.use("/api/groups/:id/expenses", requireAuth, loadGroup, expenseRoutes);

// Any other URL
app.use((req, res) => {
  res.status(404).json({ error: "Route not found: " + req.method + " " + req.originalUrl });
});

// Last stop for errors, so the server never crashes on bad input.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON" });
  }
  if (err.code === 11000) {
    return res.status(400).json({ error: "That value is already in use" });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

export default app;
