import { HiCheck, HiOutlineClock } from "react-icons/hi2";

const ChapterListCard = ({ chapter, index, done, active }) => (
  <div className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition ${active ? "bg-primary/10" : "hover:bg-accent"}`}>
    <span
      className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
        done ? "bg-emerald-500 text-white" : active ? "bg-primary text-white" : "bg-muted text-muted-foreground"
      }`}
      aria-label={done ? "Completed" : undefined}
    >
      {done ? <HiCheck /> : index + 1}
    </span>
    <div className="min-w-0">
      <p className={`text-sm leading-snug ${active ? "font-medium text-foreground" : "text-muted-foreground"}`}>{chapter?.name}</p>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><HiOutlineClock /> {chapter?.duration}</p>
    </div>
  </div>
);

export default ChapterListCard;
