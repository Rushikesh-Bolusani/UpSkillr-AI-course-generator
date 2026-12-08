import { randomUUID } from "node:crypto";
import express, { Router } from "express";
import { and, count, eq, inArray, isNull, lt } from "drizzle-orm";
import { SourceChunks, Sources } from "../db/schema.js";
import { HttpError } from "../errors.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { chunkText, extractPages, fetchUrl, htmlText, kindOf } from "../services/sources.js";

export const MAX_FILE_MB = 10;
// ~150 chunks is about 70,000 words; enough for a long chapter book, small enough to rank in memory.
const MAX_CHUNKS = 150;
const MAX_PENDING = 10;

const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

// Uploads and links a user is collecting for a course they haven't created yet.
export const sourceRoutes = ({ db, ai, guards, fetchPage = fetchUrl, uploadsPerHour = 30 }) => {
  const router = Router();
  const { requireUser } = guards;
  // Each upload costs embedding calls, so cap them per user.
  const uploadLimit = rateLimit({ limit: uploadsPerHour, windowMs: 60 * 60 * 1000, message: "Too many uploads. Please wait a bit and try again." });

  const store = async (user, { name, kind, url = null, pages }) => {
    // Sources never used for a course are dropped after a day.
    const stale = await db
      .select({ id: Sources.id })
      .from(Sources)
      .where(and(eq(Sources.userEmail, user.email), isNull(Sources.courseId), lt(Sources.createdAt, new Date(Date.now() - 86_400_000))));
    await removeSources(db, stale.map((s) => s.id));
    const [pending] = await db
      .select({ value: count() })
      .from(Sources)
      .where(and(eq(Sources.userEmail, user.email), isNull(Sources.courseId)));
    if (pending.value >= MAX_PENDING) throw new HttpError(400, `You can have ${MAX_PENDING} unused sources at a time. Remove some first.`);

    const chunks = chunkText(pages);
    if (!chunks.length) throw new HttpError(400, "No readable text found. Scanned PDFs (images of pages) aren't supported.");
    if (chunks.length > MAX_CHUNKS) throw new HttpError(400, "That source is too long (limit about 70,000 words). Split it into smaller files.");
    const vectors = await ai.embed(chunks.map((c) => c.text));

    const id = randomUUID();
    const pageCount = pages.some((p) => p.page) ? pages.length : null;
    // Chunks first, then the source row: a failure in between leaves only unreachable chunks, never a source without text.
    await db.insert(SourceChunks).values(chunks.map((c, i) => ({ sourceId: id, position: i, page: c.page, text: c.text, embedding: vectors[i] })));
    await db.insert(Sources).values({ id, userEmail: user.email, name: name.slice(0, 200), kind, url, pages: pageCount });
    return { id, name: name.slice(0, 200), kind, url, pages: pageCount, chunks: chunks.length };
  };

  // The file is the raw request body; its name comes in ?name= and decides how it is read.
  router.post(
    "/",
    requireUser,
    uploadLimit,
    express.raw({ type: () => true, limit: `${MAX_FILE_MB}mb` }),
    wrap(async (req, res) => {
      const name = typeof req.query.name === "string" ? req.query.name.trim() : "";
      if (!name || name.length > 200) throw new HttpError(400, "Invalid file name");
      const kind = kindOf(name);
      if (!Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(400, "That file is empty");
      res.status(201).json(await store(req.user, { name, kind, pages: await extractPages(req.body, kind) }));
    })
  );

  router.post("/url", requireUser, uploadLimit, wrap(async (req, res) => {
    const value = req.body?.url;
    if (typeof value !== "string" || !value.trim() || value.length > 2000) throw new HttpError(400, "Enter a link");
    const page = await fetchPage(value.trim());
    const kind = page.type.includes("pdf") ? "pdf" : page.type.includes("html") ? "html" : page.type.startsWith("text/") ? "txt" : null;
    if (!kind) throw new HttpError(400, "That link isn't a web page or PDF");
    const host = new URL(page.url).hostname;
    const name = (kind === "html" && htmlText(page.buffer.toString("utf8")).title) || host;
    res.status(201).json(await store(req.user, { name, kind, url: page.url, pages: await extractPages(page.buffer, kind) }));
  }));

  // Only sources not yet part of a course can be removed here; course sources go with the course.
  router.delete("/:id", requireUser, wrap(async (req, res) => {
    const [source] = await db
      .select({ id: Sources.id })
      .from(Sources)
      .where(and(eq(Sources.id, req.params.id), eq(Sources.userEmail, req.user.email), isNull(Sources.courseId)));
    if (!source) throw new HttpError(404, "Source not found");
    await removeSources(db, [source.id]);
    res.status(204).end();
  }));

  return router;
};

// Source rows first, so nothing points at chunks that are already gone.
export const removeSources = async (db, ids) => {
  if (!ids.length) return;
  await db.delete(Sources).where(inArray(Sources.id, ids));
  await db.delete(SourceChunks).where(inArray(SourceChunks.sourceId, ids));
};
