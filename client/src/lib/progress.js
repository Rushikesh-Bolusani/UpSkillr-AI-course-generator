import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { useApi } from "./api";

// Signed-in readers keep progress on the server (it follows them across devices);
// visitors keep it in this browser under progress:<courseId>.
const localKey = (courseId) => `progress:${courseId}`;
const readLocal = (courseId) => {
  try {
    return JSON.parse(localStorage.getItem(localKey(courseId))) ?? [];
  } catch {
    return [];
  }
};

// Every course the signed-in user has started: [{ course, done: [chapter indexes], lastAt }].
export const useReading = () => {
  const api = useApi();
  const { isSignedIn } = useAuth();
  const [reading, setReading] = useState();
  const refresh = useCallback(() => {
    if (!api.isLoaded) return;
    if (!isSignedIn) return setReading([]);
    api.get("/courses/progress").then(setReading, () => setReading([]));
  }, [api, isSignedIn]);
  useEffect(refresh, [refresh]);
  return { reading, refresh };
};

// Finished chapters of one course, and a toggle that saves the change.
export const useCourseProgress = (courseId) => {
  const api = useApi();
  const { isSignedIn } = useAuth();
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!courseId || !api.isLoaded) return;
    if (!isSignedIn) return setDone(readLocal(courseId));
    let stale = false;
    (async () => {
      const mine = (await api.get("/courses/progress").catch(() => [])).find((r) => r.course.courseId === courseId);
      const server = mine?.done ?? [];
      // Chapters finished before signing in move to the account once, then the browser copy is dropped.
      const local = readLocal(courseId).filter((i) => !server.includes(i));
      await Promise.all(local.map((i) => api.put(`/courses/${courseId}/progress/${i}`).catch(() => {})));
      localStorage.removeItem(localKey(courseId));
      if (!stale) setDone([...server, ...local]);
    })();
    return () => { stale = true; };
  }, [api, courseId, isSignedIn]);

  const toggle = async (index) => {
    const list = done ?? [];
    const finished = !list.includes(index);
    const next = finished ? [...list, index] : list.filter((i) => i !== index);
    setDone(next);
    if (!isSignedIn) return localStorage.setItem(localKey(courseId), JSON.stringify(next));
    try {
      await (finished ? api.put : api.del)(`/courses/${courseId}/progress/${index}`);
    } catch {
      setDone(list); // put it back if the server didn't save it
    }
  };

  return { done: done ?? [], loaded: done !== null, toggle };
};
