import { useApi } from "@/lib/api";
import EditDialog from "./EditDialog";

const EditChapter = ({ course, index, onSaved }) => {
  const api = useApi();
  const chapter = course.courseOutput.course.chapters[index];
  return (
    <EditDialog
      heading="Edit Course Chapter"
      name={chapter.name}
      description={chapter.about}
      onSave={async (name, about) =>
        onSaved(await api.patch(`/courses/${course.courseId}/chapters/${index}`, { name, about }))
      }
    />
  );
};

export default EditChapter;
