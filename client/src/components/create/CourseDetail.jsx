import { HiOutlineBookOpen, HiOutlineChartBar, HiOutlineClock, HiOutlinePlayCircle } from "react-icons/hi2";

const CourseDetail = ({ course }) => {
  const items = [
    [HiOutlineChartBar, "Level", course?.level],
    [HiOutlineClock, "Duration", course?.courseOutput?.course?.duration],
    [HiOutlineBookOpen, "Chapters", course?.courseOutput?.course?.noOfChapters],
    [HiOutlinePlayCircle, "Videos", course?.includeVideo === "No" ? "Not included" : "Included"],
  ];
  return (
    <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map(([Icon, label, value]) => (
        <div key={label} className="flex items-center gap-3 rounded-2xl border bg-card p-4">
          <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-xl text-primary"><Icon /></span>
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="font-semibold">{value}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CourseDetail;
