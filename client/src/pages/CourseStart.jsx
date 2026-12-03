import { useEffect, useState } from "react";
import { Cross1Icon, HamburgerMenuIcon } from "@radix-ui/react-icons";
import ChapterContent from "@/components/course/ChapterContent";
import ChapterListCard from "@/components/course/ChapterListCard";
import { useCourse } from "@/lib/useCourse";

const CourseStart = () => {
  const { api, course, error } = useCourse();
  const [selected, setSelected] = useState(0);
  const [content, setContent] = useState();
  const [contentError, setContentError] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const courseId = course?.courseId;
  const chapters = course?.courseOutput?.course?.chapters ?? [];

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
        className={`fixed top-0 w-64 h-screen bg-white border-r shadow-sm z-20 transform transition-transform md:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <h2 className="font-medium text-lg bg-primary p-3 text-white">{course?.courseOutput?.course?.name}</h2>
        <div className="h-[calc(100%-3rem)] overflow-y-auto">
          {chapters.map((chapter, index) => (
            <div
              key={index}
              className={`cursor-pointer hover:bg-purple-50 ${selected === index ? "bg-purple-100" : ""}`}
              onClick={() => { setSelected(index); setIsSidebarOpen(false); }}
            >
              <ChapterListCard chapter={chapter} index={index} />
            </div>
          ))}
        </div>
      </div>
      <div className="md:ml-64">
        <ChapterContent chapter={chapters[selected]} content={content} />
        {contentError && <p className="px-10">{contentError}</p>}
      </div>
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black opacity-50 z-10 md:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}
    </div>
  );
};

export default CourseStart;
