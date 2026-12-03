import { Link, Navigate } from "react-router-dom";
import CourseUrl from "@/components/CourseUrl";
import CourseBasicInfo from "@/components/create/CourseBasicInfo";
import { Button } from "@/components/ui/button";
import { useCourse } from "@/lib/useCourse";

const CourseFinish = () => {
  const { course, setCourse, error } = useCourse();
  if (error) return <p className="p-10">{error}</p>;
  if (!course) return null;
  if (!course.isOwner) return <Navigate to={`/course/${course.courseId}`} replace />;
  return (
    <div className="px-10 md:px-20 lg:px-44 my-7">
      <h2 className="text-center font-bold text-2xl my-3 text-primary">
        Congrats! your course is now Ready..
      </h2>
      <CourseBasicInfo course={course} onSaved={setCourse} />
      <Link to={`/course/${course.courseId}/start`}>
        <Button className="w-full mt-5 cursor-pointer">Start</Button>
      </Link>
      <CourseUrl courseId={course.courseId} />
    </div>
  );
};

export default CourseFinish;
