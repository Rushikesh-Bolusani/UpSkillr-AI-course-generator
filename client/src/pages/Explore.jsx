import CourseGrid from "@/components/CourseGrid";
import { usePages } from "@/lib/usePages";

const Explore = () => (
  <div>
    <h2 className="font-bold text-3xl">Explore More Projects</h2>
    <p>Explore more project build with AI by other users</p>
    <CourseGrid {...usePages("/courses")} displayUser />
  </div>
);

export default Explore;
