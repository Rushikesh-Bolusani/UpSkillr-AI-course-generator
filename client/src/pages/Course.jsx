import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { HiOutlineArrowPath, HiOutlineTrash } from "react-icons/hi2";
import CourseUrl from "@/components/CourseUrl";
import ChapterList from "@/components/create/ChapterList";
import CourseBasicInfo from "@/components/create/CourseBasicInfo";
import CourseDetail from "@/components/create/CourseDetail";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useCourse } from "@/lib/useCourse";
import { useCourseProgress } from "@/lib/progress";

// Owner-only: edit title, description, cover and chapters in place, regenerate content, or delete.
const OwnerActions = ({ api, course }) => {
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const remove = async () => {
    setDeleting(true);
    try {
      await api.del(`/courses/${course.courseId}`);
      toast.success("Course deleted");
      navigate("/dashboard", { replace: true });
    } catch (e) {
      toast.error(e.message);
      setDeleting(false);
    }
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed p-4">
      <p className="text-sm text-muted-foreground mr-auto">
        You own this course. Use the pencil icons to edit it, or click the cover to change it.
      </p>
      <Button asChild variant="outline">
        <Link to={`/create-course/${course.courseId}`}><HiOutlineArrowPath /> Regenerate content</Link>
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" disabled={deleting}><HiOutlineTrash /> Delete course</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this course?</AlertDialogTitle>
            <AlertDialogDescription>
              “{course.courseOutput.course.name}” and all its chapters will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const Course = () => {
  const { api, course, setCourse, error } = useCourse();
  const { done } = useCourseProgress(course?.courseId);
  const owner = Boolean(course?.isOwner);
  const total = course?.courseOutput?.course?.chapters?.length ?? 0;
  const cta = done.length === 0 ? "Start course" : done.length >= total ? "Review course" : `Continue · ${done.length}/${total}`;
  return (
    <div className="mx-auto max-w-5xl">
      {error && <p className="rounded-2xl border p-6 text-muted-foreground">{error}</p>}
      {course && (
        <>
          <PageTitle title={`${course.courseOutput.course.name} | UpSkillr`} />
          <CourseBasicInfo course={course} edit={owner} cta={course.publish ? cta : undefined} onSaved={setCourse} />
          {owner && <OwnerActions api={api} course={course} />}
          <CourseDetail course={course} />
          <CourseUrl courseId={course.courseId} />
          <ChapterList course={course} edit={owner} onSaved={setCourse} done={done} startLinks={course.publish && !owner} />
        </>
      )}
    </div>
  );
};

export default Course;
