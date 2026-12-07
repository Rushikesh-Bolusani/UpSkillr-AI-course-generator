import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { HiOutlineCodeBracket, HiOutlineHeart, HiOutlinePaintBrush, HiOutlineSquares2X2, HiOutlineTag } from "react-icons/hi2";
import { useApi } from "@/lib/api";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const icons = { programming: HiOutlineCodeBracket, health: HiOutlineHeart, creative: HiOutlinePaintBrush };
export const categoryLabel = (name) => name.charAt(0).toUpperCase() + name.slice(1);

// Radix Select needs a non-empty value, so "all" stands for no category filter.
const ALL = "all";

// One dropdown: "All courses" plus each category that has published courses, with counts.
// Picking one reloads the current Explore page with ?category=.
const CategoryNav = ({ className = "" }) => {
  const api = useApi();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    if (api.isLoaded) api.get("/courses/categories").then(setCategories, () => setCategories([]));
  }, [api]);

  const value = params.get("category")?.toLowerCase() || ALL;
  const total = categories.reduce((sum, c) => sum + c.count, 0);
  const Option = ({ value, Icon, label, count }) => (
    <SelectItem value={value}>
      <span className="flex items-center gap-2">
        <Icon className="text-lg" /> {label}
        <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
      </span>
    </SelectItem>
  );

  return (
    <Select
      value={value}
      onValueChange={(v) => {
        const next = new URLSearchParams(params);
        v === ALL ? next.delete("category") : next.set("category", v);
        navigate(`${pathname}${next.size ? `?${next}` : ""}`);
      }}
    >
      <SelectTrigger aria-label="Course category" className={`h-10 sm:w-60 ${className}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <Option value={ALL} Icon={HiOutlineSquares2X2} label="All courses" count={total} />
        {categories.map(({ name, count }) => (
          <Option key={name} value={name} Icon={icons[name] ?? HiOutlineTag} label={`${categoryLabel(name)} courses`} count={count} />
        ))}
      </SelectContent>
    </Select>
  );
};

export default CategoryNav;
