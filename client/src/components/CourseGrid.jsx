import { Button } from "@/components/ui/button";
import CourseCard from "@/components/dashboard/CourseCard";

const CourseGrid = ({ data, error, page, setPage, refresh, displayUser }) => (
  <>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-3">
      {error ? (
        <p className="text-red-500">{error}</p>
      ) : !data ? (
        [1, 2, 3, 4, 5, 6].map((item) => (
          <div key={item} className="w-full mt-5 bg-muted animate-pulse rounded-lg h-[250px]" />
        ))
      ) : data.courses.length ? (
        data.courses.map((course) => (
          <CourseCard course={course} key={course.id} refreshData={refresh} displayUser={displayUser} />
        ))
      ) : (
        <h2 className="text-muted-foreground">No courses yet.</h2>
      )}
    </div>
    <div className="flex justify-between mt-4 items-center">
      {page > 0 && <Button onClick={() => setPage(page - 1)}>Previous Page</Button>}
      {data?.hasMore && <Button onClick={() => setPage(page + 1)}>Next Page</Button>}
    </div>
  </>
);

export default CourseGrid;
