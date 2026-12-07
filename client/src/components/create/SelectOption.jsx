import { useContext } from "react";
import { HiMinus, HiPlus } from "react-icons/hi2";
import { UserInputContext } from "@/context/UserInputContext";

const Choice = ({ label, value, options, onChange }) => (
  <fieldset>
    <legend className="font-medium">{label}</legend>
    <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-lg px-2 py-2 text-sm transition ${value === v ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        >
          {text}
        </button>
      ))}
    </div>
  </fieldset>
);

const SelectOption = ({ maxChapters }) => {
  const { userCourseInput, setUserCourseInput } = useContext(UserInputContext);
  const set = (field, value) => setUserCourseInput((prev) => ({ ...prev, [field]: value }));
  const chapters = Number(userCourseInput?.noOfChapter) || 0;
  const setChapters = (n) => set("noOfChapter", String(Math.min(maxChapters, Math.max(1, n))));
  return (
    <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2">
      <Choice label="Level" value={userCourseInput?.level} onChange={(v) => set("level", v)} options={[["Beginner", "Beginner"], ["Intermediate", "Intermediate"], ["Advance", "Advanced"]]} />
      <Choice label="Duration" value={userCourseInput?.duration} onChange={(v) => set("duration", v)} options={[["1 Hour", "1 hour"], ["2 Hours", "2 hours"], ["More than 3 Hours", "3+ hours"]]} />
      <Choice label="Videos" value={userCourseInput?.displayVideo} onChange={(v) => set("displayVideo", v)} options={[["Yes", "Include"], ["No", "Skip"]]} />
      <fieldset>
        <legend className="font-medium">Chapters</legend>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" aria-label="Fewer chapters" onClick={() => setChapters(chapters - 1)} className="grid size-10 place-items-center rounded-xl border hover:bg-accent"><HiMinus /></button>
          <input
            type="number"
            min={1}
            max={maxChapters}
            aria-label="Number of chapters"
            value={userCourseInput?.noOfChapter ?? ""}
            onChange={(e) => set("noOfChapter", e.target.value)}
            onBlur={() => chapters && setChapters(chapters)}
            className="h-10 w-20 rounded-xl border bg-background text-center font-semibold tabular-nums"
          />
          <button type="button" aria-label="More chapters" onClick={() => setChapters(chapters + 1)} className="grid size-10 place-items-center rounded-xl border hover:bg-accent"><HiPlus /></button>
          <span className="text-xs text-muted-foreground">1 to {maxChapters}</span>
        </div>
      </fieldset>
    </div>
  );
};

export default SelectOption;
