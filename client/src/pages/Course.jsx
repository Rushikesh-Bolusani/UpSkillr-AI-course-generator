import CourseUrl from "@/components/CourseUrl";
import ChapterList from "@/components/create/ChapterList";
import CourseBasicInfo from "@/components/create/CourseBasicInfo";
import CourseDetail from "@/components/create/CourseDetail";
import PageTitle from "@/components/PageTitle";
import { useCourse } from "@/lib/useCourse";

const Course = () => {
  const { course, error } = useCourse();
  return (
    <div className="max-w-5xl mx-auto">
      <div>
        {error && <p>{error}</p>}
        {course && (
          <>
            <PageTitle title={`${course.courseOutput.course.name} | AI Course Generator`} />
            <CourseBasicInfo course={course} edit={false} />
            <CourseUrl courseId={course.courseId} />
            <CourseDetail course={course} />
            <ChapterList course={course} edit={false} />
          </>
        )}
      </div>
    </div>
  );
};

export default Course;
