import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  HiArrowRight,
  HiOutlineAcademicCap,
  HiOutlineArrowPath,
  HiOutlineChartBar,
  HiOutlineGlobeAlt,
  HiOutlineListBullet,
  HiOutlinePencilSquare,
  HiOutlinePlayCircle,
  HiOutlineQuestionMarkCircle,
  HiOutlineRocketLaunch,
} from "react-icons/hi2";
import CourseCard from "@/components/dashboard/CourseCard";
import PageTitle from "@/components/PageTitle";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import Hero from "@/components/site/Hero";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/api";

const features = [
  { icon: HiOutlineListBullet, title: "An outline in seconds", text: "Describe what you want to learn and get a chapter plan matched to your level and time." },
  { icon: HiOutlinePencilSquare, title: "You stay the editor", text: "Rename chapters, rewrite descriptions and change the cover before any content is written." },
  { icon: HiOutlinePlayCircle, title: "A video for every chapter", text: "Each chapter comes with a matching YouTube lesson, so you can read or watch." },
  { icon: HiOutlineQuestionMarkCircle, title: "Quizzes that check you", text: "Five questions per chapter, written from the chapter itself, with explanations." },
  { icon: HiOutlineChartBar, title: "Progress that follows you", text: "Mark chapters done and pick up where you stopped, on any device." },
  { icon: HiOutlineGlobeAlt, title: "Share and explore", text: "Publish with one link, and browse courses other learners made." },
];

const steps = [
  { icon: HiOutlineAcademicCap, title: "Choose a topic", text: "Pick a category, describe the course, then set the level, duration and number of chapters." },
  { icon: HiOutlineArrowPath, title: "Review the outline", text: "Gemini drafts the chapters. Edit anything that doesn't fit, then generate the content." },
  { icon: HiOutlineRocketLaunch, title: "Start learning", text: "Read, watch, take the quizzes and track your progress. Share the course when you're done." },
];

const faqs = [
  ["Is it free?", "Yes. Every account can create 2 courses for free, and reading or exploring courses is always free."],
  ["Where does the content come from?", "Google Gemini writes the outline and each chapter. Videos are matched from YouTube. Always check important facts against other sources."],
  ["Can I edit a course after it's generated?", "Yes. Owners can rename the course and its chapters, change the cover, move it to another category, regenerate content or delete it."],
  ["Who can see my courses?", "A course becomes public once all its chapters are written. Anyone with the link can read it, and it shows up in Explore."],
];

// Live numbers from the public catalogue.
const useCatalogue = () => {
  const api = useApi();
  const [state, setState] = useState({ total: null, categories: 0, latest: [] });
  useEffect(() => {
    if (!api.isLoaded) return;
    Promise.all([api.get("/courses/categories"), api.get("/courses?page=0")]).then(
      ([cats, page]) =>
        setState({ total: cats.reduce((s, c) => s + c.count, 0), categories: cats.length, latest: page.courses.slice(0, 3) }),
      () => {}
    );
  }, [api]);
  return state;
};

const Section = ({ id, eyebrow, title, text, children }) => (
  <section id={id} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-medium text-primary">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-muted-foreground">{text}</p>}
    </div>
    <div className="mt-12">{children}</div>
  </section>
);

const Home = () => {
  const { total, categories, latest } = useCatalogue();
  // The router doesn't scroll to "#how-it-works" by itself.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  const stats = [
    [total ?? "–", "public courses"],
    [categories || "–", "categories"],
    ["30", "chapters max per course"],
    ["5", "quiz questions per chapter"],
  ];
  return (
    <>
      <PageTitle title="UpSkillr | AI courses on any topic" />
      <Header />
      <main>
        <Hero />

        <div className="border-y bg-muted/30">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
            {stats.map(([value, label]) => (
              <div key={label} className="text-center">
                <dt className="sr-only">{label}</dt>
                <dd className="text-3xl font-bold tabular-nums">{value}</dd>
                <dd className="text-sm text-muted-foreground">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Section eyebrow="Features" title="Everything a course needs" text="From the first outline to the last quiz, in one place.">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="group rounded-2xl border bg-card p-6 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
                <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-2xl text-primary transition group-hover:bg-primary group-hover:text-white">
                  <Icon />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </Section>

        <div className="bg-muted/30 border-y">
          <Section id="how-it-works" eyebrow="How it works" title="From idea to course in three steps">
            <ol className="grid gap-6 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="relative rounded-2xl border bg-card p-6">
                  <span className="absolute right-5 top-4 text-5xl font-bold text-muted-foreground/15">{i + 1}</span>
                  <Icon className="text-3xl text-primary" />
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        {latest.length > 0 && (
          <Section eyebrow="Community" title="Fresh from other learners" text="Every published course is free to read.">
            <div className="grid gap-5 md:grid-cols-3">
              {latest.map((course) => <CourseCard key={course.id} course={course} displayUser />)}
            </div>
            <div className="mt-8 text-center">
              <Button asChild variant="outline"><Link to="/explore-course">See all courses <HiArrowRight /></Link></Button>
            </div>
          </Section>
        )}

        <Section eyebrow="FAQ" title="Questions, answered">
          <div className="mx-auto max-w-3xl divide-y rounded-2xl border bg-card">
            {faqs.map(([q, a]) => (
              <details key={q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium">
                  {q}
                  <span className="text-xl text-muted-foreground transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </Section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-fuchsia-600 px-6 py-14 text-center text-white">
            <div className="bg-grid absolute inset-0 opacity-20" aria-hidden />
            <h2 className="relative text-3xl font-bold sm:text-4xl">What do you want to learn next?</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-white/80">Your first course takes about a minute to outline.</p>
            <Button asChild size="lg" className="relative mt-8 bg-white text-primary hover:bg-white/90">
              <Link to="/create-course">Create a course <HiArrowRight /></Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default Home;
