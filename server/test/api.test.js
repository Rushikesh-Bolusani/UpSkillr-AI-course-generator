import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { createApp, errorHandler } from "../src/app.js";
import { HttpError } from "../src/errors.js";

let server, base, aiFails = false;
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
  const pg = new PGlite();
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
      courseLayout: async ({ noOfChapter }) => ({
        name: "Py", description: "d",
        chapters: Array.from({ length: noOfChapter }, (_, i) => ({ name: `c${i}`, about: "a", duration: "5m" })),
      }),
      chapterContent: async (topic, chapter) => {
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
  for (const [m, p] of [["PATCH", ""], ["PATCH", "/chapters/0"], ["POST", "/content"], ["DELETE", ""]])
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
  assert.equal((await call("POST", `${url}/content`, { as: "a@test.dev" })).status, 502);
  aiFails = false;
  assert.equal((await call("GET", url)).status, 404);

  // generation publishes only this course, and re-running does not duplicate chapters
  const draft = await call("POST", "/api/courses", { as: "c@test.dev", body: input });
  await call("POST", `${url}/content`, { as: "a@test.dev" });
  assert.equal((await call("POST", `${url}/content`, { as: "a@test.dev" })).body.publish, true);
  assert.equal((await call("GET", `/api/courses/${draft.body.courseId}`)).status, 404);
  const content = await call("GET", `${url}/chapters/0`);
  assert.equal(content.body.videoId, "vid");
  assert.equal(content.body.content[0].title, "c0");
  assert.equal((await call("GET", "/api/courses")).body.courses.length, 1);

  assert.equal((await call("DELETE", url, { as: "a@test.dev" })).status, 204);
  assert.equal((await call("GET", `${url}/chapters/0`)).status, 404);
});

test("limits, validation and admin access", async () => {
  const create = (as, body = input) => call("POST", "/api/courses", { as, body });
  assert.equal((await create("l@test.dev", { ...input, noOfChapter: 11 })).status, 400);
  assert.equal((await create("l@test.dev", { ...input, topic: { a: 1 } })).status, 400);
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
});
