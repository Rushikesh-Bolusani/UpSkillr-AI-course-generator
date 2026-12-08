import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { contentSecurityPolicy, createApp, errorHandler } from "../src/app.js";
import { HttpError } from "../src/errors.js";
import { rateLimit } from "../src/middleware/rateLimit.js";
import { cachedLookup } from "../src/middleware/auth.js";

// Fake Clerk ids: a@test.dev -> user_a
const idOf = (email) => "user_" + email.split("@")[0];
let server, base, pg, aiFails = false, lastChapterCall, lastExcerpts;
// Writes every chapter one request at a time, then publishes, like the client does.
const generate = async (url, as) => {
  for (const i of [0, 1]) {
    const res = await call("POST", `${url}/content/${i}`, { as });
    if (res.status !== 200) return res;
  }
  return call("POST", `${url}/publish`, { as });
};
const input = { category: "programming", topic: "Python", level: "Beginner", duration: "1 Hour", noOfChapter: "2", displayVideo: "Yes" };

const call = async (method, path, { as, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(as && { "x-user": as }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};

before(async () => {
  pg = new PGlite();
  await pg.exec(`
    create table "courseList" (id serial primary key, "courseId" varchar not null, name varchar not null,
      category varchar not null, level varchar not null, "includeVideo" varchar not null default 'Yes',
      "courseOutput" json not null, "createdBy" varchar not null, "authorId" varchar, username varchar, "userProfileImage" varchar,
      "courseBanner" varchar default '/course-cover.svg', publish boolean default false);
    create table chapters (id serial primary key, courseid varchar not null, "chapterId" varchar not null,
      content json not null, "videoId" varchar not null, citations json);
    create table sources (id varchar primary key, "userEmail" varchar not null, "courseId" varchar, name varchar not null,
      kind varchar not null, url varchar, pages integer, "createdAt" timestamp not null default now());
    create table "sourceChunks" (id serial primary key, "sourceId" varchar not null, position integer not null, page integer,
      text text not null, embedding json not null);
    create table progress (id serial primary key, "userEmail" varchar not null, "courseId" varchar not null,
      "chapterIndex" integer not null, "completedAt" timestamp not null default now());
    create unique index progress_user_course_chapter on progress ("userEmail", "courseId", "chapterIndex");`);
  const app = createApp({
    db: drizzle(pg),
    adminEmails: ["admin@test.dev"],
    youtube: { findVideo: async () => "vid" },
    fetchPage: async (url) => ({ url, type: "text/html; charset=utf-8", buffer: Buffer.from("<title>Cat page</title><p>Cats purr when calm.</p><script>evil()</script>") }),
    ai: {
      // Texts about cats point one way, everything else the other, so retrieval ranks cat chunks first for a cat query.
      embed: async (texts) => texts.map((t) => (/cat/i.test(t) ? [1, 0] : [0, 1])),
      courseLayout: async ({ noOfChapter, topic }, excerpts) => {
        if (topic === "slow") await new Promise((r) => setTimeout(r, 50));
        lastExcerpts = excerpts;
        if (excerpts && topic === "Dogs") return { name: "x", description: "x", chapters: [], gaps: ["dog breeds"] };
        return {
        name: excerpts ? topic : "Py", description: "d",
        chapters: Array.from({ length: noOfChapter }, (_, i) => ({ name: `c${i}`, about: "a", duration: "5m" })),
        };
      },
      chapterContent: async (topic, chapter, options) => {
        lastChapterCall = { topic, chapter, options };
        if (aiFails) throw new HttpError(502, "AI generation failed");
        if (options.excerpts) return [{ title: chapter, description: "Cats purr [1]. Made up [9]." }];
        return [{ title: chapter, description: "x" }];
      },
    },
    auth: {
      middleware: () => (req, res, next) => next(),
      getUser: async (req) => (req.headers["x-user"] ? { id: idOf(req.headers["x-user"]), email: req.headers["x-user"], name: "N", imageUrl: "i" } : null),
      // Every test user exists, except user_ghost; profiles carry no email.
      getProfile: async (id) => (id === "user_ghost" ? null : { id, name: "Name " + id, imageUrl: "img-" + id, bio: "Bio", joinedAt: 1 }),
      listUsers: async () => [{ id: "1", email: "admin@test.dev" }],
    },
  });
  app.use(errorHandler);
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test("course lifecycle", async () => {
  assert.equal((await call("POST", "/api/courses", { body: input })).status, 401);
  const created = await call("POST", "/api/courses", { as: "a@test.dev", body: input });
  assert.equal(created.status, 201);
  assert.equal(created.body.courseOutput.course.noOfChapters, 2);
  assert.equal("createdBy" in created.body, false);
  const url = `/api/courses/${created.body.courseId}`;

  // drafts are private
  assert.equal((await call("GET", url)).status, 404);
  assert.equal((await call("GET", url, { as: "b@test.dev" })).status, 404);
  assert.equal((await call("GET", url, { as: "a@test.dev" })).body.isOwner, true);
  assert.equal((await call("GET", "/api/courses")).body.courses.length, 0);

  // only the owner can change it
  for (const [m, p] of [["PATCH", ""], ["PATCH", "/chapters/0"], ["POST", "/content/0"], ["POST", "/publish"], ["DELETE", ""]])
    assert.equal((await call(m, url + p, { as: "b@test.dev", body: { name: "x", about: "y" } })).status, 403);

  const renamed = await call("PATCH", url, { as: "a@test.dev", body: { name: "New", description: "D" } });
  assert.equal(renamed.body.courseOutput.course.name, "New");
  const chapter = await call("PATCH", `${url}/chapters/1`, { as: "a@test.dev", body: { name: "n", about: "b" } });
  assert.equal(chapter.body.courseOutput.course.chapters[1].name, "n");
  for (const i of ["9", "length", "-1"])
    assert.equal((await call("PATCH", `${url}/chapters/${i}`, { as: "a@test.dev", body: { name: "n", about: "b" } })).status, 404);
  assert.equal((await call("PATCH", url, { as: "a@test.dev", body: { courseBanner: "javascript:alert(1)" } })).status, 400);

  // a failed generation stays unpublished
  aiFails = true;
  assert.equal((await generate(url, "a@test.dev")).status, 502);
  aiFails = false;
  assert.equal((await call("GET", url)).status, 404);

  // generation publishes only this course, and re-running does not duplicate chapters
  const draft = await call("POST", "/api/courses", { as: "c@test.dev", body: input });
  await call("POST", `${url}/content/0`, { as: "a@test.dev" });
  // written under the renamed title, with code examples because it's a programming course
  assert.deepEqual(lastChapterCall, { topic: "New", chapter: "c0", options: { code: true } });
  // a half-written course can't be published
  assert.equal((await call("POST", `${url}/publish`, { as: "a@test.dev" })).status, 400);
  assert.equal((await call("POST", `${url}/content/2`, { as: "a@test.dev" })).status, 404);
  await generate(url, "a@test.dev");
  assert.equal((await generate(url, "a@test.dev")).body.publish, true);
  const { rows } = await pg.query("select count(*)::int as n from chapters where courseid = $1", [url.split("/").pop()]);
  assert.equal(rows[0].n, 2);
  assert.equal((await call("GET", `/api/courses/${draft.body.courseId}`)).status, 404);
  const content = await call("GET", `${url}/chapters/0`);
  assert.equal(content.body.videoId, "vid");
  assert.equal(content.body.content[0].title, "c0");
  assert.equal((await call("GET", "/api/courses")).body.courses.length, 1);
  assert.equal((await call("GET", "/api/courses?category=PROGRAMMING")).body.courses.length, 1);
  assert.equal((await call("GET", "/api/courses?category=health")).body.courses.length, 0);
  assert.deepEqual((await call("GET", "/api/courses/categories")).body, [{ name: "programming", count: 1 }]);
  // moving a course to another category
  assert.equal((await call("PATCH", url, { as: "b@test.dev", body: { category: "health" } })).status, 403);
  assert.equal((await call("PATCH", url, { as: "a@test.dev", body: { category: "cooking" } })).status, 400);
  assert.equal((await call("PATCH", url, { as: "a@test.dev", body: { category: "health" } })).body.category, "Health");
  assert.equal((await call("GET", "/api/courses?category=health", { as: "a@test.dev" })).body.courses[0].isOwner, true);

  assert.equal((await call("DELETE", url, { as: "a@test.dev" })).status, 204);
  assert.equal((await call("GET", `${url}/chapters/0`)).status, 404);
});

test("limits, validation and admin access", async () => {
  const create = (as, body = input) => call("POST", "/api/courses", { as, body });
  assert.equal((await create("l@test.dev", { ...input, noOfChapter: 11 })).status, 400);
  assert.equal((await create("l@test.dev", { ...input, topic: { a: 1 } })).status, 400);
  assert.equal((await create("l@test.dev", { ...input, category: "buy-my-stuff" })).status, 400);
  assert.equal((await create("l@test.dev")).status, 201);
  assert.equal((await create("l@test.dev")).status, 201);
  assert.equal((await create("l@test.dev")).status, 403);
  for (let i = 0; i < 7; i++) assert.equal((await create("admin@test.dev")).status, 201);
  const mine = await call("GET", "/api/courses/mine", { as: "admin@test.dev" });
  assert.deepEqual([mine.body.courses.length, mine.body.hasMore, mine.body.total], [6, true, 7]);
  assert.equal((await call("GET", "/api/courses?page=x")).status, 400);
  assert.deepEqual((await call("GET", "/api/me", { as: "l@test.dev" })).body, { id: "user_l", isAdmin: false, courseCount: 2, courseLimit: 2 });
  assert.equal((await call("GET", "/api/admin/users")).status, 401);
  assert.equal((await call("GET", "/api/admin/users", { as: "l@test.dev" })).status, 403);
  assert.equal((await call("GET", "/api/admin/users", { as: "Admin@test.dev" })).body[0].isAdmin, true);
  assert.equal((await call("GET", "/api/nope")).status, 404);
  const headers = (await fetch(base + "/api/health")).headers;
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.match(headers.get("content-security-policy"), /default-src 'self'.*object-src 'none'.*frame-ancestors 'none'/);
  // what the app needs from third parties: Clerk sign-in and the YouTube player
  const csp = contentSecurityPolicy("clerk.example.dev");
  for (const source of ["https://clerk.example.dev", "https://*.clerk.com", "www.youtube.com", "https://challenges.cloudflare.com"])
    assert.ok(csp.includes(source), source);
  assert.match(csp, /frame-src [^;]*https:\/\/www\.youtube\.com/);
});

test("parallel course creation can't pass the free limit", async () => {
  const body = { ...input, topic: "slow" };
  const results = await Promise.all([1, 2, 3, 4].map(() => call("POST", "/api/courses", { as: "race@test.dev", body })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 429, 429, 429]);
  assert.equal((await call("GET", "/api/courses/mine", { as: "race@test.dev" })).body.total, 1);
});

test("chapter generation rate limit", () => {
  let t = 0;
  const limit = rateLimit({ limit: 2, windowMs: 1000, now: () => t });
  const res = { set() {} };
  const run = (user) => {
    let error;
    limit({ user }, res, (e) => (error = e));
    return error?.status ?? 200;
  };
  const u = { email: "r@test.dev" };
  assert.deepEqual([run(u), run(u), run(u)], [200, 200, 429]);
  assert.equal(run({ email: "s@test.dev" }), 200);
  assert.equal(run({ email: "a@test.dev", isAdmin: true }), 200);
  t = 1001;
  assert.equal(run(u), 200);
});

test("Clerk lookups are cached for a minute", async () => {
  let t = 0, calls = 0;
  const lookup = cachedLookup(async (id) => ({ id, n: ++calls }), { ttlMs: 60_000, now: () => t });
  await lookup("u1");
  await lookup("u1");
  assert.equal(calls, 1);
  t = 60_001;
  assert.equal((await lookup("u1")).n, 2);
});

test("search and reading progress", async () => {
  const created = await call("POST", "/api/courses", { as: "p@test.dev", body: { ...input, topic: "Search 100% me" } });
  const id = created.body.courseId;
  const url = `/api/courses/${id}`;
  await call("PATCH", url, { as: "p@test.dev", body: { name: "Rust_Basics 100%" } });
  await generate(url, "p@test.dev");

  // search matches the title, case-insensitively, and treats % and _ as plain text
  const search = async (q) => (await call("GET", `/api/courses?q=${encodeURIComponent(q)}`)).body.courses.map((c) => c.courseId);
  assert.deepEqual(await search("rust_basics"), [id]);
  assert.deepEqual(await search("100%"), [id]);
  assert.equal((await search("rust%basics")).includes(id), false);

  // progress: per reader, idempotent, only for real chapters
  assert.equal((await call("PUT", `${url}/progress/0`)).status, 401);
  assert.equal((await call("PUT", `${url}/progress/0`, { as: "r@test.dev" })).status, 204);
  assert.equal((await call("PUT", `${url}/progress/0`, { as: "r@test.dev" })).status, 204);
  assert.equal((await call("PUT", `${url}/progress/1`, { as: "r@test.dev" })).status, 204);
  assert.equal((await call("PUT", `${url}/progress/5`, { as: "r@test.dev" })).status, 404);
  assert.equal((await call("DELETE", `${url}/progress/1`, { as: "r@test.dev" })).status, 204);
  const reading = (await call("GET", "/api/courses/progress", { as: "r@test.dev" })).body;
  assert.deepEqual(reading.map((r) => [r.course.courseId, r.done]), [[id, [0]]]);
  assert.equal("createdBy" in reading[0].course, false);
  assert.deepEqual((await call("GET", "/api/courses/progress", { as: "other@test.dev" })).body, []);

  // streak: finished a chapter today (in any time zone), nothing for someone who hasn't
  assert.deepEqual((await call("GET", "/api/courses/progress/streak?tz=-330", { as: "r@test.dev" })).body, { current: 1, longest: 1 });
  assert.deepEqual((await call("GET", "/api/courses/progress/streak", { as: "other@test.dev" })).body, { current: 0, longest: 0 });
  assert.equal((await call("GET", "/api/courses/progress/streak?tz=x", { as: "r@test.dev" })).status, 400);
  assert.equal((await call("GET", "/api/courses/progress/streak")).status, 401);

  // deleting the course removes its chapters and everyone's progress
  assert.equal((await call("DELETE", url, { as: "p@test.dev" })).status, 204);
  assert.deepEqual((await call("GET", "/api/courses/progress", { as: "r@test.dev" })).body, []);
  const { rows } = await pg.query(`select count(*)::int as n from progress where "courseId" = $1`, [id]);
  assert.equal(rows[0].n, 0);
});

test("courses built from uploaded sources cite them", async () => {
  const upload = (name, body, as = "g@test.dev") =>
    fetch(`${base}/api/sources?name=${encodeURIComponent(name)}`, { method: "POST", headers: { "x-user": as, "content-type": "application/octet-stream" }, body })
      .then(async (r) => ({ status: r.status, body: await r.json() }));
  assert.equal((await upload("virus.exe", "x")).status, 400);
  assert.equal((await upload("empty.txt", "")).status, 400);
  assert.equal((await upload("fake.pdf", "not a pdf")).status, 400);
  const file = await upload("cats.md", "# Cats\n\nCats sleep up to 16 hours a day.");
  assert.equal(file.status, 201);
  assert.deepEqual([file.body.name, file.body.kind, file.body.chunks], ["cats.md", "md", 1]);
  const other = await upload("dogs.txt", "Dogs bark.");
  // a web page: the title names it, scripts are not part of its text
  const page = await call("POST", "/api/sources/url", { as: "g@test.dev", body: { url: "https://example.com/cats" } });
  assert.deepEqual([page.status, page.body.name, page.body.kind], [201, "Cat page", "html"]);
  const { rows: [pageChunk] } = await pg.query(`select text from "sourceChunks" where "sourceId" = $1`, [page.body.id]);
  assert.equal(pageChunk.text, "Cats purr when calm.");

  const body = { ...input, topic: "Cats", sourceIds: [file.body.id, other.body.id, page.body.id] };
  // someone else's sources can't be used
  assert.equal((await call("POST", "/api/courses", { as: "h@test.dev", body })).status, 400);
  // sources that don't cover the topic: an error naming what's missing, no course
  const dogs = await call("POST", "/api/courses", { as: "g@test.dev", body: { ...body, topic: "Dogs" } });
  assert.deepEqual([dogs.status, dogs.body.message], [422, "Your sources don't cover this topic: dog breeds"]);

  const created = await call("POST", "/api/courses", { as: "g@test.dev", body });
  assert.equal(created.status, 201);
  assert.deepEqual([created.body.courseOutput.course.grounded, created.body.courseOutput.course.gaps], [true, []]);
  // the outline saw the cat sources first
  assert.deepEqual(lastExcerpts.map((e) => e.source), ["cats.md", "Cat page", "dogs.txt"]);
  // used sources belong to the course now: not removable on their own, not reusable
  assert.equal((await call("DELETE", `/api/sources/${file.body.id}`, { as: "g@test.dev" })).status, 404);
  assert.equal((await call("POST", "/api/courses", { as: "admin@test.dev", body })).status, 400);

  const url = `/api/courses/${created.body.courseId}`;
  assert.equal((await call("POST", `${url}/content/0`, { as: "g@test.dev" })).status, 200);
  assert.equal(lastChapterCall.options.excerpts.length, 3);
  const chapter = (await call("GET", `${url}/chapters/0`, { as: "g@test.dev" })).body;
  // [9] pointed at no excerpt, so it is dropped; [1] keeps the exact text it cites
  assert.equal(chapter.content[0].description, "Cats purr [1]. Made up .");
  assert.deepEqual(chapter.citations.map((c) => [c.n, c.source, c.page]), [[1, "cats.md", null]]);
  assert.equal(chapter.citations[0].text, "# Cats Cats sleep up to 16 hours a day.");

  // an unused source can be removed; deleting the course removes its sources and chunks
  const spare = await upload("spare.txt", "Cats again.");
  assert.equal((await call("DELETE", `/api/sources/${spare.body.id}`, { as: "h@test.dev" })).status, 404);
  assert.equal((await call("DELETE", `/api/sources/${spare.body.id}`, { as: "g@test.dev" })).status, 204);
  assert.equal((await call("DELETE", url, { as: "g@test.dev" })).status, 204);
  const { rows } = await pg.query(`select (select count(*) from sources)::int as s, (select count(*) from "sourceChunks")::int as c`);
  assert.deepEqual(rows[0], { s: 0, c: 0 });
});


test("public author profiles", async () => {
  const created = await call("POST", "/api/courses", { as: "p@test.dev", body: input });
  const url = `/api/courses/${created.body.courseId}`;
  assert.equal(created.body.authorId, "user_p");

  // drafts stay off the profile
  let page = await call("GET", "/api/profiles/user_p");
  assert.equal(page.status, 200);
  assert.deepEqual(page.body.stats, { courses: 0, learners: 0 });
  assert.equal(page.body.isOwner, false);

  await generate(url, "p@test.dev");
  await call("PUT", `${url}/progress/0`, { as: "q@test.dev" });
  await call("PUT", `${url}/progress/1`, { as: "q@test.dev" });
  await call("PUT", `${url}/progress/0`, { as: "p@test.dev" });
  page = await call("GET", "/api/profiles/user_p");
  assert.deepEqual(page.body.stats, { courses: 1, learners: 2 });
  assert.equal(page.body.courses[0].courseId, created.body.courseId);
  assert.equal(page.body.profile.name, "Name user_p");
  assert.equal(JSON.stringify(page.body).includes("p@test.dev"), false, "no emails on a public page");
  assert.equal((await call("GET", "/api/profiles/user_p", { as: "p@test.dev" })).body.isOwner, true);

  // unknown and malformed ids
  assert.equal((await call("GET", "/api/profiles/user_ghost")).status, 404);
  assert.equal((await call("GET", "/api/profiles/nope")).status, 404);
  assert.equal((await call("GET", "/api/profiles/user_a%2F..")).status, 404);

  // sync copies the Clerk name and photo onto the author's courses, and fills a missing author id
  await pg.query(`update "courseList" set "authorId" = null, username = 'Old' where "createdBy" = 'p@test.dev'`);
  assert.equal((await call("GET", "/api/profiles/user_p")).body.stats.courses, 0);
  assert.equal((await call("POST", "/api/profiles/me/sync")).status, 401);
  assert.deepEqual((await call("POST", "/api/profiles/me/sync", { as: "p@test.dev" })).body, { updated: 1 });
  page = await call("GET", "/api/profiles/user_p");
  assert.equal(page.body.courses[0].userName, "Name user_p");
  assert.equal(page.body.courses[0].userProfileImage, "img-user_p");

  // /api/me backfills the author id too
  await pg.query(`update "courseList" set "authorId" = null where "createdBy" = 'p@test.dev'`);
  assert.equal((await call("GET", "/api/me", { as: "p@test.dev" })).body.id, "user_p");
  assert.equal((await call("GET", "/api/profiles/user_p")).body.stats.courses, 1);
});
