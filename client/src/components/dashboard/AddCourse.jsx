import { useUser } from "@clerk/react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/useAccount";

const AddCourse = () => {
  const { user } = useUser();
  const { account, isAdmin } = useAccount();
  const atLimit = account && !isAdmin && account.courseCount >= account.courseLimit;

  return (
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-xl">
          Hello, <span className="font-bold">{user?.fullName}</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Create a course on any topic, or continue one you've started.
        </p>
      </div>
      <Link to={atLimit ? "/dashboard/upgrade" : "/create-course"}>
        <Button variant="startButton">+ Create AI Course</Button>
      </Link>
    </div>
  );
};

export default AddCourse;
