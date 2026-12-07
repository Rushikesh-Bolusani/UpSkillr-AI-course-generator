import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { HiArrowLeft, HiArrowRight, HiBars3, HiCheck, HiOutlineTrophy, HiXMark } from "react-icons/hi2";
import ChapterContent from "@/components/course/ChapterContent";
import ChapterListCard from "@/components/course/ChapterListCard";
import ChapterQuiz from "@/components/course/ChapterQuiz";
import PageTitle from "@/components/PageTitle";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useCourseProgress } from "@/lib/progress";
import { useCourse } from "@/lib/useCourse";

const CourseStart = () => {
  const { api, course, error } = useCourse();
  const [params] = useSearchParams();
  const [selected, setSelected] = useState(null);
  const [content, setContent] = useState();
  const [contentError, setContentError] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  // "default" means the reader was opened directly (shared link), so there is no page to go back to.
  const canGoBack = useLocation().key !== "default";
  const courseId = course?.courseId;
  const chapters = course?.courseOutput?.course?.chapters ?? [];
  const progress = useCourseProgress(courseId);
  const isDone = (i) => progress.done.includes(i);
  const finished = chapters.filter((_, i) => isDone(i)).length;
  const percent = chapters.length ? Math.round((finished / chapters.length) * 100) : 0;
  const complete = chapters.length > 0 && finished === chapters.length;

  // Open the chapter from ?chapter=, else the first one not yet finished.
  const chapterCount = chapters.length;
  useEffect(() => {
    if (!chapterCount || !progress.loaded || selected !== null) return;
    const asked = Number(params.get("chapter"));
    const first = Array.from({ length: chapterCount }, (_, i) => i).find((i) => !progress.done.includes(i));
    setSelected(Number.isInteger(asked) && asked >= 0 && asked < chapterCount && params.has("chapter") ? asked : first ?? 0);
  }, [chapterCount, progress.loaded, progress.done, params, selected]);

  useEffect(() => {
    if (!courseId || selected === null) return;
    let stale = false;
    setContent();
    setContentError("");
    window.scrollTo({ top: 0 });
    api.get(`/courses/${courseId}/chapters/${selected}`).then(
      (data) => !stale && setContent(data),
      (e) => !stale && setContentError(e.message)
    );
    return () => { stale = true; };
  }, [api, courseId, selected]);

  const go = (i) => { if (i >= 0 && i < chapters.length) { setSelected(i); setIsSidebarOpen(false); } };

  // ← and → move between chapters, unless the reader is typing somewhere.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") go(selected + 1);
      if (e.key === "ArrowLeft") go(selected - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const markDone = () => {
    const wasDone = isDone(selected);
    progress.toggle(selected);
    if (!wasDone && selected < chapters.length - 1) go(selected + 1);
  };

  if (error) return <p className="p-10">{error}</p>;
  return (
    <div className="min-h-screen">
      <PageTitle title={`${course?.courseOutput?.course?.name ?? "Course"} | UpSkillr`} />
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r bg-background transition-transform md:translate-x-0 ${
          isSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b p-3">
          <Button variant="ghost" size="sm" onClick={() => (canGoBack ? navigate(-1) : navigate(`/course/${courseId}`))}>
            <HiArrowLeft /> Back
          </Button>
          <button type="button" className="rounded-lg p-2 text-xl hover:bg-accent md:hidden" aria-label="Close chapters" onClick={() => setIsSidebarOpen(false)}>
            <HiXMark />
          </button>
        </div>
        <div className="space-y-3 border-b p-4">
          <Link to={`/course/${courseId}`} className="line-clamp-2 font-semibold leading-snug hover:text-primary">{course?.courseOutput?.course?.name}</Link>
          <div>
            <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
              <span>{finished} of {chapters.length} chapters done</span>
              <span className="tabular-nums">{percent}%</span>
            </div>
            <Progress value={percent} aria-label="Course progress" className="h-1.5" />
          </div>
        </div>
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2" aria-label="Chapters">
          {chapters.map((chapter, index) => (
            <button key={index} type="button" className="block w-full text-left" aria-current={selected === index ? "page" : undefined} onClick={() => go(index)}>
              <ChapterListCard chapter={chapter} index={index} done={isDone(index)} active={selected === index} />
            </button>
          ))}
        </nav>
      </aside>
      {isSidebarOpen && <div className="fixed inset-0 z-20 bg-black/50 md:hidden" onClick={() => setIsSidebarOpen(false)} />}

      <div className="md:pl-72">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur-lg md:px-8">
          <button type="button" className="rounded-lg p-2 text-xl hover:bg-accent md:hidden" aria-label="Show chapters" onClick={() => setIsSidebarOpen(true)}>
            <HiBars3 />
          </button>
          <p className="hidden text-sm text-muted-foreground md:block">Tip: press the arrow keys to move between chapters</p>
          <ThemeToggle />
        </header>

        <main className="px-4 py-8 md:px-8">
          {selected !== null && chapters[selected] && (
            <>
              <ChapterContent
                chapter={chapters[selected]}
                content={content}
                index={selected}
                total={chapters.length}
                showCode={course?.category?.toLowerCase() === "programming"}
              />
              {contentError && <p className="mx-auto mt-6 max-w-3xl text-destructive">{contentError}</p>}
              {content && <ChapterQuiz api={api} courseId={courseId} index={selected} saved={content.quiz} />}

              {content && (
                <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-between gap-3 border-t pt-6">
                  <Button variant="outline" disabled={selected === 0} onClick={() => go(selected - 1)}><HiArrowLeft /> Previous</Button>
                  <div className="flex gap-3">
                    <Button variant={isDone(selected) ? "outline" : "default"} onClick={markDone}>
                      {isDone(selected) ? "Mark as not done" : <><HiCheck /> {selected < chapters.length - 1 ? "Mark done & next" : "Mark done"}</>}
                    </Button>
                    {selected < chapters.length - 1 && (
                      <Button variant="ghost" onClick={() => go(selected + 1)}>Next <HiArrowRight /></Button>
                    )}
                  </div>
                </div>
              )}

              {complete && (
                <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-br from-primary to-fuchsia-600 p-6 text-white">
                  <HiOutlineTrophy className="text-4xl" />
                  <div className="flex-1">
                    <p className="text-lg font-semibold">You finished the course!</p>
                    <p className="text-sm text-white/80">Every chapter is marked done. Grab your certificate.</p>
                  </div>
                  <Button asChild className="bg-white text-primary hover:bg-white/90">
                    <Link to={`/course/${courseId}/certificate`}>View certificate</Link>
                  </Button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default CourseStart;
