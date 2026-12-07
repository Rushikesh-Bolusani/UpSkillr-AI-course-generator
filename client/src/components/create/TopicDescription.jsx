import { useContext } from "react";
import { UserInputContext } from "@/context/UserInputContext";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const ideas = {
  programming: ["Python for data analysis", "React from scratch", "SQL for beginners", "Git and GitHub"],
  Health: ["Strength training basics", "Healthy meal prep", "Better sleep habits", "Yoga for beginners"],
  creative: ["Digital illustration", "Video editing basics", "Music theory", "Creative writing"],
};

const TopicDescription = () => {
  const { userCourseInput, setUserCourseInput } = useContext(UserInputContext);
  const set = (field, value) => setUserCourseInput((prev) => ({ ...prev, [field]: value }));
  const topic = userCourseInput?.topic ?? "";
  const description = userCourseInput?.description ?? "";
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <label htmlFor="topic" className="text-xl font-semibold">What do you want to learn?</label>
        <p className="text-sm text-muted-foreground">A short topic works best, like a course title.</p>
        <Input id="topic" className="mt-3 h-12 text-base" placeholder="e.g. Python for data analysis" maxLength={200} value={topic} onChange={(e) => set("topic", e.target.value)} autoFocus />
        <div className="mt-3 flex flex-wrap gap-2">
          {(ideas[userCourseInput?.category] ?? []).map((idea) => (
            <button key={idea} type="button" onClick={() => set("topic", idea)} className="rounded-full border px-3 py-1 text-xs text-muted-foreground hover:border-primary hover:text-primary">
              {idea}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="description" className="font-medium">Anything specific to include? <span className="font-normal text-muted-foreground">(optional)</span></label>
        <Textarea
          id="description"
          className="mt-2 min-h-28"
          placeholder="e.g. Focus on pandas and charts, skip the basics of Python syntax."
          maxLength={2000}
          value={description}
          onChange={(e) => set("description", e.target.value)}
        />
        <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">{description.length}/2000</p>
      </div>
    </div>
  );
};

export default TopicDescription;
