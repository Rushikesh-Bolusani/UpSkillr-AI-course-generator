import { useState } from "react";
import { HiOutlineClock } from "react-icons/hi2";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import {
  HiCheck,
  HiOutlineArrowsRightLeft,
  HiOutlineBookOpen,
  HiOutlinePencilSquare,
  HiOutlinePlay,
  HiOutlineTrash,
} from "react-icons/hi2";
import UserAvatar from "@/components/UserAvatar";
import ShareButton from "@/components/ShareButton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useApi } from "@/lib/api";
import CategoryList from "@/shared/CategoryList";

const action =
  "flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-sm font-medium text-foreground shadow hover:bg-background";

const CourseCard = ({ course, refreshData, displayUser = false, done = 0 }) => {
  const api = useApi();
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Edit, move and delete live only in "My courses"; Explore (displayUser) is for browsing.
  const owner = Boolean(course?.isOwner) && !displayUser;
  const name = course?.courseOutput?.course?.name;
  const total = course?.courseOutput?.course?.noOfChapters ?? 0;

  const handleOnDelete = async () => {
    try {
      await api.del(`/courses/${course.courseId}`);
      toast.success("Course deleted");
      refreshData();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const move = async (category) => {
    setMoving(false);
    if (category.toLowerCase() === course.category?.toLowerCase()) return;
    try {
      await api.patch(`/courses/${course.courseId}`, { category });
      toast.success(`Moved to ${category}`);
      refreshData();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <article className="group/card flex flex-col overflow-hidden rounded-2xl border bg-card transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5">
      <div className="group relative">
        <Link to={"/course/" + course?.courseId} tabIndex={-1}>
          <img
            src={course?.courseBanner || "/course-cover.svg"}
            alt=""
            width={400}
            height={225}
            loading="lazy"
            className="aspect-video w-full object-cover bg-muted"
          />
        </Link>
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium capitalize shadow-sm backdrop-blur">
          {course?.category}
        </span>
        {/* Actions appear on hover or keyboard focus; on touch screens (no hover) they are always shown. */}
        <div className="absolute inset-0 flex flex-wrap content-end items-end gap-2 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-3 transition-opacity [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:hover)]:pointer-events-none group-hover:pointer-events-auto focus-within:pointer-events-auto">
          <Link to={`/course/${course?.courseId}/start`} className={`${action} bg-primary text-white hover:bg-primary/90`}>
            <HiOutlinePlay /> {done > 0 ? (done >= total ? "Review" : `Continue · ${done}/${total}`) : "Start"}
          </Link>
          {owner && (
            <>
              <Link to={`/course/${course?.courseId}`} className={action} title="Edit course">
                <HiOutlinePencilSquare /> Edit
              </Link>
              <button type="button" onClick={() => setMoving(true)} className={action} title="Move to another category">
                <HiOutlineArrowsRightLeft /> Move
              </button>
              <button
                type="button"
                onClick={() => setDeleting(true)}
                className={`${action} text-red-600 hover:text-red-700`}
                aria-label={`Delete ${name}`}
                title="Delete course"
              >
                <HiOutlineTrash />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-semibold leading-snug">
            <Link to={"/course/" + course?.courseId} className="hover:text-brand">{name}</Link>
          </h3>
          <ShareButton courseId={course?.courseId} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1"><HiOutlineBookOpen /> {total} chapters</span>
          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1"><HiOutlineClock /> {course?.courseOutput?.course?.duration}</span>
          <span className="rounded-md bg-primary/10 px-2 py-1 font-medium text-brand">{course?.level}</span>
        </div>
        {done > 0 && (
          <div className="mt-auto">
            <div className="flex justify-between text-xs text-muted-foreground"><span>{done >= total ? "Completed" : "In progress"}</span><span className="tabular-nums">{percent}%</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className={`h-full rounded-full ${done >= total ? "bg-emerald-500" : "bg-primary"}`} style={{ width: `${percent}%` }} />
            </div>
          </div>
        )}
        {displayUser && course?.userName && (
          <div className="mt-auto flex items-center gap-2 border-t pt-3 text-sm">
            {course?.userProfileImage && <UserAvatar src={course.userProfileImage} className="size-6" />}
            {course?.authorId ? (
              <Link to={`/u/${course.authorId}`} className="truncate text-muted-foreground hover:text-brand hover:underline">{course.userName}</Link>
            ) : (
              <span className="truncate text-muted-foreground">{course?.userName}</span>
            )}
          </div>
        )}
      </div>

      <Dialog open={moving} onOpenChange={setMoving}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Move course</DialogTitle>
            <DialogDescription>Pick the category “{name}” belongs in.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            {CategoryList.map(({ id, name: category }) => {
              const current = category.toLowerCase() === course?.category?.toLowerCase();
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => move(category)}
                  className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left capitalize hover:border-primary hover:bg-primary/10 ${current ? "border-primary bg-primary/10" : ""}`}
                >
                  {category}
                  {current && <HiCheck className="text-brand" aria-label="Current category" />}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this course?</AlertDialogTitle>
            <AlertDialogDescription>
              “{name}” and all its chapters will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleOnDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
};

export default CourseCard;
