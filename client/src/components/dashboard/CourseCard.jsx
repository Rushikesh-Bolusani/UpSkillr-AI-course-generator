import toast from "react-hot-toast";
import ShareButton from "@/components/ShareButton";
import { useApi } from "@/lib/api";
import { Link } from "react-router-dom";
import React from "react";
import { HiMiniEllipsisVertical, HiOutlineBookOpen } from "react-icons/hi2";
import DropdownOption from "./DropdownOption";

const CourseCard = ({ course, refreshData, displayUser = false }) => {
  const api = useApi();
  const handleOnDelete = async () => {
    try {
      await api.del(`/courses/${course.courseId}`);
      refreshData();
    } catch (e) {
      toast.error(e.message);
    }
  };
  return (
    <div className="shadow-sm rounded-md border  cursor-pointer hover:border-primary">
      <Link to={"/course/" + course?.courseId}>
        <img
          src={course?.courseBanner}
          alt={course?.name || "Course banner"}
          width={300}
          height={200}
          className="w-full h-[200px] rounded-md object-cover"
        />
      </Link>
      <div className="p-2">
        <h2 className="font-medium text-lg flex items-center justify-between">
          {course?.courseOutput?.course?.name}{" "}
          {!displayUser && (
            <DropdownOption handleOnDelete={() => handleOnDelete()}>
              <HiMiniEllipsisVertical />
            </DropdownOption>
          )}
          <ShareButton courseId={course?.courseId} />
        </h2>

        <p className="text-sm text-gray-400 my-1">{course?.category}</p>
        <div className="flex items-center justify-between">
          <h2 className="flex gap-2 items-center p-1 bg-purple-50 text-primary text-sm rounded-sm">
            <HiOutlineBookOpen /> {course?.courseOutput?.course?.noOfChapters}
            -Chapters
          </h2>
          <h2 className="text-sm bg-purple-50 text-primary p-1 rounded-sm ">
            {course?.level}
          </h2>
        </div>
        {displayUser && course?.userProfileImage && (
          <div className="flex items-center gap-2 mt-2">
            <img
              src={course?.userProfileImage}
              alt=""
              width={30}
              height={30}
              className="rounded-full"
            />
            <h2>{course?.userName}</h2>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseCard;
