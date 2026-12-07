import { Link } from "react-router-dom";
import { HiArrowRight, HiCheck, HiOutlineSparkles, HiPlay } from "react-icons/hi2";
import { Button } from "@/components/ui/button";

// A drawn preview of the course reader, so visitors see the product before signing up.
const ReaderPreview = () => {
  const chapters = ["What is a REST API?", "Routes and handlers", "Talking to PostgreSQL", "Auth and sessions", "Deploying your API"];
  return (
    <div className="relative mx-auto w-full max-w-3xl animate-fade-up [animation-delay:200ms]">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-primary/30 to-fuchsia-500/20 blur-2xl" aria-hidden />
      <div className="relative overflow-hidden rounded-2xl border bg-card shadow-2xl">
        <div className="flex items-center gap-1.5 border-b px-4 py-3">
          <span className="size-2.5 rounded-full bg-red-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 text-xs text-muted-foreground">Build a REST API with Node · Beginner</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[13rem_1fr]">
          <aside className="hidden sm:block border-r p-3 space-y-1">
            <div className="mb-3">
              <div className="flex justify-between text-[11px] text-muted-foreground"><span>2 of 5 done</span><span>40%</span></div>
              <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full w-2/5 rounded-full bg-primary" /></div>
            </div>
            {chapters.map((c, i) => (
              <div key={c} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${i === 2 ? "bg-primary/10 text-foreground" : "text-muted-foreground"}`}>
                <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] text-white ${i < 2 ? "bg-emerald-500" : "bg-primary/70"}`}>
                  {i < 2 ? <HiCheck /> : i + 1}
                </span>
                <span className="truncate">{c}</span>
              </div>
            ))}
          </aside>
          <div className="p-5 space-y-4 text-left">
            <div>
              <p className="text-xs font-medium text-primary">Chapter 3</p>
              <p className="font-semibold">Talking to PostgreSQL</p>
            </div>
            <div className="grid aspect-video place-items-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-950">
              <span className="grid size-12 place-items-center rounded-full bg-red-600 text-white text-xl shadow-lg"><HiPlay /></span>
            </div>
            <div className="space-y-2">
              <div className="h-2 w-11/12 rounded bg-muted" />
              <div className="h-2 w-10/12 rounded bg-muted" />
              <div className="h-2 w-7/12 rounded bg-muted" />
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-xs font-medium">Quick check · Which SQL clause filters rows?</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <span className="rounded-lg border px-2 py-1.5 text-muted-foreground">ORDER BY</span>
                <span className="rounded-lg border border-emerald-500 bg-emerald-500/10 px-2 py-1.5">WHERE ✓</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Hero = () => (
  <section className="relative overflow-hidden bg-glow">
    <div className="bg-grid absolute inset-0" aria-hidden />
    <div className="relative mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-6 sm:pt-28 text-center">
      <span className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs text-muted-foreground animate-fade-up">
        <HiOutlineSparkles className="text-primary" /> Courses written by Google Gemini, shaped by you
      </span>
      <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl animate-fade-up [animation-delay:60ms]">
        Learn anything with a course <span className="text-gradient">built for you</span>.
      </h1>
      <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground animate-fade-up [animation-delay:120ms]">
        Pick a topic, a level and a length. UpSkillr drafts the outline, writes every chapter, finds a video for each one
        and quizzes you as you go.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3 animate-fade-up [animation-delay:160ms]">
        <Button asChild size="lg" variant="startButton">
          <Link to="/create-course">Create your course <HiArrowRight /></Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/explore-course">Explore courses</Link>
        </Button>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Free to start · 2 courses on the free plan · No card needed</p>
      <div className="mt-14"><ReaderPreview /></div>
    </div>
  </section>
);

export default Hero;
