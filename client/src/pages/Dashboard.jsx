import { Link } from "react-router-dom";
import { useUser } from "@clerk/react";
import {
  HiArrowRight,
  HiOutlineAcademicCap,
  HiOutlineBookOpen,
  HiOutlineCheckBadge,
  HiOutlineFire,
  HiPlus,
} from "react-icons/hi2";
import CourseGrid from "@/components/CourseGrid";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { useReading } from "@/lib/progress";
import { useAccount } from "@/lib/useAccount";
import { usePages } from "@/lib/usePages";

const Stat = ({ icon: Icon, label, value, tone }) => (
  <div className="rounded-2xl border bg-card p-5">
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">{label}</p>
      <span className={`grid size-9 place-items-center rounded-xl text-lg ${tone}`}><Icon /></span>
    </div>
    <p className="mt-3 text-3xl font-bold tabular-nums">{value ?? "–"}</p>
  </div>
);

const ContinueCard = ({ course, done }) => {
  const total = course.courseOutput.course.noOfChapters;
  const percent = Math.round((done.length / total) * 100);
  return (
    <Link
      to={`/course/${course.courseId}/start`}
      className="group flex min-w-0 gap-4 rounded-2xl border bg-card p-3 transition hover:border-primary/40 hover:shadow-lg"
    >
      <img src={course.courseBanner || "/course-cover.svg"} alt="" className="size-20 shrink-0 rounded-xl object-cover bg-muted" />
      <div className="min-w-0 flex-1 py-1">
        <p className="truncate font-medium group-hover:text-primary">{course.courseOutput.course.name}</p>
        <p className="text-xs text-muted-foreground">{done.length} of {total} chapters</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <HiArrowRight className="self-center text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
};

const Dashboard = () => {
  const { user } = useUser();
  const { account, isAdmin, refresh: refreshAccount } = useAccount();
  const { reading, refresh: refreshReading } = useReading();
  const pages = usePages("/courses/mine");
  const atLimit = account && !isAdmin && account.courseCount >= account.courseLimit;

  const total = (r) => r.course.courseOutput.course.noOfChapters;
  const inProgress = reading?.filter((r) => r.done.length < total(r)) ?? [];
  const completed = reading?.filter((r) => r.done.length >= total(r)).length;
  const chaptersDone = reading?.reduce((s, r) => s + r.done.length, 0);
  const done = Object.fromEntries((reading ?? []).map((r) => [r.course.courseId, r.done.length]));

  return (
    <div className="space-y-10">
      <PageTitle title="Dashboard | UpSkillr" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Welcome back</p>
          <h1 className="text-3xl font-bold tracking-tight">{user?.firstName || user?.fullName || "Learner"}</h1>
        </div>
        <Button asChild variant="startButton" size="lg">
          <Link to={atLimit ? "/dashboard/upgrade" : "/create-course"}><HiPlus /> New course</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={HiOutlineAcademicCap} label="Courses created" value={account?.courseCount} tone="bg-primary/10 text-primary" />
        <Stat icon={HiOutlineFire} label="In progress" value={reading && inProgress.length} tone="bg-amber-500/10 text-amber-500" />
        <Stat icon={HiOutlineBookOpen} label="Chapters finished" value={chaptersDone} tone="bg-sky-500/10 text-sky-500" />
        <Stat icon={HiOutlineCheckBadge} label="Courses completed" value={completed} tone="bg-emerald-500/10 text-emerald-500" />
      </div>

      {inProgress.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Continue learning</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {inProgress.slice(0, 6).map((r) => <ContinueCard key={r.course.courseId} {...r} />)}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">My courses</h2>
          {pages.data && <span className="text-sm text-muted-foreground">{pages.data.total} total</span>}
        </div>
        <CourseGrid
          {...pages}
          done={done}
          refresh={() => { pages.refresh(); refreshAccount(); refreshReading(); }}
          empty={
            <>
              <p>You haven't created a course yet.</p>
              <Button asChild variant="soft" className="mt-4"><Link to="/create-course"><HiPlus /> Create your first course</Link></Button>
            </>
          }
        />
      </section>
    </div>
  );
};

export default Dashboard;
