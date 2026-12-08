import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { HiOutlineCamera, HiOutlinePlay } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/api";
import { uploadBanner } from "@/lib/firebase";
import EditCourseBasicInfo from "./EditCourseBasicInfo";

// `cta` replaces the default Start button (e.g. "Continue · 3/10").
const CourseBasicInfo = ({ course, onSaved, edit = true, start = !edit, cta }) => {
  const api = useApi();
  const [banner, setBanner] = useState();
  useEffect(() => { if (course) setBanner(course.courseBanner); }, [course]);

  const onFileSelected = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/jpg"].includes(file.type)) {
      toast.error("Please upload an image file (jpg, jpeg, png).");
      return;
    }
    setBanner(URL.createObjectURL(file));
    try {
      const courseBanner = await uploadBanner(file);
      onSaved(await api.patch(`/courses/${course.courseId}`, { courseBanner }));
      toast.success("Cover updated");
    } catch (e) {
      console.error(e);
      setBanner(course.courseBanner);
      toast.error(e.message?.startsWith("Please") ? e.message : "Could not upload the image");
    }
  };

  const info = course?.courseOutput?.course;
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col justify-center gap-4 p-6 sm:p-8 bg-glow">
          <div className="flex flex-wrap gap-2">
            <span className="w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-medium capitalize text-brand">{course?.category}</span>
            {info && (
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${info.grounded ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>
                {info.grounded ? "Source-grounded · cited" : "Not source-grounded"}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {info?.name} {edit && <EditCourseBasicInfo course={course} onSaved={onSaved} />}
          </h1>
          <p className="text-muted-foreground">{info?.description}</p>
          {info?.gaps?.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
              <p className="font-medium">Not covered by the sources, so left out:</p>
              <ul className="mt-1 list-disc pl-5">{info.gaps.map((g) => <li key={g}>{g}</li>)}</ul>
            </div>
          )}
          {(start || cta) && (
            <Button asChild size="lg" variant="startButton" className="w-fit">
              <Link to={`/course/${course?.courseId}/start`}><HiOutlinePlay /> {cta ?? "Start course"}</Link>
            </Button>
          )}
        </div>
        <label htmlFor={edit ? "upload-image" : undefined} className={`group relative block ${edit ? "cursor-pointer" : ""}`}>
          <img src={banner || "/course-cover.svg"} alt="Course cover" width={600} height={340} className="h-full min-h-56 w-full object-cover bg-muted" />
          {edit && (
            <span className="absolute inset-0 grid place-items-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
              <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm"><HiOutlineCamera /> Change cover</span>
            </span>
          )}
        </label>
        {edit && <input hidden type="file" accept="image/png,image/jpeg" id="upload-image" onChange={onFileSelected} />}
      </div>
    </section>
  );
};

export default CourseBasicInfo;
