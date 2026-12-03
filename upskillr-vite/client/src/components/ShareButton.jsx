import { HiOutlineShare } from "react-icons/hi";
import { courseUrl } from "@/lib/utils";

const ShareButton = ({ courseId }) =>
  navigator.share ? (
    <HiOutlineShare
      onClick={() =>
        navigator
          .share({ title: "Check out this course!", url: courseUrl(courseId) })
          .catch(() => {})
      }
      className="text-2xl cursor-pointer text-primary"
      title="Share URL"
    />
  ) : null;

export default ShareButton;
