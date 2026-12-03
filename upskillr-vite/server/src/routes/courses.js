import { randomUUID } from "node:crypto";
import { Router } from "express";
import { and, count, desc, eq } from "drizzle-orm";
import { Chapters, CourseList } from "../db/schema.js";
import { HttpError } from "../errors.js";

const PAGE_SIZE = 6;
export const FREE_COURSE_LIMIT = 2;
const AI_CONCURRENCY = 3;

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

const text = (value, field, max = 200) => {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new HttpError(400, `Invalid ${field}`);
  return value.trim();
};

const pageOf = (req) => {
  const page = Number(req.query.page ?? 0);
  if (!Number.isInteger(page) || page < 0 || page > 100000)
    throw new HttpError(400, "Invalid page");
  return page;
};

// Owner emails are never sent to other visitors.
const present = (course, user) => {
  const { createdBy, ...rest } = course;
  return { ...rest, isOwner: createdBy === user?.email };
};

const paginate = async (query, page, user) => {
  const rows = await query
    .orderBy(desc(CourseList.id))
    .limit(PAGE_SIZE + 1)
    .offset(page * PAGE_SIZE);
  return {
    courses: rows.slice(0, PAGE_SIZE).map((row) => present(row, user)),
    hasMore: rows.length > PAGE_SIZE,
  };
};

const mapLimit = async (items, limit, fn) => {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
};

export const countCourses = async (db, email) => {
  const [row] = await db
    .select({ value: count() })
    .from(CourseList)
    .where(eq(CourseList.createdBy, email));
  return row.value;
};

export const courseRoutes = ({ db, ai, youtube, guards }) => {
  const router = Router();
  const { optionalUser, requireUser } = guards;

  const find = async (courseId) => {
    const [course] = await db
      .select()
      .from(CourseList)
      .where(eq(CourseList.courseId, courseId));
    if (!course) throw new HttpError(404, "Course not found");
    return course;
  };
  const findVisible = async (req) => {
    const course = await find(req.params.courseId);
    if (!course.publish && course.createdBy !== req.user?.email && !req.user?.isAdmin)
      throw new HttpError(404, "Course not found");
    return course;
  };
  const findOwned = async (req) => {
    const course = await find(req.params.courseId);
    if (course.createdBy !== req.user.email) throw new HttpError(403, "Not your course");
    return course;
  };
  const save = async (course, values, user) => {
    const [row] = await db
      .update(CourseList)
      .set(values)
      .where(eq(CourseList.id, course.id))
      .returning();
    return present(row, user);
  };

  router.get("/", wrap(async (req, res) => {
    const query = db.select().from(CourseList).where(eq(CourseList.publish, true));
    res.json(await paginate(query, pageOf(req)));
  }));

  router.get("/mine", requireUser, wrap(async (req, res) => {
    const query = db.select().from(CourseList).where(eq(CourseList.createdBy, req.user.email));
    res.json({
      ...(await paginate(query, pageOf(req), req.user)),
      total: await countCourses(db, req.user.email),
    });
  }));

  router.post("/", requireUser, wrap(async (req, res) => {
    const { user } = req;
    const body = req.body ?? {};
    const input = {
      category: text(body.category, "category"),
      topic: text(body.topic, "topic"),
      description: body.description ? text(body.description, "description", 2000) : "",
      level: text(body.level, "level"),
      duration: text(body.duration, "duration"),
      noOfChapter: Number(body.noOfChapter),
    };
    const maxChapters = user.isAdmin ? 30 : 10;
    if (!Number.isInteger(input.noOfChapter) || input.noOfChapter < 1 || input.noOfChapter > maxChapters)
      throw new HttpError(400, `Choose between 1 and ${maxChapters} chapters`);
    if (!user.isAdmin && (await countCourses(db, user.email)) >= FREE_COURSE_LIMIT)
      throw new HttpError(403, "You have reached the free course limit");

    const layout = await ai.courseLayout(input);
    if (!Array.isArray(layout?.chapters) || !layout.chapters.length)
      throw new HttpError(502, "AI generation failed, please try again");

    const [row] = await db
      .insert(CourseList)
      .values({
        courseId: randomUUID(),
        name: input.topic,
        category: input.category,
        level: input.level,
        includeVideo: body.displayVideo === "No" ? "No" : "Yes",
        courseOutput: {
          course: { ...layout, duration: input.duration, noOfChapters: layout.chapters.length },
        },
        createdBy: user.email,
        userName: user.name,
        userProfileImage: user.imageUrl,
      })
      .returning();
    res.status(201).json(present(row, user));
  }));

  router.get("/:courseId", optionalUser, wrap(async (req, res) => {
    res.json(present(await findVisible(req), req.user));
  }));

  router.patch("/:courseId", requireUser, wrap(async (req, res) => {
    const course = await findOwned(req);
    const { name, description, courseBanner } = req.body ?? {};
    const values = {};
    if (name !== undefined || description !== undefined) {
      const output = structuredClone(course.courseOutput);
      if (name !== undefined) output.course.name = text(name, "name");
      if (description !== undefined)
        output.course.description = text(description, "description", 5000);
      values.courseOutput = output;
    }
    if (courseBanner !== undefined) {
      const url = text(courseBanner, "courseBanner", 2000);
      if (!url.startsWith("https://firebasestorage.googleapis.com/"))
        throw new HttpError(400, "Invalid courseBanner");
      values.courseBanner = url;
    }
    if (!Object.keys(values).length) throw new HttpError(400, "Nothing to update");
    res.json(await save(course, values, req.user));
  }));

  router.patch("/:courseId/chapters/:index", requireUser, wrap(async (req, res) => {
    const course = await findOwned(req);
    const output = structuredClone(course.courseOutput);
    const chapter = /^\d+$/.test(req.params.index) && output.course.chapters[req.params.index];
    if (!chapter) throw new HttpError(404, "Chapter not found");
    chapter.name = text(req.body?.name, "name");
    chapter.about = text(req.body?.about, "about", 5000);
    res.json(await save(course, { courseOutput: output }, req.user));
  }));

  router.get("/:courseId/chapters/:index", optionalUser, wrap(async (req, res) => {
    const course = await findVisible(req);
    const [chapter] = await db
      .select()
      .from(Chapters)
      .where(and(eq(Chapters.courseId, course.courseId), eq(Chapters.chapterId, req.params.index)));
    if (!chapter) throw new HttpError(404, "Chapter not found");
    res.json(chapter);
  }));

  // Everything is generated before any row changes, so a failure keeps the old content.
  router.post("/:courseId/content", requireUser, wrap(async (req, res) => {
    const course = await findOwned(req);
    const { chapters } = course.courseOutput.course;
    const rows = await mapLimit(chapters, AI_CONCURRENCY, async (chapter, index) => {
      const [content, videoId] = await Promise.all([
        ai.chapterContent(course.name, chapter.name),
        course.includeVideo === "No" ? "" : youtube.findVideo(`${course.name}: ${chapter.name}`),
      ]);
      return { courseId: course.courseId, chapterId: String(index), content, videoId };
    });
    await db.delete(Chapters).where(eq(Chapters.courseId, course.courseId));
    await db.insert(Chapters).values(rows);
    res.json(await save(course, { publish: true }, req.user));
  }));

  router.delete("/:courseId", requireUser, wrap(async (req, res) => {
    const course = await findOwned(req);
    await db.delete(Chapters).where(eq(Chapters.courseId, course.courseId));
    await db.delete(CourseList).where(eq(CourseList.id, course.id));
    res.status(204).end();
  }));

  return router;
};
