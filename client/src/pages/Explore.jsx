import { useSearchParams } from "react-router-dom";
import CategoryNav, { categoryLabel } from "@/components/CategoryNav";
import CourseGrid from "@/components/CourseGrid";
import { usePages } from "@/lib/usePages";

// Used at /dashboard/explore and the public /explore-course.
const Explore = () => {
  const [params] = useSearchParams();
  const category = params.get("category")?.toLowerCase() || "";
  const pages = usePages("/courses", category ? `&category=${encodeURIComponent(category)}` : "");
  return (
    <div className="flex flex-col gap-6">
      <CategoryNav />
      <div className="min-w-0">
        <h2 className="font-bold text-3xl">{category ? `${categoryLabel(category)} courses` : "Explore More Projects"}</h2>
        <p className="text-muted-foreground">Browse courses created by other learners.</p>
        <CourseGrid {...pages} displayUser />
      </div>
    </div>
  );
};

export default Explore;
