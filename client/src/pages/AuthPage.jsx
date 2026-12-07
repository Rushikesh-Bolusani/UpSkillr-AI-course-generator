import { HiCheckCircle } from "react-icons/hi2";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

const points = ["2 free courses, up to 10 chapters each", "A video and a quiz for every chapter", "Progress saved to your account"];

export default function AuthPage({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary to-fuchsia-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-grid absolute inset-0 opacity-20" aria-hidden />
        <div className="relative [&_span]:text-white"><Logo /></div>
        <div className="relative">
          <h1 className="text-4xl font-bold leading-tight">Learn anything with a course built for you.</h1>
          <ul className="mt-8 space-y-3">
            {points.map((p) => <li key={p} className="flex items-center gap-3 text-white/90"><HiCheckCircle className="text-xl" /> {p}</li>)}
          </ul>
        </div>
        <p className="relative text-sm text-white/70">Courses written by Google Gemini, shaped by you.</p>
      </section>
      <main className="relative flex flex-col items-center justify-center gap-6 p-6">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>
        <div className="lg:hidden"><Logo /></div>
        {children}
      </main>
    </div>
  );
}
