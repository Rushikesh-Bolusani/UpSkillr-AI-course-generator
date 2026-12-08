import { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { HiArrowLeft, HiArrowRight, HiCheck, HiOutlineSparkles } from "react-icons/hi2";
import Loading from "@/components/create/Loading";
import SelectCategory from "@/components/create/SelectCategory";
import SelectOption from "@/components/create/SelectOption";
import SelectSources from "@/components/create/SelectSources";
import TopicDescription from "@/components/create/TopicDescription";
import PageTitle from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { UserInputContext } from "@/context/UserInputContext";
import { useApi } from "@/lib/api";
import { useAccount } from "@/lib/useAccount";
import CategoryList from "@/shared/CategoryList";

const steps = ["Category", "Topic", "Sources", "Options"];

const CreateCourse = () => {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const { userCourseInput: input, setUserCourseInput } = useContext(UserInputContext);
  const { account, isAdmin } = useAccount();
  const api = useApi();
  const navigate = useNavigate();
  const maxChapters = isAdmin ? 30 : 10;
  const atLimit = account && !isAdmin && account.courseCount >= account.courseLimit;

  // Sensible defaults so the last step is one click for most people.
  useEffect(() => {
    setUserCourseInput((prev) => ({ level: "Beginner", duration: "1 Hour", displayVideo: "Yes", noOfChapter: "5", ...prev }));
  }, [setUserCourseInput]);

  const chapters = Number(input?.noOfChapter);
  const grounded = input?.sourceMode === "sources";
  const sources = input?.sources ?? [];
  const ready = [
    Boolean(input?.category),
    Boolean(input?.topic?.trim()),
    !grounded || (sources.length > 0 && sources.every((s) => s.id)),
    Boolean(input?.level && input?.duration && input?.displayVideo) && Number.isInteger(chapters) && chapters >= 1 && chapters <= maxChapters,
  ];

  const generate = async () => {
    setLoading(true);
    try {
      const { sources: _, sourceMode: __, ...rest } = input;
      const course = await api.post("/courses", { ...rest, sourceIds: grounded ? sources.map((s) => s.id) : [] });
      setUserCourseInput({});
      navigate("/create-course/" + course.courseId, { replace: true });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (atLimit)
    return (
      <div className="mx-auto max-w-lg rounded-2xl border p-8 text-center">
        <h1 className="text-2xl font-bold">You've used your free courses</h1>
        <p className="mt-2 text-muted-foreground">Delete a course you no longer need, or see the Upgrade page for more.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild variant="outline"><Link to="/dashboard">Back to dashboard</Link></Button>
          <Button asChild variant="startButton"><Link to="/dashboard/upgrade">Upgrade</Link></Button>
        </div>
      </div>
    );

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Create a course | UpSkillr" />
      <p className="text-sm font-medium text-brand">Step 1 of 2 · Describe your course</p>
      <h1 className="text-3xl font-bold tracking-tight">Create a course</h1>

      <ol className="mt-8 flex items-center gap-2" aria-label="Progress">
        {steps.map((name, i) => (
          <li key={name} className="flex flex-1 items-center gap-2">
            <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition ${i < step ? "bg-primary text-white" : i === step ? "bg-primary/15 text-brand ring-2 ring-primary" : "bg-muted text-muted-foreground"}`}>
              {i < step ? <HiCheck /> : i + 1}
            </span>
            <span className={`hidden text-sm sm:block ${i === step ? "font-medium" : "text-muted-foreground"}`}>{name}</span>
            {i < steps.length - 1 && <span className={`h-0.5 flex-1 rounded-full ${i < step ? "bg-primary" : "bg-muted"}`} />}
          </li>
        ))}
      </ol>

      <div className="mt-8 rounded-2xl border bg-card p-6 sm:p-8">
        {[<SelectCategory key="c" />, <TopicDescription key="t" />, <SelectSources key="s" />, <SelectOption key="o" maxChapters={maxChapters} />][step]}
        {step === 3 && ready[3] && (
          <div className="mx-auto mt-8 max-w-3xl rounded-xl bg-muted/60 p-4 text-sm">
            <HiOutlineSparkles className="mr-1 inline text-brand" />
            A {input.level.toLowerCase()} {CategoryList.find((c) => c.name === input.category)?.label.toLowerCase()} course on{" "}
            <strong>{input.topic}</strong>, {chapters} chapters, {input.duration.toLowerCase()}, {input.displayVideo === "Yes" ? "with" : "without"} videos,{" "}
            {grounded ? `built only from your ${sources.length} source${sources.length === 1 ? "" : "s"}, with citations.` : "written from the topic (not source-grounded)."}
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-between">
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}><HiArrowLeft /> Back</Button>
        {step < steps.length - 1 ? (
          <Button disabled={!ready[step]} onClick={() => setStep(step + 1)}>Next <HiArrowRight /></Button>
        ) : (
          <Button variant="startButton" disabled={!ready.every(Boolean) || loading} onClick={generate}>
            <HiOutlineSparkles /> Generate outline
          </Button>
        )}
      </div>
      <Loading loading={loading} />
    </div>
  );
};

export default CreateCourse;
