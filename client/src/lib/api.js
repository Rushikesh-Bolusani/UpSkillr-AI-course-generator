import { useMemo } from "react";
import { useAuth } from "@clerk/react";

// Calls the Express API, attaching the Clerk session token when signed in.
export const useApi = () => {
  const { getToken, isLoaded, userId } = useAuth();
  return useMemo(() => {
    // A File is sent as the raw body; anything else as JSON.
    const request = async (method, path, body) => {
      const token = isLoaded && userId ? await getToken() : null;
      const file = body instanceof Blob;
      const res = await fetch("/api" + path, {
        method,
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(body && { "Content-Type": file ? "application/octet-stream" : "application/json" }),
        },
        body: body && (file ? body : JSON.stringify(body)),
      });
      if (res.status === 204) return null;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Something went wrong");
      return data;
    };
    return {
      isLoaded,
      get: (path) => request("GET", path),
      post: (path, body) => request("POST", path, body),
      put: (path, body) => request("PUT", path, body),
      patch: (path, body) => request("PATCH", path, body),
      del: (path) => request("DELETE", path),
    };
    // getToken changes identity between renders; the session is keyed by userId
  }, [isLoaded, userId]);
};
