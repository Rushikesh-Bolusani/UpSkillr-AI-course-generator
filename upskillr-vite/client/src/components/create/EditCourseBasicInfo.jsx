import { useApi } from "@/lib/api";
import EditDialog from "./EditDialog";

const EditCourseBasicInfo = ({ course, onSaved }) => {
  const api = useApi();
  const { name, description } = course.courseOutput.course;
  return (
    <EditDialog
      heading="Edit Course Title & Description"
      name={name}
      description={description}
      onSave={async (name, description) =>
        onSaved(await api.patch(`/courses/${course.courseId}`, { name, description }))
      }
    />
  );
};

export default EditCourseBasicInfo;
