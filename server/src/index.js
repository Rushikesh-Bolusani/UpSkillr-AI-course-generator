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

const production = env.NODE_ENV === "production";
// A Clerk publishable key is "pk_<env>_" + base64("<frontend api host>$"); the CSP must allow that host.
const clerkHost = Buffer.from(env.CLERK_PUBLISHABLE_KEY.split("_")[2] ?? "", "base64").toString().replace(/\$$/, "");

const app = createApp({
  clerkHost,
  db: createDb(env.DATABASE_URL),
  ai: createAi({
    apiKey: env.GEMINI_API_KEY,
    models: [env.GEMINI_MODEL || "gemini-3.5-flash-lite", env.GEMINI_FALLBACK_MODEL || "gemini-3.6-flash"],
  }),
  youtube: createYoutube(env.YOUTUBE_API_KEY),
  auth: clerkAuth,
  adminEmails: (env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
});

// Hosts (Render, Railway, Fly, Nginx) sit behind one proxy; trusting it gives the real visitor IP for limits.
// Never trust more hops than exist, or visitors could fake their IP with an X-Forwarded-For header.
app.set("trust proxy", Number(env.TRUST_PROXY ?? (production ? 1 : 0)));

// In production the API also serves the built client.
const dist = fileURLToPath(new URL("../../client/dist", import.meta.url));
if (existsSync(dist)) {
  // Vite puts a content hash in every file under /assets, so those can be cached for a year; index.html never.
  app.use("/assets", express.static(`${dist}/assets`, { immutable: true, maxAge: "1y" }));
  app.use(express.static(dist, { index: false, maxAge: "1h" }));
  app.get("/{*splat}", (req, res) => res.set("Cache-Control", "no-cache").sendFile("index.html", { root: dist }));
} else if (production) {
  console.error("client/dist is missing. Run `npm run build` before `npm start`.");
  process.exit(1);
}
app.use(errorHandler);

const port = env.PORT || 5000;
const server = app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
// Hosts send SIGTERM before replacing the app: finish requests in flight (chapter generation takes a while), then exit.
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 30_000).unref();
  });
