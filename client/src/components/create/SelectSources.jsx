import { useContext, useState } from "react";
import toast from "react-hot-toast";
import { HiOutlineArrowUpTray, HiOutlineDocumentText, HiOutlineGlobeAlt, HiXMark } from "react-icons/hi2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserInputContext } from "@/context/UserInputContext";
import { useApi } from "@/lib/api";

// Same limits as the server (routes/sources.js and the course route).
export const MAX_SOURCES = 5;
const MAX_MB = 10;

const modes = [
  { value: "sources", title: "My sources", text: "Upload files or links. Lessons use only what they say, with citations you can click." },
  { value: "topic", title: "Topic only", text: "AI writes from general knowledge. Not source-grounded: nothing is checked against a document." },
];

const SelectSources = () => {
  const { userCourseInput: input, setUserCourseInput } = useContext(UserInputContext);
  const api = useApi();
  const [link, setLink] = useState("");
  const [dragging, setDragging] = useState(false);
  const mode = input?.sourceMode ?? "topic";
  const sources = input?.sources ?? [];
  const setSources = (change) => setUserCourseInput((prev) => ({ ...prev, sources: change(prev.sources ?? []) }));

  // Shows the source at once with a "Reading" state, then swaps in what the server stored.
  const add = async (name, send) => {
    const key = crypto.randomUUID();
    setSources((list) => [...list, { key, name, uploading: true }]);
    try {
      const source = await send();
      setSources((list) => list.map((s) => (s.key === key ? { key, ...source } : s)));
    } catch (e) {
      setSources((list) => list.filter((s) => s.key !== key));
      toast.error(`${name}: ${e.message}`);
    }
  };

  const onFiles = (files) => {
    const room = MAX_SOURCES - sources.length;
    if (files.length > room) toast.error(`You can add up to ${MAX_SOURCES} sources`);
    for (const file of [...files].slice(0, Math.max(room, 0))) {
      if (file.size > MAX_MB * 1024 * 1024) toast.error(`${file.name} is larger than ${MAX_MB} MB`);
      else add(file.name, () => api.post(`/sources?name=${encodeURIComponent(file.name)}`, file));
    }
  };

  const onLink = (e) => {
    e.preventDefault();
    const url = link.trim();
    if (!url) return;
    if (sources.length >= MAX_SOURCES) return toast.error(`You can add up to ${MAX_SOURCES} sources`);
    setLink("");
    add(url, () => api.post("/sources/url", { url }));
  };

  // Unused uploads are also cleared by the server after a day, so a failed delete is harmless.
  const remove = (source) => {
    setSources((list) => list.filter((s) => s.key !== source.key));
    if (source.id) api.del(`/sources/${source.id}`).catch(() => {});
  };

  const full = sources.length >= MAX_SOURCES;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <fieldset>
        <legend className="text-xl font-semibold">What should the course be built from?</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {modes.map((m) => (
            <label
              key={m.value}
              className="flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <input
                type="radio"
                name="sourceMode"
                value={m.value}
                checked={mode === m.value}
                onChange={() => setUserCourseInput((prev) => ({ ...prev, sourceMode: m.value }))}
                className="mt-1 size-4 shrink-0 accent-[hsl(var(--primary))]"
              />
              <span>
                <span className="font-medium">{m.title}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{m.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "sources" && (
        <div className="space-y-4">
          <label
            htmlFor="source-files"
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); if (!full) onFiles(e.dataTransfer.files); }}
            className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
              full ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-primary hover:bg-primary/5"
            } ${dragging ? "border-primary bg-primary/5" : ""}`}
          >
            <HiOutlineArrowUpTray className="text-2xl text-brand" aria-hidden />
            <span className="font-medium">Drop files here, or choose files</span>
            <span className="text-sm text-muted-foreground">PDF, DOCX, TXT or Markdown · up to {MAX_MB} MB each · {MAX_SOURCES} sources in all</span>
            <input
              id="source-files"
              type="file"
              multiple
              disabled={full}
              accept=".pdf,.docx,.txt,.md,.markdown"
              className="sr-only"
              onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }}
            />
          </label>

          <form onSubmit={onLink} className="flex gap-2">
            <label htmlFor="source-link" className="sr-only">Link to a web page or PDF</label>
            <Input id="source-link" type="url" placeholder="Or paste a link: https://example.com/article" value={link} onChange={(e) => setLink(e.target.value)} disabled={full} />
            <Button type="submit" variant="outline" disabled={full || !link.trim()}>Add link</Button>
          </form>

          <ul className="space-y-2" aria-live="polite" aria-label="Your sources">
            {sources.map((s) => (
              <li key={s.key} className="flex items-center gap-3 rounded-xl border bg-background p-3">
                {s.url ? <HiOutlineGlobeAlt className="shrink-0 text-xl text-brand" aria-hidden /> : <HiOutlineDocumentText className="shrink-0 text-xl text-brand" aria-hidden />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{s.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {s.uploading ? (
                      <span className="inline-flex items-center gap-1.5"><span className="size-3 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden /> Reading…</span>
                    ) : (
                      [s.kind.toUpperCase(), s.pages && `${s.pages} page${s.pages === 1 ? "" : "s"}`, `${s.chunks} passage${s.chunks === 1 ? "" : "s"}`].filter(Boolean).join(" · ")
                    )}
                  </span>
                </span>
                <button type="button" onClick={() => remove(s)} aria-label={`Remove ${s.name}`} className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <HiXMark aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">If you publish the course, readers can open the quoted passages from these sources.</p>
        </div>
      )}
    </div>
  );
};

export default SelectSources;
