import toast from "react-hot-toast";
import { HiOutlineClipboardDocument } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { courseUrl } from "@/lib/utils";
import ShareButton from "./ShareButton";

const CourseUrl = ({ courseId }) => (
  <div className="mt-4 rounded-2xl border bg-card p-4">
    <p className="text-sm font-medium">Share this course</p>
    <div className="mt-2 flex items-center gap-2">
      <input readOnly value={courseUrl(courseId)} aria-label="Course link" onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-lg border bg-muted/50 px-3 text-sm text-muted-foreground" />
      <Button variant="soft" onClick={() => navigator.clipboard.writeText(courseUrl(courseId)).then(() => toast.success("Link copied"))}>
        <HiOutlineClipboardDocument /> Copy
      </Button>
      <ShareButton courseId={courseId} />
    </div>
  </div>
);

export default CourseUrl;
