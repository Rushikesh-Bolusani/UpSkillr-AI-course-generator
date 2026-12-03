import { clerkClient, clerkMiddleware, getAuth } from "@clerk/express";
import { HttpError } from "../errors.js";

// Verifies Clerk tokens and loads the caller's profile from Clerk.
export const clerkAuth = {
  middleware: () => clerkMiddleware(),
  getUser: async (req) => {
    const { userId } = getAuth(req);
    if (!userId) return null;
    const user = await clerkClient.users.getUser(userId);
    const email = user.primaryEmailAddress;
    if (email?.verification?.status !== "verified") return null;
    return {
      email: email.emailAddress,
      name: user.fullName,
      imageUrl: user.imageUrl,
    };
  },
  listUsers: async () => {
    const { data } = await clerkClient.users.getUserList({
      limit: 100,
      orderBy: "-created_at",
    });
    return data.map((u) => ({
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
