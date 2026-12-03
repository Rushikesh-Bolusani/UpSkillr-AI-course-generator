import { useCallback, useContext, useEffect } from "react";
import { UserCourseListContext } from "@/context/UserCourseListContext";
import { useApi } from "./api";

// Read the account anywhere; pass { load: true } in one component per layout to fetch it.
export const useAccount = ({ load = false } = {}) => {
  const api = useApi();
  const { account, setAccount } = useContext(UserCourseListContext);
  const refresh = useCallback(
    () => api.get("/me").then(setAccount, (e) => console.error(e.message)),
    [api, setAccount]
  );
  useEffect(() => {
    if (load && api.isLoaded) refresh();
  }, [load, api, refresh]);
  return { account, isAdmin: Boolean(account?.isAdmin), refresh };
};
