import { useEffect, useState } from "react";
import { useApi } from "./api";

// Loads one page at a time from a { courses, hasMore } endpoint.
export const usePages = (path) => {
  const api = useApi();
  const [page, setPage] = useState(0);
  const [data, setData] = useState();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!api.isLoaded) return;
    let stale = false;
    api.get(`${path}?page=${page}`).then(
      (result) => {
        if (stale) return;
        if (!result.courses.length && page > 0) return setPage(page - 1);
        setData(result);
        setError("");
      },
      (e) => !stale && setError(e.message)
    );
    return () => { stale = true; };
  }, [api, path, page, version]);

  return { data, error, page, setPage, refresh: () => setVersion((v) => v + 1) };
};
