import { boolean, index, integer, json, pgTable, serial, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const CourseList = pgTable(
  "courseList",
  {
    id: serial("id").primaryKey(),
    courseId: varchar("courseId").notNull(),
    name: varchar("name").notNull(),
    category: varchar("category").notNull(),
    level: varchar("level").notNull(),
    includeVideo: varchar("includeVideo").notNull().default("Yes"),
    courseOutput: json("courseOutput").notNull(),
    createdBy: varchar("createdBy").notNull(),
    // Clerk user id of the author, for the public profile at /u/:id. Older rows get it when their author next signs in.
    authorId: varchar("authorId"),
    userName: varchar("username"),
    userProfileImage: varchar("userProfileImage"),
    courseBanner: varchar("courseBanner").default("/course-cover.svg"),
    publish: boolean("publish").default(false),
  },
  (t) => [index("courselist_courseid").on(t.courseId), index("courselist_createdby").on(t.createdBy), index("courselist_authorid").on(t.authorId)]
);

export const Chapters = pgTable(
  "chapters",
  {
    id: serial("id").primaryKey(),
    courseId: varchar("courseid").notNull(),
    chapterId: varchar("chapterId").notNull(),
    content: json("content").notNull(),
    videoId: varchar("videoId").notNull(),
    // Source-grounded chapters: [{ n, source, page, text }] for each [n] the text cites.
    citations: json("citations"),
  },
  (t) => [index("chapters_course_chapter").on(t.courseId, t.chapterId)]
);

// One row per chapter a user has marked as done.
export const Progress = pgTable(
  "progress",
  {
    id: serial("id").primaryKey(),
    userEmail: varchar("userEmail").notNull(),
    courseId: varchar("courseId").notNull(),
    chapterIndex: integer("chapterIndex").notNull(),
    completedAt: timestamp("completedAt").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("progress_user_course_chapter").on(t.userEmail, t.courseId, t.chapterIndex)]
);

// A file or web page a user uploaded to build a course from. courseId stays null until a course is created with it.
export const Sources = pgTable(
  "sources",
  {
    id: varchar("id").primaryKey(),
    userEmail: varchar("userEmail").notNull(),
    courseId: varchar("courseId"),
    name: varchar("name").notNull(),
    kind: varchar("kind").notNull(),
    url: varchar("url"),
    pages: integer("pages"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => [index("sources_course").on(t.courseId), index("sources_user").on(t.userEmail)]
);

// ~800-token pieces of a source with their embedding (unit-length vector, stored as a JSON array).
export const SourceChunks = pgTable(
  "sourceChunks",
  {
    id: serial("id").primaryKey(),
    sourceId: varchar("sourceId").notNull(),
    position: integer("position").notNull(),
    page: integer("page"),
    text: text("text").notNull(),
    embedding: json("embedding").notNull(),
  },
  (t) => [index("sourcechunks_source").on(t.sourceId)]
);

