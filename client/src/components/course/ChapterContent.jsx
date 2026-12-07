import Markdown from "react-markdown";
import YouTube from "react-youtube";

const opts = { width: "100%", height: "100%", playerVars: { autoplay: 0 } };

// Code boxes only for programming courses; older non-code courses have pseudo-code saved that we hide.
const ChapterContent = ({ chapter, content, showCode = true, index, total }) => (
  <article className="mx-auto max-w-3xl">
    <p className="text-sm font-medium text-primary">Chapter {index + 1} of {total}</p>
    <h1 className="mt-1 text-3xl font-bold tracking-tight">{chapter?.name}</h1>
    <p className="mt-2 text-muted-foreground">{chapter?.about}</p>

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
      <div className="mt-8 space-y-4">
        {content.content?.map((item, i) => (
          <section key={i} className="rounded-2xl border bg-card p-6">
            <h2 className="text-lg font-semibold">{item?.title}</h2>
            <div className="prose-chapter mt-2 text-[15px] text-muted-foreground"><Markdown>{item?.description}</Markdown></div>
            {showCode && item?.codeExample && (
              <pre className="mt-4 overflow-x-auto rounded-xl bg-zinc-950 p-4 text-sm text-zinc-100"><code>{item.codeExample}</code></pre>
            )}
          </section>
        ))}
      </div>
    )}
  </article>
);

export default ChapterContent;
