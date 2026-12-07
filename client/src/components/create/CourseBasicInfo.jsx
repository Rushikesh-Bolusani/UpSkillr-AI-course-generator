import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import { HiOutlinePuzzlePiece } from "react-icons/hi2";
import EditCourseBasicInfo from "./EditCourseBasicInfo";
import { uploadBanner } from "@/lib/firebase";
import { useApi } from "@/lib/api";
import {toast} from 'react-hot-toast';

const CourseBasicInfo = ({ course, onSaved, edit=true, start=!edit }) => {
  const api = useApi();
  const [selectedFile, setSelectedFile] = useState();
  useEffect(()=>{
       if(course){
        setSelectedFile(course?.courseBanner)
       }
  },[course])
  const onFileSelected = async (event) => {
    const file = event.target.files[0];
    if (!file) {
      // alert("No file selected.");
      return;
    }
    // console.log(file);
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      // alert("Please upload an image file (jpg, jpeg, png).");
      toast.error('Please upload an image file (jpg, jpeg, png).');
      return;
    }
    setSelectedFile(URL.createObjectURL(file));
    try {
      const courseBanner = await uploadBanner(file);
      onSaved(await api.patch(`/courses/${course.courseId}`, { courseBanner }));
    } catch (e) {
      console.error(e);
      setSelectedFile(course.courseBanner);
      toast.error(e.message?.startsWith("Please") ? e.message : "Could not upload the image");
    }
  };

  return (
    <div className="p-10 border rounded-xl shadow-sm mt-5">
      <div className="grid grid-cols-1 md:grid-cols-2  gap-8">
        <div>
          <h2 className="font-bold text-3xl">
            {course?.courseOutput?.course?.name}{" "}
            <span>
              {" "}
          {edit &&<EditCourseBasicInfo
                course={course}
                onSaved={onSaved}
              />}
            </span>{" "}
          </h2>
          <p className="text-sm text-muted-foreground mt-3">
            {course?.courseOutput?.course?.description}
          </p>
          <h2 className="font-medium mt-2 flex gap-2 items-center text-primary">
            {" "}
            <HiOutlinePuzzlePiece /> {course?.category}
          </h2>
         {start &&<Link to={'/course/'+course?.courseId+'/start'}>
          <Button className="w-full mt-5 cursor-pointer">Start</Button>
          </Link>}
        </div>
        <div>
          <label htmlFor="upload-image">
            <img
              src={selectedFile ? selectedFile : "/course-cover.svg"}
              alt="Course banner"
              width={600}
              height={300}
              className="w-full rounded-xl h-[250px] object-cover cursor-pointer"
            />
         </label>
         {edit &&
          <input
            hidden
            type="file"
            id="upload-image"
            className="opacity-0"
            onChange={onFileSelected}
          />
          }
        </div>
      </div>
    </div>
  );
};

export default CourseBasicInfo;
