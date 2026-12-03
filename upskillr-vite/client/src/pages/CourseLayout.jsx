import { useState } from "react";
import toast from "react-hot-toast";
import { Navigate, useNavigate } from "react-router-dom";
import ChapterList from "@/components/create/ChapterList";
import CourseBasicInfo from "@/components/create/CourseBasicInfo";
import CourseDetail from "@/components/create/CourseDetail";
import Loading from "@/components/create/Loading";
import { Button } from "@/components/ui/button";
import { useCourse } from "@/lib/useCourse";

const CourseLayout = () => {
  const { api, course, setCourse, error } = useCourse();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const generateContent = async () => {
    setLoading(true);
    try {
      await api.post(`/courses/${course.courseId}/content`);
      navigate(`/create-course/${course.courseId}/finish`, { replace: true });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (error) return <p className="p-10">{error}</p>;
  if (!course) return null;
  if (!course.isOwner) return <Navigate to={`/course/${course.courseId}`} replace />;
  return (
    <div className="w-full mt-10 px-7 md:px-20 lg:px-44">
      <h2 className="font-bold text-center text-2xl">Course Layout</h2>
      <Loading loading={loading} />
      <CourseBasicInfo course={course} onSaved={setCourse} />
      <CourseDetail course={course} />
      <ChapterList course={course} onSaved={setCourse} />
      <Button disabled={loading} onClick={generateContent} className="my-10">
        Generate Course Content
      </Button>
    </div>
  );
};

export default CourseLayout;
