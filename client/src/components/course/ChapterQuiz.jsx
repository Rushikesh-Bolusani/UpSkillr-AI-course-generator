import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { HiCheckCircle, HiOutlineLightBulb, HiXCircle } from "react-icons/hi2";
import { Button } from "@/components/ui/button";

// Five questions written from this chapter. Made on first request, then saved for every reader.
const ChapterQuiz = ({ api, courseId, index, saved }) => {
  const { isSignedIn } = useAuth();
  const [quiz, setQuiz] = useState(saved);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => { setQuiz(saved); setAnswers({}); setChecked(false); setStatus(""); }, [saved, index]);

  const load = async () => {
    setStatus("loading");
    try {
      setQuiz(await api.post(`/courses/${courseId}/chapters/${index}/quiz`));
      setStatus("");
    } catch (e) {
      setStatus(e.message);
    }
  };

  const score = quiz ? quiz.filter((q, i) => answers[i] === q.answer).length : 0;

  return (
    <section className="mx-auto mt-8 max-w-3xl rounded-2xl border bg-card p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-amber-500/10 text-xl text-amber-500"><HiOutlineLightBulb /></span>
        <div>
          <h2 className="font-semibold">Check your understanding</h2>
          <p className="text-sm text-muted-foreground">Five quick questions about this chapter.</p>
        </div>
      </div>

      {!quiz ? (
        <div className="mt-5">
          {isSignedIn ? (
            <Button variant="soft" onClick={load} disabled={status === "loading"}>
              {status === "loading" ? "Writing your quiz…" : "Take the quiz"}
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground"><Link to="/sign-in" className="text-primary hover:underline">Sign in</Link> to take quizzes and save your progress.</p>
          )}
          {status && status !== "loading" && <p className="mt-2 text-sm text-destructive">{status}</p>}
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {quiz.map((q, i) => (
            <fieldset key={i}>
              <legend className="font-medium">{i + 1}. {q.question}</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((option, o) => {
                  const picked = answers[i] === o;
                  const right = checked && o === q.answer;
                  const wrong = checked && picked && o !== q.answer;
                  return (
                    <button
                      key={o}
                      type="button"
                      disabled={checked}
                      aria-pressed={picked}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: o }))}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                        right ? "border-emerald-500 bg-emerald-500/10" : wrong ? "border-red-500 bg-red-500/10" : picked ? "border-primary bg-primary/10" : "hover:border-primary/50"
                      }`}
                    >
                      {option}
                      {right && <HiCheckCircle className="shrink-0 text-emerald-500" />}
                      {wrong && <HiXCircle className="shrink-0 text-red-500" />}
                    </button>
                  );
                })}
              </div>
              {checked && q.explanation && <p className="mt-2 text-sm text-muted-foreground">{q.explanation}</p>}
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-3 border-t pt-5">
            {checked ? (
              <>
                <p className="font-semibold">
                  You scored {score}/{quiz.length} {score === quiz.length ? "🎉" : ""}
                </p>
                <Button variant="outline" onClick={() => { setAnswers({}); setChecked(false); }}>Try again</Button>
              </>
            ) : (
              <Button onClick={() => setChecked(true)} disabled={Object.keys(answers).length < quiz.length}>
                Check answers ({Object.keys(answers).length}/{quiz.length})
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default ChapterQuiz;
