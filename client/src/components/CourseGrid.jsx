import { HiOutlineBookOpen } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import CourseCard from "@/components/dashboard/CourseCard";

// `done` maps courseId -> finished chapters, from useReading().
const CourseGrid = ({ data, error, page, setPage, refresh, displayUser, done = {}, empty }) => (
  <>
    <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {error ? (
        <p className="text-destructive">{error}</p>
      ) : !data ? (
        [1, 2, 3].map((item) => (
          <div key={item} className="overflow-hidden rounded-2xl border">
            <div className="aspect-video animate-pulse bg-muted" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))
      ) : data.courses.length ? (
        data.courses.map((course) => (
          <CourseCard course={course} key={course.id} refreshData={refresh} displayUser={displayUser} done={done[course.courseId] ?? 0} />
        ))
      ) : (
        <div className="col-span-full grid place-items-center rounded-2xl border border-dashed p-12 text-center">
          <HiOutlineBookOpen className="text-4xl text-muted-foreground" />
          <div className="mt-3 text-muted-foreground">{empty ?? "No courses yet."}</div>
        </div>
      )}
    </div>
    {(page > 0 || data?.hasMore) && (
      <div className="mt-6 flex items-center justify-between">
        <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
        <span className="text-sm text-muted-foreground">Page {page + 1}</span>
        <Button variant="outline" disabled={!data?.hasMore} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    )}
  </>
);

export default CourseGrid;
