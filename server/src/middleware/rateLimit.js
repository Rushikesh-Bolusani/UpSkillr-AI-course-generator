import { HttpError } from "../errors.js";

// Sliding window per key (the signed-in user by default); admins are not limited.
// shortcut: counts live in this process's memory, so they reset on restart and are per instance;
// move them to the database or Redis if the app ever runs on more than one server.
export const rateLimit = ({
  limit,
  windowMs,
  key = (req) => req.user.email,
  message = "You're generating too fast. Please wait a bit and try again.",
  now = Date.now,
}) => {
  const hits = new Map();
  let lastSweep = now();
  return (req, res, next) => {
    if (req.user?.isAdmin) return next();
    const t = now();
    // Forget keys with no recent hits, so the map can't grow forever (one entry per visitor IP).
    if (t - lastSweep > windowMs) {
      for (const [k, times] of hits) if (t - times.at(-1) >= windowMs) hits.delete(k);
      lastSweep = t;
    }
    const id = key(req);
    const recent = (hits.get(id) ?? []).filter((at) => t - at < windowMs);
    if (recent.length >= limit) {
      res.set("Retry-After", String(Math.ceil((recent[0] + windowMs - t) / 1000)));
      return next(new HttpError(429, message));
    }
    recent.push(t);
    hits.set(id, recent);
    next();
  };
};

// Hard cap per visitor IP across the whole API, so no one client can flood the server or the database.
export const apiLimit = (limit = 600, windowMs = 10 * 60 * 1000) =>
  rateLimit({ limit, windowMs, key: (req) => req.ip, message: "Too many requests. Please slow down and try again in a few minutes." });
