import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineAcademicCap, HiOutlineBookOpen, HiOutlineFire, HiOutlineTrophy } from "react-icons/hi2";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/api";
import { useReading } from "@/lib/progress";

const days = (n) => `${n} day${n === 1 ? "" : "s"}`;

const Stat = ({ icon: Icon, label, value, hint }) => (
  <div className="rounded-2xl border bg-card p-5">
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">{label}</p>
      <Icon className="text-xl text-brand" aria-hidden />
    </div>
    <p className="mt-3 text-3xl font-bold tabular-nums">{value ?? "–"}</p>
    {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
  </div>
);

// One row per course: name, a bar on a track of the same hue, and the figure in text.
const CourseRow = ({ course, done }) => {
  const total = course.courseOutput?.course?.noOfChapters ?? 0;
  const count = Math.min(done.length, total);
  const finished = total > 0 && count >= total;
  return (
    <li className="grid gap-x-4 gap-y-1.5 py-3 sm:grid-cols-[minmax(0,16rem)_1fr_auto] sm:items-center">
      <span className="truncate text-sm font-medium" title={course.courseOutput?.course?.name}>{course.courseOutput?.course?.name}</span>
      <span className="relative h-2 rounded bg-primary/15" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded bg-primary" style={{ width: `${total ? Math.max((count / total) * 100, 2) : 0}%` }} />
      </span>
      <span className="flex items-center gap-3 text-sm tabular-nums sm:justify-end">
        <span>{count} of {total} chapters{finished && <span className="text-muted-foreground"> · Done</span>}</span>
        <Button asChild size="sm" variant="outline">
          <Link to={`/course/${course.courseId}/start`} aria-label={`${finished ? "Open" : "Continue"} ${course.courseOutput?.course?.name}`}>{finished ? "Open" : "Continue"}</Link>
        </Button>
      </span>
    </li>
  );
};

const Progress = () => {
  const api = useApi();
  const { reading } = useReading();
  const [streak, setStreak] = useState();
  useEffect(() => {
    if (api.isLoaded) api.get(`/courses/progress/streak?tz=${new Date().getTimezoneOffset()}`).then(setStreak, () => setStreak({ current: 0, longest: 0 }));
  }, [api]);

  const chapters = reading?.reduce((n, r) => n + r.done.length, 0);
  const completed = reading?.filter((r) => { const t = r.course.courseOutput?.course?.noOfChapters; return t && r.done.length >= t; }).length;

  return (
    <div className="space-y-8">
      <PageTitle title="Progress | UpSkillr" />
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your progress</h1>
        <p className="mt-1 text-muted-foreground">Chapters you've finished and the days you've kept learning.</p>
      </div>

      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={HiOutlineFire} label="Current streak" value={streak && days(streak.current)} hint="Days in a row with a finished chapter" />
        <Stat icon={HiOutlineTrophy} label="Longest streak" value={streak && days(streak.longest)} />
        <Stat icon={HiOutlineBookOpen} label="Chapters finished" value={chapters} />
        <Stat icon={HiOutlineAcademicCap} label="Courses completed" value={completed} />
      </section>

      {reading && !reading.length ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">Nothing started yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Mark a chapter as done and your courses show up here.</p>
          <Button asChild variant="outline" className="mt-4"><Link to="/dashboard">Go to your courses</Link></Button>
        </div>
      ) : (
        reading && (
          <section aria-labelledby="courses-title" className="rounded-2xl border bg-card p-6">
            <h2 id="courses-title" className="font-semibold">Courses</h2>
            <ul className="mt-2 divide-y">{reading.map((r) => <CourseRow key={r.course.courseId} course={r.course} done={r.done} />)}</ul>
          </section>
        )
      )}
    </div>
  );
};

export default Progress;
