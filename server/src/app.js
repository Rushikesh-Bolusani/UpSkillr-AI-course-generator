import express from "express";
import { HttpError } from "./errors.js";
import { createGuards } from "./middleware/auth.js";
import { countCourses, courseRoutes, FREE_COURSE_LIMIT } from "./routes/courses.js";

export const createApp = ({ db, ai, youtube, auth, adminEmails = [], chaptersPerHour }) => {
  const app = express();
  const guards = createGuards(auth, adminEmails);
  app.disable("x-powered-by");
  // Basic hardening: no MIME sniffing, no framing (clickjacking), no full URLs leaked to other sites.
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    });
    if (process.env.NODE_ENV === "production") res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    next();
  });
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (req, res) => res.json({ ok: true }));
  app.use("/api", auth.middleware());
  app.use("/api/courses", courseRoutes({ db, ai, youtube, guards, chaptersPerHour }));

  app.get("/api/me", guards.requireUser, async (req, res, next) => {
    try {
      res.json({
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
