import { clerkClient, clerkMiddleware, getAuth } from "@clerk/express";
import { HttpError } from "../errors.js";

// Remembers each user's profile briefly, so a 30-chapter generation doesn't ask Clerk 30+ times.
// shortcut: per-process memory; a role or email change in Clerk shows up after at most a minute.
export const cachedLookup = (fetchUser, { ttlMs = 60_000, now = Date.now } = {}) => {
  const cache = new Map();
  return async (userId) => {
    const hit = cache.get(userId);
    if (hit && now() - hit.at < ttlMs) return hit.user;
    const user = await fetchUser(userId);
    cache.set(userId, { user, at: now() });
    // Drop expired entries so the map doesn't grow with every user who ever signed in.
    if (cache.size > 1000) for (const [id, e] of cache) if (now() - e.at >= ttlMs) cache.delete(id);
    return user;
  };
};

const lookupUser = cachedLookup(async (userId) => {
  const user = await clerkClient.users.getUser(userId);
  const email = user.primaryEmailAddress;
  if (email?.verification?.status !== "verified") return null;
  return { id: user.id, email: email.emailAddress, name: user.fullName, imageUrl: user.imageUrl };
});

// Verifies Clerk tokens and loads the caller's profile from Clerk.
export const clerkAuth = {
  middleware: () => clerkMiddleware(),
  getUser: async (req) => {
    const { userId } = getAuth(req);
    // A copy, because the guards add isAdmin to it.
    const user = userId ? await lookupUser(userId) : null;
    return user && { ...user };
  },
  // What anyone may see about a user: never the email. Not cached, so an edit shows up at once.
  getProfile: async (id) => {
    try {
      const u = await clerkClient.users.getUser(id);
      const bio = typeof u.unsafeMetadata?.bio === "string" ? u.unsafeMetadata.bio.trim().slice(0, 300) : "";
      return { id: u.id, name: u.fullName || u.username || "Learner", imageUrl: u.imageUrl, hasImage: u.hasImage, bio, joinedAt: u.createdAt };
    } catch (error) {
      if (error?.status === 404) return null;
      throw error;
    }
  },
  // Clerk returns at most 500 per page, so keep paging until every user is in.
  listUsers: async () => {
    const users = [];
    for (let offset = 0; ; offset += 500) {
      const { data } = await clerkClient.users.getUserList({ limit: 500, offset, orderBy: "-created_at" });
      users.push(...data);
      if (data.length < 500) break;
    }
    return users.map((u) => ({
      id: u.id,
      name: u.fullName,
      email: u.primaryEmailAddress?.emailAddress ?? "",
      imageUrl: u.imageUrl,
      createdAt: u.createdAt,
      lastSignInAt: u.lastSignInAt,
    }));
  },
};

export const createGuards = (auth, adminEmails) => {
  const load = async (req) => {
    const user = await auth.getUser(req);
    if (user) user.isAdmin = adminEmails.includes(user.email.toLowerCase());
    req.user = user;
  };
  return {
    optionalUser: (req, res, next) => load(req).then(() => next(), next),
    requireUser: (req, res, next) =>
      load(req).then(
        () => next(req.user ? undefined : new HttpError(401, "Please sign in")),
        next
      ),
    requireAdmin: (req, res, next) =>
      next(req.user?.isAdmin ? undefined : new HttpError(403, "Admins only")),
  };
};
