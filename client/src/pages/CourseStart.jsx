import { useEffect, useState } from "react";
import { HiArrowLeft, HiCheck } from "react-icons/hi2";
import { useLocation, useNavigate } from "react-router-dom";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Cross1Icon, HamburgerMenuIcon } from "@radix-ui/react-icons";
import ChapterContent from "@/components/course/ChapterContent";
import ChapterListCard from "@/components/course/ChapterListCard";
import { useCourse } from "@/lib/useCourse";

// Which chapters this reader has finished, kept in the browser so it also works on shared links.
const useDoneChapters = (courseId) => {
  const key = `progress:${courseId}`;
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!courseId) return;
    try { setList(JSON.parse(localStorage.getItem(key)) ?? []); } catch { setList([]); }
  }, [courseId, key]);
  const set = new Set(list);
  return {
    has: (i) => set.has(i),
    toggle: (i) => {
      const next = set.has(i) ? list.filter((x) => x !== i) : [...list, i];
      setList(next);
      localStorage.setItem(key, JSON.stringify(next));
    },
  };
};

const CourseStart = () => {
  const { api, course, error } = useCourse();
  const [selected, setSelected] = useState(0);
  const [content, setContent] = useState();
  const [contentError, setContentError] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  // "default" means the reader was opened directly (shared link), so there is no page to go back to.
  const canGoBack = useLocation().key !== "default";
  const courseId = course?.courseId;
  const chapters = course?.courseOutput?.course?.chapters ?? [];
  const done = useDoneChapters(courseId);
  const finished = chapters.filter((_, i) => done.has(i)).length;
  const percent = chapters.length ? Math.round((finished / chapters.length) * 100) : 0;

  // "Continue" lands on the first chapter not yet marked done.
  const chapterCount = chapters.length;
  useEffect(() => {
    if (!courseId || !chapterCount) return;
    let list = [];
    try { list = JSON.parse(localStorage.getItem(`progress:${courseId}`)) ?? []; } catch { /* no progress yet */ }
    const first = Array.from({ length: chapterCount }, (_, i) => i).find((i) => !list.includes(i));
    setSelected(first ?? 0);
  }, [courseId, chapterCount]);

  useEffect(() => {
    if (!courseId) return;
    let stale = false;
    setContent();
    setContentError("");
    api.get(`/courses/${courseId}/chapters/${selected}`).then(
      (data) => !stale && setContent(data),
      (e) => !stale && setContentError(e.message)
    );
    return () => { stale = true; };
  }, [api, courseId, selected]);

  if (error) return <p className="p-10">{error}</p>;
  return (
    <div>
      <div className="md:hidden p-4">
        <button
          className="bg-primary text-white p-2 rounded-md"
          aria-label="Toggle chapters"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          {isSidebarOpen ? <Cross1Icon className="w-6 h-6" /> : <HamburgerMenuIcon className="w-6 h-6" />}
        </button>
      </div>
      <div
        className={`fixed top-0 w-64 h-screen flex flex-col bg-background border-r shadow-sm z-20 transform transition-transform md:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Button variant="ghost" className="justify-start m-2" onClick={() => (canGoBack ? navigate(-1) : navigate(`/course/${courseId}`))}>
          <HiArrowLeft /> Back
        </Button>
        <h2 className="font-medium text-lg bg-primary p-3 text-white">{course?.courseOutput?.course?.name}</h2>
        <div className="p-3 border-b">
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            <span>{finished} of {chapters.length} chapters done</span>
            <span>{percent}%</span>
          </div>
          <Progress value={percent} aria-label="Course progress" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {chapters.map((chapter, index) => (
            <div
              key={index}
              className={`cursor-pointer hover:bg-primary/10 ${selected === index ? "bg-primary/20" : ""}`}
              onClick={() => { setSelected(index); setIsSidebarOpen(false); }}
            >
              <ChapterListCard chapter={chapter} index={index} done={done.has(index)} />
            </div>
          ))}
        </div>
      </div>
      <div className="md:ml-64">
        <div className="flex justify-end px-4 pt-4 md:px-10"><ThemeToggle /></div>
        <ChapterContent chapter={chapters[selected]} content={content} showCode={course?.category?.toLowerCase() === "programming"} />
        {contentError && <p className="px-10">{contentError}</p>}
        {content && (
          <div className="flex flex-wrap gap-3 px-10 pb-10">
            <Button
              variant={done.has(selected) ? "outline" : "default"}
              onClick={() => {
                done.toggle(selected);
                if (!done.has(selected) && selected < chapters.length - 1) setSelected(selected + 1);
              }}
            >
              {done.has(selected) ? "Mark as not done" : <><HiCheck /> {selected < chapters.length - 1 ? "Mark done & next" : "Mark done"}</>}
            </Button>
          </div>
        )}
      </div>
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black opacity-50 z-10 md:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}
    </div>
  );
};

export default CourseStart;
