import express from "express";
import { and, eq, isNull } from "drizzle-orm";
import { CourseList } from "./db/schema.js";
import { HttpError } from "./errors.js";
import { createGuards } from "./middleware/auth.js";
import { apiLimit } from "./middleware/rateLimit.js";
import { countCourses, courseRoutes, FREE_COURSE_LIMIT } from "./routes/courses.js";
import { profileRoutes } from "./routes/profiles.js";
import { sourceRoutes } from "./routes/sources.js";

// Where the browser may load code and data from. Everything else (an injected script, a foreign iframe) is blocked.
// clerkHost is the Clerk Frontend API host, which serves the sign-in UI and session calls.
export const contentSecurityPolicy = (clerkHost) => {
  const clerk = clerkHost ? ` https://${clerkHost}` : "";
  return [
    "default-src 'self'",
    // The YouTube player loads "//www.youtube.com/iframe_api", so no scheme: it follows the page's (https in production).
    // *.clerk.com serves Clerk's bot protection (it probes several ports, hence :* for connections); clerk-telemetry.com gets its anonymous usage events.
    `script-src 'self'${clerk} https://*.clerk.com https://challenges.cloudflare.com www.youtube.com https://s.ytimg.com https://www.googletagmanager.com`,
    `connect-src 'self'${clerk} https://*.clerk.com:* https://clerk-telemetry.com https://firebasestorage.googleapis.com https://*.google-analytics.com https://www.googletagmanager.com`,
    "img-src 'self' data: blob: https:",
    // Clerk and react-hot-toast set inline styles.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
};

export const createApp = ({ db, ai, youtube, auth, adminEmails = [], chaptersPerHour, clerkHost, requestsPerIp, fetchPage }) => {
  const app = express();
  const csp = contentSecurityPolicy(clerkHost);
  const guards = createGuards(auth, adminEmails);
  app.disable("x-powered-by");
  // Basic hardening: no MIME sniffing, no framing (clickjacking), no full URLs leaked to other sites.
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy": csp,
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    });
    if (process.env.NODE_ENV === "production") res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    next();
  });
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (req, res) => res.json({ ok: true }));
  app.use("/api", apiLimit(requestsPerIp));
  app.use("/api", auth.middleware());
  app.use("/api/courses", courseRoutes({ db, ai, youtube, guards, chaptersPerHour }));
  app.use("/api/sources", sourceRoutes({ db, ai, guards, fetchPage }));
  app.use("/api/profiles", profileRoutes({ db, auth, guards }));

  app.get("/api/me", guards.requireUser, async (req, res, next) => {
    try {
      // Courses made before author ids existed get this user's id, so they show on the public profile.
      await db.update(CourseList).set({ authorId: req.user.id }).where(and(eq(CourseList.createdBy, req.user.email), isNull(CourseList.authorId)));
      res.json({
        id: req.user.id,
        isAdmin: req.user.isAdmin,
        courseCount: await countCourses(db, req.user.email),
        courseLimit: FREE_COURSE_LIMIT,
      });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/admin/users", guards.requireUser, guards.requireAdmin, async (req, res, next) => {
    try {
      const users = await auth.listUsers();
      res.json(users.map((u) => ({ ...u, isAdmin: adminEmails.includes(u.email.toLowerCase()) })));
    } catch (error) {
      next(error);
    }
  });

  app.use("/api", (req, res, next) => next(new HttpError(404, "Not found")));
  return app;
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  // HttpError, plus body-parser's 4xx errors
  const status = error instanceof HttpError || error.type ? error.status ?? 500 : 500;
  if (status >= 500 && !(error instanceof HttpError)) console.error(error);
  res.status(status).json({ message: status === 500 ? "Something went wrong" : error.message });
};
