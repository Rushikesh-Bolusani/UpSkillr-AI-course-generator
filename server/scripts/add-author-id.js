// One-off, additive migration: the authorId column and its index on courseList.
// Run: node --env-file=.env scripts/add-author-id.js   (safe to run twice)
// Not db:push, because push would also drop the old quiz tables still in the database.
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
await sql`alter table "courseList" add column if not exists "authorId" varchar`;
await sql`create index if not exists courselist_authorid on "courseList" ("authorId")`;
const [{ missing }] = await sql`select count(*)::int as missing from "courseList" where "authorId" is null`;
console.log(`authorId ready; ${missing} older courses get it when their author next signs in`);
