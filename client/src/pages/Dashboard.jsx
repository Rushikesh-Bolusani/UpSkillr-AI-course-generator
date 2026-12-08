import { Link } from "react-router-dom";
import { HiArrowRight, HiPlus } from "react-icons/hi2";
import CourseGrid from "@/components/CourseGrid";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { useReading } from "@/lib/progress";
import { useAccount } from "@/lib/useAccount";
import { usePages } from "@/lib/usePages";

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
        <p className="truncate font-medium group-hover:text-brand">{course.courseOutput.course.name}</p>
        <p className="text-xs text-muted-foreground">{done.length} of {total} chapters</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <HiArrowRight className="self-center text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand" />
    </Link>
  );
};

const Dashboard = () => {
  const { refresh: refreshAccount } = useAccount();
  const { reading, refresh: refreshReading } = useReading();
  const pages = usePages("/courses/mine");

  const total = (r) => r.course.courseOutput.course.noOfChapters;
  const inProgress = reading?.filter((r) => r.done.length < total(r)) ?? [];
  const done = Object.fromEntries((reading ?? []).map((r) => [r.course.courseId, r.done.length]));

  return (
    <div className="space-y-10">
      <PageTitle title="Dashboard | UpSkillr" />
      <h1 className="sr-only">Dashboard</h1>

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
