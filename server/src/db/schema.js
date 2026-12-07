import { boolean, index, integer, json, pgTable, serial, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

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
    userName: varchar("username"),
    userProfileImage: varchar("userProfileImage"),
    courseBanner: varchar("courseBanner").default("/course-cover.svg"),
    publish: boolean("publish").default(false),
  },
  (t) => [index("courselist_courseid").on(t.courseId), index("courselist_createdby").on(t.createdBy)]
);

export const Chapters = pgTable(
  "chapters",
  {
    id: serial("id").primaryKey(),
    courseId: varchar("courseid").notNull(),
    chapterId: varchar("chapterId").notNull(),
    content: json("content").notNull(),
    videoId: varchar("videoId").notNull(),
    // Practice questions, made on first request; regenerating the chapter writes a new row without one.
    quiz: json("quiz"),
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
