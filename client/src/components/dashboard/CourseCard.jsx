import { useState } from "react";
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

// Chapters this browser has marked done in the course reader (see CourseStart).
const doneCount = (courseId) => {
  try {
    return JSON.parse(localStorage.getItem(`progress:${courseId}`))?.length ?? 0;
  } catch {
    return 0;
  }
};

const action =
  "flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-sm font-medium text-foreground shadow hover:bg-background";

const CourseCard = ({ course, refreshData, displayUser = false }) => {
  const api = useApi();
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Edit, move and delete live only in "My courses"; Explore (displayUser) is for browsing.
  const owner = Boolean(course?.isOwner) && !displayUser;
  const name = course?.courseOutput?.course?.name;
  const total = course?.courseOutput?.course?.noOfChapters ?? 0;
  const done = doneCount(course?.courseId);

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

  return (
    <div className="shadow-sm rounded-md border hover:border-primary">
      <div className="group relative">
        <Link to={"/course/" + course?.courseId} tabIndex={-1}>
          <img
            src={course?.courseBanner}
            alt={name || "Course banner"}
            width={300}
            height={200}
            className="w-full h-[200px] rounded-md object-cover"
          />
        </Link>
        {/* Actions appear on hover or keyboard focus; on touch screens (no hover) they are always shown. */}
        <div className="absolute inset-0 flex flex-wrap content-end items-end gap-2 rounded-md bg-gradient-to-t from-black/70 via-black/20 to-transparent p-3 transition-opacity [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:hover)]:pointer-events-none group-hover:pointer-events-auto focus-within:pointer-events-auto">
          <Link to={`/course/${course?.courseId}/start`} className={`${action} bg-primary text-white hover:bg-primary/90`}>
            <HiOutlinePlay /> {done > 0 ? `Continue · ${done}/${total}` : "Start"}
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
      <div className="p-2">
        <h2 className="font-medium text-lg flex items-center justify-between gap-2">
          <Link to={"/course/" + course?.courseId} className="hover:underline">{name}</Link>
          <ShareButton courseId={course?.courseId} />
        </h2>

        <p className="text-sm text-muted-foreground my-1">{course?.category}</p>
        <div className="flex items-center justify-between">
          <h2 className="flex gap-2 items-center p-1 bg-primary/10 text-primary text-sm rounded-sm">
            <HiOutlineBookOpen /> {total}
            -Chapters
          </h2>
          <h2 className="text-sm bg-primary/10 text-primary p-1 rounded-sm ">
            {course?.level}
          </h2>
        </div>
        {displayUser && course?.userProfileImage && (
          <div className="flex items-center gap-2 mt-2">
            <img
              src={course?.userProfileImage}
              alt=""
              width={30}
              height={30}
              className="rounded-full"
            />
            <h2>{course?.userName}</h2>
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
                  {current && <HiCheck className="text-primary" aria-label="Current category" />}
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
    </div>
  );
};

export default CourseCard;
