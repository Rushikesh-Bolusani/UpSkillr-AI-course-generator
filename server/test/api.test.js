import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { createApp, errorHandler } from "../src/app.js";
import { HttpError } from "../src/errors.js";
import { rateLimit } from "../src/middleware/rateLimit.js";
import { cachedLookup } from "../src/middleware/auth.js";

let server, base, pg, aiFails = false, lastChapterCall;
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
      "courseOutput" json not null, "createdBy" varchar not null, username varchar, "userProfileImage" varchar,
      "courseBanner" varchar default '/course-cover.svg', publish boolean default false);
    create table chapters (id serial primary key, courseid varchar not null, "chapterId" varchar not null,
      content json not null, "videoId" varchar not null);`);
  const app = createApp({
    db: drizzle(pg),
    adminEmails: ["admin@test.dev"],
    youtube: { findVideo: async () => "vid" },
    ai: {
      courseLayout: async ({ noOfChapter, topic }) => {
        if (topic === "slow") await new Promise((r) => setTimeout(r, 50));
        return {
        name: "Py", description: "d",
        chapters: Array.from({ length: noOfChapter }, (_, i) => ({ name: `c${i}`, about: "a", duration: "5m" })),
        };
      },
      chapterContent: async (topic, chapter, options) => {
        lastChapterCall = { topic, chapter, options };
        if (aiFails) throw new HttpError(502, "AI generation failed");
        return [{ title: chapter, description: "x" }];
      },
    },
    auth: {
      middleware: () => (req, res, next) => next(),
      getUser: async (req) => (req.headers["x-user"] ? { email: req.headers["x-user"], name: "N", imageUrl: "i" } : null),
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
  assert.deepEqual((await call("GET", "/api/me", { as: "l@test.dev" })).body, { isAdmin: false, courseCount: 2, courseLimit: 2 });
  assert.equal((await call("GET", "/api/admin/users")).status, 401);
  assert.equal((await call("GET", "/api/admin/users", { as: "l@test.dev" })).status, 403);
  assert.equal((await call("GET", "/api/admin/users", { as: "Admin@test.dev" })).body[0].isAdmin, true);
  assert.equal((await call("GET", "/api/nope")).status, 404);
  const headers = (await fetch(base + "/api/health")).headers;
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(headers.get("x-content-type-options"), "nosniff");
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
