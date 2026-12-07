import { HttpError } from "../errors.js";

// Sliding window per signed-in user; admins are not limited.
// shortcut: counts live in this process's memory, so they reset on restart and are per instance;
// move them to the database or Redis if the app ever runs on more than one server.
export const rateLimit = ({ limit, windowMs, now = Date.now }) => {
  const hits = new Map();
  return (req, res, next) => {
    if (req.user?.isAdmin) return next();
    const t = now();
    const recent = (hits.get(req.user.email) ?? []).filter((at) => t - at < windowMs);
    if (recent.length >= limit) {
      res.set("Retry-After", String(Math.ceil((recent[0] + windowMs - t) / 1000)));
      return next(new HttpError(429, "You're generating too fast. Please wait a bit and try again."));
    }
    recent.push(t);
    hits.set(req.user.email, recent);
    next();
  };
};
