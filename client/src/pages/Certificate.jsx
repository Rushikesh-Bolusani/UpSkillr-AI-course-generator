import { Link } from "react-router-dom";
import { useUser } from "@clerk/react";
import { HiArrowLeft, HiOutlinePrinter } from "react-icons/hi2";
import { Wordmark } from "@/components/Logo";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { useCourseProgress } from "@/lib/progress";
import { useCourse } from "@/lib/useCourse";

// A certificate the reader can print or save as PDF (browser print dialog). Shown only once every chapter is done.
const Certificate = () => {
  const { course, error } = useCourse();
  const { user, isSignedIn } = useUser();
  const { done, loaded } = useCourseProgress(course?.courseId);
  const info = course?.courseOutput?.course;
  const complete = info && done.length >= info.chapters.length;

  if (error) return <p className="p-10">{error}</p>;
  if (!course || !loaded) return null;
  if (!isSignedIn || !complete)
    return (
      <div className="mx-auto max-w-lg p-10 text-center">
        <h1 className="text-2xl font-bold">Certificate not available yet</h1>
        <p className="mt-2 text-muted-foreground">
          {isSignedIn ? `Finish all ${info.chapters.length} chapters of this course to get your certificate.` : "Sign in and finish the course to get your certificate."}
        </p>
        <Button asChild className="mt-6"><Link to={`/course/${course.courseId}/start`}>Go to the course</Link></Button>
      </div>
    );

  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-10 print:bg-white print:p-0">
      <PageTitle title={`Certificate · ${info.name}`} />
      <div className="no-print mx-auto mb-6 flex max-w-4xl justify-between">
        <Button asChild variant="ghost"><Link to={`/course/${course.courseId}/start`}><HiArrowLeft /> Back to course</Link></Button>
        <Button onClick={() => window.print()}><HiOutlinePrinter /> Print or save as PDF</Button>
      </div>
      <div className="mx-auto aspect-[1.414] max-w-4xl rounded-2xl bg-white p-3 text-zinc-900 shadow-2xl print:shadow-none">
        <div className="flex h-full flex-col items-center justify-center rounded-xl border-4 border-double border-violet-300 px-8 text-center">
          <Wordmark className="text-3xl" />
          <p className="mt-6 text-sm font-medium uppercase tracking-[0.3em] text-violet-600">Certificate of completion</p>
          <p className="mt-6 text-zinc-500">This certifies that</p>
          <p className="mt-2 text-4xl font-bold sm:text-5xl">{user.fullName || user.username}</p>
          <p className="mt-6 text-zinc-500">has completed all {info.chapters.length} chapters of</p>
          <p className="mt-2 max-w-2xl text-2xl font-semibold text-violet-700">{info.name}</p>
          <p className="mt-1 text-sm capitalize text-zinc-500">{course.level} · {course.category}</p>
          <div className="mt-10 flex w-full max-w-xl justify-between border-t pt-4 text-xs text-zinc-500">
            <span>{new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</span>
            <span>UpSkillr</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Certificate;
