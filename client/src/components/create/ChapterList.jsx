import { Link } from "react-router-dom";
import { HiCheck, HiOutlineClock } from "react-icons/hi2";
import EditChapter from "./EditChapter";

// `done` lists finished chapter indexes; `startLinks` makes each chapter open in the reader.
const ChapterList = ({ course, onSaved, edit = true, done = [], startLinks = false }) => (
  <section className="mt-8">
    <h2 className="text-lg font-semibold">Chapters</h2>
    <ol className="mt-4 space-y-3">
      {course?.courseOutput?.course?.chapters.map((chapter, index) => {
        const finished = done.includes(index);
        const body = (
          <div className="flex gap-4 rounded-2xl border bg-card p-4 transition hover:border-primary/40">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${finished ? "bg-emerald-500 text-white" : "bg-primary/10 text-primary"}`}>
              {finished ? <HiCheck aria-label="Finished" /> : index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-medium">
                {chapter?.name} {edit && <EditChapter index={index} course={course} onSaved={onSaved} />}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{chapter?.about}</p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground"><HiOutlineClock /> {chapter?.duration}</p>
            </div>
          </div>
        );
        return (
          <li key={index}>
            {startLinks ? <Link to={`/course/${course.courseId}/start?chapter=${index}`} className="block">{body}</Link> : body}
          </li>
        );
      })}
    </ol>
  </section>
);

export default ChapterList;
