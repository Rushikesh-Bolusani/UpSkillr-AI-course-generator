import { randomUUID } from "node:crypto";
import { Router } from "express";
import { and, count, countDistinct, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { Chapters, CourseList, Progress, SourceChunks, Sources } from "../db/schema.js";
import { HttpError } from "../errors.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { topChunks } from "../services/sources.js";
import { streakOf } from "../services/streak.js";
import { removeSources } from "./sources.js";

const PAGE_SIZE = 6;
export const FREE_COURSE_LIMIT = 2;
// Same names as client/src/shared/CategoryList.jsx; a course can be moved between these.
const CATEGORIES = ["programming", "Health", "creative"];

// Returns the stored spelling of a known category, whatever the case of the input.
const categoryName = (value) => {
  const match = typeof value === "string" && CATEGORIES.find((c) => c.toLowerCase() === value.trim().toLowerCase());
  if (!match) throw new HttpError(400, "Invalid category");
  return match;
};

// Escapes LIKE wildcards so a search for "100%" matches the text, not everything.
const likePattern = (text) => `%${text.replace(/[\\%_]/g, (c) => "\\" + c)}%`;

// The [n] citations the model used, each with the excerpt it points at. Numbers that point at no excerpt are removed.
export const citationsOf = (sections, excerpts) => {
  const used = new Set();
  const fix = (value) =>
    typeof value === "string"
      ? value.replace(/\[(\d{1,2})\](?!\()/g, (match, n) => (excerpts[n - 1] ? (used.add(Number(n)), match) : ""))
      : value;
  const content = sections.map((s) => ({ ...s, description: fix(s.description) }));
  const citations = [...used].sort((a, b) => a - b).map((n) => ({ n, ...excerpts[n - 1] }));
  return { content, citations };
};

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
export const present = (course, user) => {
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

export const countCourses = async (db, email) => {
  const [row] = await db
    .select({ value: count() })
    .from(CourseList)
    .where(eq(CourseList.createdBy, email));
  return row.value;
};

export const courseRoutes = ({ db, ai, youtube, guards, chaptersPerHour = 60 }) => {
  const router = Router();
  // Every chapter request costs a Gemini call (and a YouTube search), so cap them per user.
  const chapterLimit = rateLimit({ limit: chaptersPerHour, windowMs: 60 * 60 * 1000 });
  // Users with an outline being generated right now, so parallel requests can't all pass the limit check.
  // shortcut: in-memory, so it only covers one server instance.
  const creating = new Set();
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

  // The k chunks most similar to the query from the sources matching where, as excerpts to number and cite.
  // shortcut: ranks every chunk of the course in memory (at most 5 sources x 150 chunks); move to pgvector if sources grow.
  const retrieve = async (where, query, k) => {
    const chunks = await db
      .select({ source: Sources.name, page: SourceChunks.page, text: SourceChunks.text, embedding: SourceChunks.embedding })
      .from(SourceChunks)
      .innerJoin(Sources, eq(SourceChunks.sourceId, Sources.id))
      .where(where);
    return topChunks(chunks, query, k).map(({ source, page, text }) => ({ source, page, text }));
  };

  // Categories are stored as typed at creation ("Health", "creative"), so match them case-insensitively.
  const categoryOf = sql`lower(${CourseList.category})`;

  router.get("/", optionalUser, wrap(async (req, res) => {
    const filters = [eq(CourseList.publish, true)];
    if (req.query.category) filters.push(eq(categoryOf, text(req.query.category, "category", 50).toLowerCase()));
    if (req.query.q) {
      const pattern = likePattern(text(req.query.q, "search", 100));
      filters.push(or(sql`(${CourseList.courseOutput}->'course'->>'name') ilike ${pattern}`, sql`${CourseList.name} ilike ${pattern}`));
    }
    const query = db.select().from(CourseList).where(and(...filters));
    res.json(await paginate(query, pageOf(req), req.user));
  }));

  // Published course counts per category, for the Explore sidebar.
  router.get("/categories", wrap(async (req, res) => {
    const rows = await db
      .select({ name: categoryOf, count: count() })
      .from(CourseList)
      .where(eq(CourseList.publish, true))
      .groupBy(categoryOf)
      .orderBy(categoryOf);
    res.json(rows);
  }));

  router.get("/mine", requireUser, wrap(async (req, res) => {
    const query = db.select().from(CourseList).where(eq(CourseList.createdBy, req.user.email));
    res.json({
      ...(await paginate(query, pageOf(req), req.user)),
      total: await countCourses(db, req.user.email),
    });
  }));

  // The courses this user is reading, with the chapters they finished. Only courses they can still open.
  router.get("/progress", requireUser, wrap(async (req, res) => {
    const rows = await db
      .select({ courseId: Progress.courseId, chapter: Progress.chapterIndex, at: Progress.completedAt })
      .from(Progress)
      .where(eq(Progress.userEmail, req.user.email))
      .orderBy(desc(Progress.completedAt));
    const byCourse = new Map();
    for (const r of rows) {
      const entry = byCourse.get(r.courseId) ?? { done: [], lastAt: r.at };
      entry.done.push(r.chapter);
      byCourse.set(r.courseId, entry);
    }
    if (!byCourse.size) return res.json([]);
    const courses = await db
      .select()
      .from(CourseList)
      .where(and(inArray(CourseList.courseId, [...byCourse.keys()]), or(eq(CourseList.publish, true), eq(CourseList.createdBy, req.user.email))));
    // Most recently read first.
    res.json(
      courses
        .map((c) => ({ ...byCourse.get(c.courseId), course: present(c, req.user) }))
        .sort((a, b) => b.lastAt - a.lastAt)
    );
  }));

  // Reading streak: days in a row with a finished chapter, in the reader's time zone.
  // tz is JavaScript's getTimezoneOffset(): minutes the reader's clock is behind UTC.
  router.get("/progress/streak", requireUser, wrap(async (req, res) => {
    const tz = Number(req.query.tz ?? 0);
    if (!Number.isInteger(tz) || tz < -840 || tz > 840) throw new HttpError(400, "Invalid time zone");
    const days = await db
      .selectDistinct({ day: sql`to_char(${Progress.completedAt} - make_interval(mins => ${tz}::int), 'YYYY-MM-DD')` })
      .from(Progress)
      .where(eq(Progress.userEmail, req.user.email));
    res.json(streakOf(days.map((d) => d.day), new Date(Date.now() - tz * 60_000).toISOString().slice(0, 10)));
  }));

  router.post("/", requireUser, wrap(async (req, res) => {
    const { user } = req;
    const body = req.body ?? {};
    const input = {
      category: categoryName(body.category),
      topic: text(body.topic, "topic"),
      description: body.description ? text(body.description, "description", 2000) : "",
      level: text(body.level, "level"),
      duration: text(body.duration, "duration"),
      noOfChapter: Number(body.noOfChapter),
    };
    const sourceIds = body.sourceIds ?? [];
    if (!Array.isArray(sourceIds) || sourceIds.length > 5 || sourceIds.some((id) => typeof id !== "string" || id.length > 64))
      throw new HttpError(400, "Choose up to 5 sources");
    const maxChapters = user.isAdmin ? 30 : 10;
    if (!Number.isInteger(input.noOfChapter) || input.noOfChapter < 1 || input.noOfChapter > maxChapters)
      throw new HttpError(400, `Choose between 1 and ${maxChapters} chapters`);
    const atLimit = async () => !user.isAdmin && (await countCourses(db, user.email)) >= FREE_COURSE_LIMIT;
    if (await atLimit()) throw new HttpError(403, "You have reached the free course limit");
    if (creating.has(user.email)) throw new HttpError(429, "A course is already being created. Please wait for it to finish.");

    if (sourceIds.length) {
      const owned = await db
        .select({ id: Sources.id })
        .from(Sources)
        .where(and(inArray(Sources.id, sourceIds), eq(Sources.userEmail, user.email), isNull(Sources.courseId)));
      if (owned.length !== new Set(sourceIds).size) throw new HttpError(400, "Some sources are missing. Upload them again.");
    }

    creating.add(user.email);
    let layout, excerpts;
    try {
      if (sourceIds.length) {
        const [query] = await ai.embed([[input.topic, input.description].filter(Boolean).join(". ")], { query: true });
        excerpts = await retrieve(inArray(Sources.id, sourceIds), query, 15);
      }
      layout = await ai.courseLayout(input, excerpts);
    } finally {
      creating.delete(user.email);
    }
    if (excerpts && !layout?.chapters?.length)
      throw new HttpError(422, "Your sources don't cover this topic" + (layout?.gaps?.length ? `: ${layout.gaps.join("; ")}` : "."));
    if (!Array.isArray(layout?.chapters) || !layout.chapters.length)
      throw new HttpError(502, "AI generation failed, please try again");
    // Count again: another request may have saved a course while Gemini was working.
    if (await atLimit()) throw new HttpError(403, "You have reached the free course limit");

    const [row] = await db
      .insert(CourseList)
      .values({
        courseId: randomUUID(),
        name: input.topic,
        category: input.category,
        level: input.level,
        includeVideo: body.displayVideo === "No" ? "No" : "Yes",
        courseOutput: {
          course: {
            ...layout,
            duration: input.duration,
            noOfChapters: layout.chapters.length,
            ...(excerpts && { grounded: true, gaps: (layout.gaps ?? []).slice(0, 10) }),
          },
        },
        createdBy: user.email,
        authorId: user.id,
        userName: user.name,
        userProfileImage: user.imageUrl,
      })
      .returning();
    if (sourceIds.length) await db.update(Sources).set({ courseId: row.courseId }).where(inArray(Sources.id, sourceIds));
    res.status(201).json(present(row, user));
  }));

  router.get("/:courseId", optionalUser, wrap(async (req, res) => {
    res.json(present(await findVisible(req), req.user));
  }));

  router.patch("/:courseId", requireUser, wrap(async (req, res) => {
    const course = await findOwned(req);
    const { name, description, courseBanner, category } = req.body ?? {};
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
    if (category !== undefined) values.category = categoryName(category);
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

  // Marks a chapter done (PUT) or not done (DELETE) for the signed-in reader.
  const chapterIndex = (course, value) => {
    const index = /^\d+$/.test(value) ? Number(value) : -1;
    if (!course.courseOutput.course.chapters[index]) throw new HttpError(404, "Chapter not found");
    return index;
  };
  router.put("/:courseId/progress/:index", requireUser, wrap(async (req, res) => {
    const course = await findVisible(req);
    const chapter = chapterIndex(course, req.params.index);
    await db.insert(Progress).values({ userEmail: req.user.email, courseId: course.courseId, chapterIndex: chapter }).onConflictDoNothing();
    res.status(204).end();
  }));
  router.delete("/:courseId/progress/:index", requireUser, wrap(async (req, res) => {
    const course = await findVisible(req);
    const chapter = chapterIndex(course, req.params.index);
    await db.delete(Progress).where(and(eq(Progress.userEmail, req.user.email), eq(Progress.courseId, course.courseId), eq(Progress.chapterIndex, chapter)));
    res.status(204).end();
  }));

  // One chapter per request, so a 30-chapter course never sits in one long all-or-nothing call
  // and a failure only costs that chapter. The client publishes once every chapter is written.
  router.post("/:courseId/content/:index", requireUser, chapterLimit, wrap(async (req, res) => {
    const course = await findOwned(req);
    const { chapters, name: title } = course.courseOutput.course;
    const index = /^\d+$/.test(req.params.index) ? Number(req.params.index) : -1;
    const chapter = chapters[index];
    if (!chapter) throw new HttpError(404, "Chapter not found");
    const code = course.category.toLowerCase() === "programming";
    // The current title, so a renamed course is regenerated under its new name.
    const write = async () => {
      if (!course.courseOutput.course.grounded) return { content: await ai.chapterContent(title, chapter.name, { code }) };
      const [query] = await ai.embed([`${title}: ${chapter.name}. ${chapter.about}`], { query: true });
      const excerpts = await retrieve(eq(Sources.courseId, course.courseId), query, 8);
      if (!excerpts.length) throw new HttpError(400, "This course's sources are missing");
      return citationsOf(await ai.chapterContent(title, chapter.name, { code, about: chapter.about, excerpts }), excerpts);
    };
    const [{ content, citations = null }, videoId] = await Promise.all([
      write(),
      course.includeVideo === "No" ? "" : youtube.findVideo(`${title}: ${chapter.name}`),
    ]);
    const chapterId = String(index);
    // Insert first, then drop older copies: neon-http has no transactions, and this order never leaves the chapter empty.
    const [row] = await db.insert(Chapters).values({ courseId: course.courseId, chapterId, content, videoId, citations }).returning({ id: Chapters.id });
    await db.delete(Chapters).where(and(eq(Chapters.courseId, course.courseId), eq(Chapters.chapterId, chapterId), ne(Chapters.id, row.id)));
    res.json({ chapterId });
  }));

  router.post("/:courseId/publish", requireUser, wrap(async (req, res) => {
    const course = await findOwned(req);
    const [row] = await db
      .select({ value: countDistinct(Chapters.chapterId) })
      .from(Chapters)
      .where(eq(Chapters.courseId, course.courseId));
    if (row.value < course.courseOutput.course.chapters.length)
      throw new HttpError(400, "Generate every chapter before publishing");
    res.json(await save(course, { publish: true }, req.user));
  }));

  router.delete("/:courseId", requireUser, wrap(async (req, res) => {
    const course = await findOwned(req);
    // The course first: if a later step fails, nothing visible is left half-deleted.
    await db.delete(CourseList).where(eq(CourseList.id, course.id));
    await db.delete(Chapters).where(eq(Chapters.courseId, course.courseId));
    await db.delete(Progress).where(eq(Progress.courseId, course.courseId));
    const sources = await db.select({ id: Sources.id }).from(Sources).where(eq(Sources.courseId, course.courseId));
    await removeSources(db, sources.map((s) => s.id));
    res.status(204).end();
  }));

  return router;
};
