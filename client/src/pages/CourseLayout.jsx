import { useRef, useState } from "react";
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
  const [progress, setProgress] = useState(null);
  // Chapters already written in this visit, so a retry after a failure only does the rest.
  const written = useRef(new Set());
  const navigate = useNavigate();

  const onSaved = (updated) => {
    // A renamed chapter needs new content, so start over; a new cover doesn't change any chapter.
    if (JSON.stringify(updated.courseOutput) !== JSON.stringify(course.courseOutput)) {
      written.current.clear();
      setProgress(null);
    }
    setCourse(updated);
  };

  const generateContent = async () => {
    const total = course.courseOutput.course.chapters.length;
    const todo = Array.from({ length: total }, (_, i) => i).filter((i) => !written.current.has(i));
    const report = () => setProgress({ done: written.current.size, total });
    let next = 0;
    // Two chapters at a time: faster than one, and gentle on Gemini's per-minute quota.
    const worker = async () => {
      while (next < todo.length) {
        const i = todo[next++];
        try {
          await api.post(`/courses/${course.courseId}/content/${i}`);
        } catch (e) {
          next = todo.length; // stop the other worker too
          throw e;
        }
        written.current.add(i);
        report();
      }
    };
    setLoading(true);
    report();
    try {
      await Promise.all([worker(), worker()]);
      await api.post(`/courses/${course.courseId}/publish`);
      navigate(`/create-course/${course.courseId}/finish`, { replace: true });
    } catch (e) {
      toast.error(`${e.message} ${written.current.size} of ${total} chapters are saved. Click the button again to finish the rest.`, { duration: 8000 });
    } finally {
      setLoading(false);
    }
  };
  const partial = !loading && progress && progress.done > 0 && progress.done < progress.total;

  if (error) return <p className="p-10">{error}</p>;
  if (!course) return null;
  if (!course.isOwner) return <Navigate to={`/course/${course.courseId}`} replace />;
  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="font-bold text-center text-2xl">Course Layout</h2>
      <Loading loading={loading} progress={progress} />
      <CourseBasicInfo course={course} onSaved={onSaved} />
      <CourseDetail course={course} />
      <ChapterList course={course} onSaved={onSaved} />
      <Button disabled={loading} onClick={generateContent} className="my-10">
        {partial ? `Continue generating (${progress.done}/${progress.total})` : "Generate Course Content"}
      </Button>
    </div>
  );
};

export default CourseLayout;
