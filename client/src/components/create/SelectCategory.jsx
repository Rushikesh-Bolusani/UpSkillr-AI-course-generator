import { useContext } from "react";
import { HiCheckCircle, HiOutlineCodeBracket, HiOutlineHeart, HiOutlinePaintBrush } from "react-icons/hi2";
import { UserInputContext } from "@/context/UserInputContext";
import CategoryList from "@/shared/CategoryList";

const icons = { programming: HiOutlineCodeBracket, Health: HiOutlineHeart, creative: HiOutlinePaintBrush };

const SelectCategory = () => {
  const { userCourseInput, setUserCourseInput } = useContext(UserInputContext);
  return (
    <div>
      <h2 className="text-xl font-semibold">What kind of course is it?</h2>
      <p className="text-sm text-muted-foreground">Programming courses get code examples; the others don't.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3" role="radiogroup" aria-label="Category">
        {CategoryList.map((item) => {
          const Icon = icons[item.name];
          const active = userCourseInput?.category === item.name;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setUserCourseInput((prev) => ({ ...prev, category: item.name }))}
              className={`relative rounded-2xl border p-5 text-left transition hover:border-primary/50 ${active ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "bg-card"}`}
            >
              {active && <HiCheckCircle className="absolute right-4 top-4 text-xl text-primary" />}
              <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-2xl text-primary"><Icon /></span>
              <p className="mt-4 font-semibold">{item.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SelectCategory;
