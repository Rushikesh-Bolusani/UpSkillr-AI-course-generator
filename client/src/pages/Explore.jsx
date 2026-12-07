import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HiMagnifyingGlass } from "react-icons/hi2";
import CategoryNav, { categoryLabel } from "@/components/CategoryNav";
import CourseGrid from "@/components/CourseGrid";
import { useReading } from "@/lib/progress";
import { usePages } from "@/lib/usePages";

// Used at /dashboard/explore and the public /explore-course. Filters live in the URL so results can be shared.
const Explore = () => {
  const [params, setParams] = useSearchParams();
  const category = params.get("category")?.toLowerCase() || "";
  const q = params.get("q") || "";
  const [text, setText] = useState(q);

  // Search once typing pauses, not on every key.
  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() === q) return;
      const next = new URLSearchParams(params);
      text.trim() ? next.set("q", text.trim()) : next.delete("q");
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [text, q, params, setParams]);

  const query = (category ? `&category=${encodeURIComponent(category)}` : "") + (q ? `&q=${encodeURIComponent(q)}` : "");
  const pages = usePages("/courses", query);
  const { reading } = useReading();
  const done = Object.fromEntries((reading ?? []).map((r) => [r.course.courseId, r.done.length]));

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">{category ? `${categoryLabel(category)} courses` : "Explore courses"}</h1>
      <p className="mt-1 text-muted-foreground">Browse courses created by other learners. Every published course is free to read.</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search courses</span>
          <HiMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={text}
            maxLength={100}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search by title…"
            className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
        <CategoryNav />
      </div>
      <CourseGrid
        {...pages}
        displayUser
        done={done}
        empty={q ? `No courses match “${q}”.` : "No courses in this category yet."}
      />
    </div>
  );
};

export default Explore;
