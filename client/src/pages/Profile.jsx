import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useClerk } from "@clerk/react";
import { HiOutlineArrowPath, HiOutlineCog6Tooth, HiOutlinePencil, HiOutlineShare } from "react-icons/hi2";
import { categoryLabel } from "@/components/CategoryNav";
import PageTitle from "@/components/PageTitle";
import EditProfileDialog from "@/components/profile/EditProfileDialog";
import UserAvatar, { useDefaultPhoto } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { useApi } from "@/lib/api";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const joined = (ms) => new Date(ms).toLocaleDateString(undefined, { month: "long", year: "numeric" });


// One course in the list, laid out like a post: kicker, title, summary, meta, cover on the right.
const CourseRow = ({ course }) => {
  const c = course.courseOutput?.course ?? {};
  return (
    <li>
      <Link to={`/course/${course.courseId}`} className="group flex gap-4 rounded-lg py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{categoryLabel(course.category)} · {course.level}</p>
          <h3 className="mt-1.5 line-clamp-2 text-lg font-semibold leading-snug group-hover:text-brand">{c.name}</h3>
          {c.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>}
          <p className="mt-2 text-xs text-muted-foreground">{plural(c.noOfChapters ?? 0, "chapter")} · {c.duration}</p>
        </div>
        <img src={course.courseBanner || "/course-cover.svg"} alt="" width={128} height={96} className="h-20 w-24 shrink-0 rounded-lg bg-muted object-cover sm:h-24 sm:w-32" />
      </Link>
    </li>
  );
};

// A public author page, after Substack's: big photo, name, bio, a stats line, then their published courses.
const Profile = () => {
  const { userId } = useParams();
  const api = useApi();
  const [data, setData] = useState();
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const defaultPhoto = useDefaultPhoto();
  const { openUserProfile } = useClerk();

  const load = useCallback(() => {
    setError("");
    api.get(`/profiles/${encodeURIComponent(userId)}`).then(setData, (e) => setError(e.message));
  }, [api, userId]);
  useEffect(() => { if (api.isLoaded) load(); }, [api.isLoaded, load]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) return navigator.share({ title: data.profile.name, url }).catch(() => {});
    await navigator.clipboard.writeText(url);
    toast.success("Profile link copied");
  };

  if (error)
    return (
      <div className="mx-auto max-w-2xl py-16 text-center">
        <PageTitle title="Profile | UpSkillr" />
        <p className="text-lg font-medium">{error === "Profile not found" ? "This profile doesn't exist" : error}</p>
        {error !== "Profile not found" && <Button variant="outline" className="mt-4" onClick={load}><HiOutlineArrowPath /> Retry</Button>}
      </div>
    );
  if (!data) return <p className="py-16 text-center text-muted-foreground" role="status">Loading profile…</p>;

  const { profile, stats, courses, isOwner } = data;
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={`${profile.name} | UpSkillr`} />
      <header>
        {isOwner && defaultPhoto ? (
          <button type="button" onClick={() => setEditing(true)} aria-label="Add a profile photo" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <UserAvatar src={profile.imageUrl} className="size-24 sm:size-28" add />
          </button>
        ) : (
          <UserAvatar src={profile.imageUrl} alt={profile.name} className="size-24 sm:size-28" />
        )}
        <h1 className="mt-5 text-3xl font-bold tracking-tight">{profile.name}</h1>
        {profile.bio ? (
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed">{profile.bio}</p>
        ) : (
          isOwner && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="mt-4 flex w-full items-center gap-3 rounded-xl border border-dashed p-4 text-left text-muted-foreground transition-colors hover:border-primary/50 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <HiOutlinePencil className="shrink-0 text-lg text-brand" aria-hidden />
              <span>
                <span className="block font-medium text-foreground">Add a bio</span>
                <span className="block text-sm">So learners know who wrote your courses.</span>
              </span>
            </button>
          )
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{plural(stats.courses, "course")}</span>
          {" · "}
          <span className="font-semibold text-foreground">{plural(stats.learners, "learner")}</span>
          {" · "}Joined {joined(profile.joinedAt)}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {isOwner && <Button onClick={() => setEditing(true)}><HiOutlinePencil /> Edit profile</Button>}
          <Button variant="outline" onClick={share}><HiOutlineShare /> Share</Button>
          {isOwner && <Button variant="ghost" onClick={() => openUserProfile()}><HiOutlineCog6Tooth /> Account settings</Button>}
        </div>
      </header>

      <section aria-labelledby="courses-heading" className="mt-10">
        <div className="border-b">
          <h2 id="courses-heading" className="-mb-px inline-block border-b-2 border-foreground pb-2.5 text-sm font-semibold">
            Courses <span className="font-normal text-muted-foreground">{stats.courses}</span>
          </h2>
        </div>
        {courses.length ? (
          <ul className="divide-y">{courses.map((c) => <CourseRow key={c.courseId} course={c} />)}</ul>
        ) : (
          <div className="py-12 text-center">
            <p className="font-medium">No published courses yet</p>
            {isOwner && (
              <>
                <p className="mt-1 text-sm text-muted-foreground">Publish a course and it shows up here.</p>
                <Button asChild variant="outline" className="mt-4"><Link to="/create-course">Create a course</Link></Button>
              </>
            )}
          </div>
        )}
      </section>

      {isOwner && <EditProfileDialog open={editing} onOpenChange={setEditing} api={api} onSaved={load} />}
    </div>
  );
};

export default Profile;
