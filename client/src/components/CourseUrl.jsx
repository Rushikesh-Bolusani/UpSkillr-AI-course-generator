import toast from "react-hot-toast";
import { HiOutlineClipboardDocumentCheck } from "react-icons/hi2";
import { courseUrl } from "@/lib/utils";
import ShareButton from "./ShareButton";

const CourseUrl = ({ courseId }) => (
  <>
    <h3 className="mt-3 mb-2">Course Url:</h3>
    <div className="flex items-center justify-between gap-2 text-muted-foreground border p-2 rounded-md">
      <span className="break-all">{courseUrl(courseId)}</span>
      <div className="flex gap-2">
        <HiOutlineClipboardDocumentCheck
          onClick={() =>
            navigator.clipboard.writeText(courseUrl(courseId)).then(() => toast.success("Link copied"))
          }
          className="text-2xl cursor-pointer text-primary"
        />
        <ShareButton courseId={courseId} />
      </div>
    </div>
  </>
);

export default CourseUrl;
