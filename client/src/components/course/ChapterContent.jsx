import { useMemo, useRef, useState } from "react";
import Markdown from "react-markdown";
import YouTube from "react-youtube";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const opts = { width: "100%", height: "100%", playerVars: { autoplay: 0 } };

// "[2]" in a source-grounded chapter becomes a link to that citation; real Markdown links "[x](y)" stay as they are.
const linkCitations = (text) => (text ?? "").replace(/\[(\d{1,2})\](?!\()/g, "[[$1]](#cite-$1)");

// Lesson sections; [n] citations open the passage they come from.
// Code boxes only for programming courses; older non-code courses have pseudo-code saved that we hide.
export const Sections = ({ sections, citations: list, showCode = true }) => {
  const [open, setOpen] = useState(null);
  const trigger = useRef(null);
  const citations = useMemo(() => list ?? [], [list]);
  const cited = citations.find((c) => c.n === open);

  // Memoized: a new `a` component on every render would remount the buttons and lose the one to refocus.
  const components = useMemo(() => ({
    a: ({ href, children, node: _, ...props }) => {
      const n = Number(/^#cite-(\d+)$/.exec(href ?? "")?.[1]);
      if (!n || !citations.some((c) => c.n === n)) return <a href={href} {...props}>{children}</a>;
      return (
        <button
          type="button"
          onClick={(e) => { trigger.current = e.currentTarget; setOpen(n); }}
          aria-label={`Show source ${n}`}
          className="mx-0.5 rounded px-0.5 text-xs font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {children}
        </button>
      );
    },
  }), [citations]);

  return (
    <div className="space-y-4">
      {sections?.map((item, i) => (
        <section key={i} className="rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-semibold">{item?.title}</h2>
          <div className="prose-chapter mt-2 text-[15px] text-muted-foreground">
            <Markdown components={components}>{citations.length ? linkCitations(item?.description) : item?.description}</Markdown>
          </div>
          {showCode && item?.codeExample && (
            <pre className="mt-4 overflow-x-auto rounded-xl bg-zinc-950 p-4 text-sm text-zinc-100"><code>{item.codeExample}</code></pre>
          )}
        </section>
      ))}

      <Dialog open={Boolean(cited)} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-xl" onCloseAutoFocus={(e) => { e.preventDefault(); trigger.current?.focus(); }}>
          <DialogHeader>
            <DialogTitle className="leading-snug">[{cited?.n}] {cited?.source}</DialogTitle>
            <DialogDescription>{cited?.page ? `Page ${cited.page}` : "No page numbers in this source"} · the passage this text was written from</DialogDescription>
          </DialogHeader>
          <blockquote className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap rounded-xl border-l-4 border-primary bg-muted/50 p-4 text-sm leading-relaxed">
            {cited?.text}
          </blockquote>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const ChapterContent = ({ chapter, content, showCode = true, index, total, grounded }) => (
  <article className="mx-auto max-w-3xl">
    <p className="text-sm font-medium text-brand">Chapter {index + 1} of {total}</p>
    <h1 className="mt-1 text-3xl font-bold tracking-tight">{chapter?.name}</h1>
    <p className="mt-2 text-muted-foreground">{chapter?.about}</p>
    <p className="mt-3 text-xs text-muted-foreground">
      {grounded ? "Written only from the course's sources. Select a number like [1] to see the passage it comes from." : "Not source-grounded: written by AI from the topic, not checked against any document."}
    </p>

    {content?.videoId && (
      <div className="mt-6 aspect-video overflow-hidden rounded-2xl border bg-black">
        <YouTube videoId={content.videoId} opts={opts} className="h-full w-full" iframeClassName="h-full w-full" title={chapter?.name} />
      </div>
    )}

    {!content ? (
      <div className="mt-8 space-y-4" aria-label="Loading chapter">
        {[1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted" />)}
      </div>
    ) : (
      <div className="mt-8"><Sections sections={content.content} citations={content.citations} showCode={showCode} /></div>
    )}
  </article>
);

export default ChapterContent;
