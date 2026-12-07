import { useEffect, useState } from "react";
import { useApi } from "./api";

// Loads one page at a time from a { courses, hasMore } endpoint.
export const usePages = (path, query = "") => {
  const api = useApi();
  const [page, setPage] = useState(0);
  const [data, setData] = useState();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  // A new filter starts again from the first page.
  useEffect(() => { setPage(0); setData(); }, [path, query]);

  useEffect(() => {
    if (!api.isLoaded) return;
    let stale = false;
    api.get(`${path}?page=${page}${query}`).then(
      (result) => {
        if (stale) return;
        if (!result.courses.length && page > 0) return setPage(page - 1);
        setData(result);
        setError("");
      },
      (e) => !stale && setError(e.message)
    );
    return () => { stale = true; };
  }, [api, path, query, page, version]);

  return { data, error, page, setPage, refresh: () => setVersion((v) => v + 1) };
};
