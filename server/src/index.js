import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import { createApp, errorHandler } from "./app.js";
import { createDb } from "./db/index.js";
import { clerkAuth } from "./middleware/auth.js";
import { createAi } from "./services/ai.js";
import { createYoutube } from "./services/youtube.js";

const { env } = process;
const missing = ["DATABASE_URL", "CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY", "GEMINI_API_KEY"].filter(
  (key) => !env[key]
);
if (missing.length) {
  console.error(`Missing in server/.env: ${missing.join(", ")}`);
  process.exit(1);
}

const app = createApp({
  db: createDb(env.DATABASE_URL),
  ai: createAi({
    apiKey: env.GEMINI_API_KEY,
    models: [env.GEMINI_MODEL || "gemini-3.5-flash-lite", env.GEMINI_FALLBACK_MODEL || "gemini-3.6-flash"],
  }),
  youtube: createYoutube(env.YOUTUBE_API_KEY),
  auth: clerkAuth,
  adminEmails: (env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
});

// In production the API also serves the built client.
const dist = fileURLToPath(new URL("../../client/dist", import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("/{*splat}", (req, res) => res.sendFile("index.html", { root: dist }));
}
app.use(errorHandler);

const port = env.PORT || 5000;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
