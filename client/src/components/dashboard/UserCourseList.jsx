import CourseGrid from "@/components/CourseGrid";
import { useAccount } from "@/lib/useAccount";
import { usePages } from "@/lib/usePages";

const UserCourseList = () => {
  const pages = usePages("/courses/mine");
  const { refresh } = useAccount();
  return (
    <div className="mt-5">
      <h2 className="font-medium text-xl">My Ai Courses..</h2>
      <CourseGrid {...pages} refresh={() => { pages.refresh(); refresh(); }} />
    </div>
  );
};

export default UserCourseList;
