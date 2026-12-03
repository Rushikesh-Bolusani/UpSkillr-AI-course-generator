import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useApi } from "./api";

export const useCourse = () => {
  const { courseId } = useParams();
  const api = useApi();
  const [course, setCourse] = useState();
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setCourse(await api.get(`/courses/${courseId}`));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [api, courseId]);

  useEffect(() => {
    // Wait for Clerk so an owner's private draft loads with their token.
    if (api.isLoaded) refresh();
  }, [api, refresh]);

  return { api, course, setCourse, error };
};
