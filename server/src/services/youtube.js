// Returns the best matching video id, or "" when none is available.
export const createYoutube = (apiKey) => ({
  findVideo: async (query) => {
    if (!apiKey) return "";
    const params = new URLSearchParams({
      part: "snippet",
      q: query,
      maxResults: "1",
      type: "video",
      key: apiKey,
    });
    try {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
      if (!res.ok) throw new Error(`status ${res.status}`);
      return (await res.json()).items?.[0]?.id?.videoId ?? "";
    } catch (error) {
      console.error("YouTube search failed:", error.message);
      return "";
    }
  },
});
