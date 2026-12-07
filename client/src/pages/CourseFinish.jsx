import { Navigate } from "react-router-dom";
import CourseUrl from "@/components/CourseUrl";
import CourseBasicInfo from "@/components/create/CourseBasicInfo";
import { useCourse } from "@/lib/useCourse";

const CourseFinish = () => {
  const { course, setCourse, error } = useCourse();
  if (error) return <p className="p-10">{error}</p>;
  if (!course) return null;
  if (!course.isOwner) return <Navigate to={`/course/${course.courseId}`} replace />;
  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-500/10 text-3xl">🎉</span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Your course is ready</h1>
        <p className="mt-1 text-muted-foreground">Every chapter is written and the course is now public. Share it or start learning.</p>
      </div>
      <CourseBasicInfo course={course} onSaved={setCourse} cta="Start learning" />
      <CourseUrl courseId={course.courseId} />
    </div>
  );
};

export default CourseFinish;
