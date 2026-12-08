import { Router } from "express";
import { and, countDistinct, desc, eq, inArray } from "drizzle-orm";
import { CourseList, Progress } from "../db/schema.js";
import { HttpError } from "../errors.js";
import { present } from "./courses.js";

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
// Clerk user ids look like user_2abc…; anything else never reaches Clerk.
const USER_ID = /^user_[A-Za-z0-9]{1,64}$/;

export const profileRoutes = ({ db, auth, guards }) => {
  const router = Router();

  // Rewrites the author name and photo stored on this user's courses from Clerk (not from the request body),
  // after they edit their profile.
  router.post("/me/sync", guards.requireUser, wrap(async (req, res) => {
    const profile = await auth.getProfile(req.user.id);
    if (!profile) throw new HttpError(404, "Profile not found");
    const rows = await db
      .update(CourseList)
      .set({ authorId: profile.id, userName: profile.name, userProfileImage: profile.imageUrl })
      .where(eq(CourseList.createdBy, req.user.email))
      .returning({ id: CourseList.id });
    res.json({ updated: rows.length });
  }));

  // A public author page: name, photo, bio, published courses and how many people have read them.
  router.get("/:id", guards.optionalUser, wrap(async (req, res) => {
    const { id } = req.params;
    if (!USER_ID.test(id)) throw new HttpError(404, "Profile not found");
    const profile = await auth.getProfile(id);
    if (!profile) throw new HttpError(404, "Profile not found");
    // shortcut: up to 60 courses, no paging; add it if an author publishes more.
    const courses = await db
      .select()
      .from(CourseList)
      .where(and(eq(CourseList.authorId, id), eq(CourseList.publish, true)))
      .orderBy(desc(CourseList.id))
      .limit(60);
    const [{ learners }] = courses.length
      ? await db
          .select({ learners: countDistinct(Progress.userEmail) })
          .from(Progress)
          .where(inArray(Progress.courseId, courses.map((c) => c.courseId)))
      : [{ learners: 0 }];
    res.json({
      profile,
      isOwner: req.user?.id === id,
      stats: { courses: courses.length, learners },
      courses: courses.map((c) => present(c, req.user)),
    });
  }));

  return router;
};
