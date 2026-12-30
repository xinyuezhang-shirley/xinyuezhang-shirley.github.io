import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type Ref,
} from "react";
import { getPoem } from "./getPoem";
import { pageFor } from "./issue";
import { animateEdge, animatePhoto, type Photo } from "./pixels";
import type { Portrait } from "./portraits";
import { writeOnScroll, type Manner } from "./typing";

export function PixelPhoto({
  photo,
  second,
  className = "",
  gaze,
  quick,
  eager,
  handle,
}: {
  photo: Portrait;
  second?: Portrait;
  className?: string;
  gaze?: boolean;
  quick?: boolean;
  eager?: boolean;
  handle?: Ref<Photo | null>;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const animated = useRef<Photo | null>(null);
  useLayoutEffect(() => {
    const photo = animatePhoto(frame.current!, { gaze, quick });
    animated.current = photo;
    return () => photo.stop();
  }, [gaze, quick]);
  useImperativeHandle(handle, () => animated.current!, []);
  return (
    <div
      ref={frame}
      className={`zine-photo ${className}`}
      style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
    >
      <img {...photo} loading={eager ? "eager" : "lazy"} decoding="async" />
      {second && (
        <>
          <img {...second} hidden />
          <canvas className="zine-photo__second" aria-hidden />
        </>
      )}
      <canvas className="zine-photo__squares" aria-hidden />
    </div>
  );
}

function Edge() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => animateEdge(canvas.current!), []);
  return <canvas ref={canvas} className="zine-edge" aria-hidden />;
}

/** One sheet of the zine. */
export function Sheet({
  slug,
  className = "",
  children,
  handle,
}: {
  slug: string;
  className?: string;
  children: ReactNode;
  handle?: Ref<HTMLElement>;
}) {
  return (
    <section id={slug} ref={handle} aria-label={pageFor(slug).title} className={`zine-sheet ${className}`}>
      <Edge />
      {children}
    </section>
  );
}

/** Title and month, then the poem line by line, with its live phrase as a button. */
export function PoemText({
  slug,
  text,
  manner = "type",
  restless,
  silent,
  onLive,
  mark,
  children,
  handle,
}: {
  slug: string;
  /** Only when the poem shown is not simply its content */
  text?: string;
  manner?: Manner;
  restless?: boolean;
  /** Something else brings the words in */
  silent?: boolean;
  onLive?: () => void;
  /** Words to pick out wherever they appear */
  mark?: RegExp;
  children?: ReactNode;
  handle?: Ref<HTMLDivElement>;
}) {
  const poem = getPoem(slug);
  const { title, live } = pageFor(slug);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(handle, () => root.current!, []);
  useLayoutEffect(
    () => (silent ? undefined : writeOnScroll(root.current!, manner, restless)),
    [manner, restless, silent],
  );

  const marked = (words: string) =>
    mark ? words.split(mark).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part)) : words;
  const lines = (text ?? poem.content).split("\n");
  const liveLine = live ? lines.findIndex((line) => line.includes(live)) : -1;
  let count = 0;

  return (
    <div ref={root} className="zine-poem">
      <h2 className="zine-title">
        <span className="zine-line">{title}</span>
      </h2>
      <p className="zine-date">{poem.date}</p>
      {children}
      <div className="zine-lines">
        {lines.map((line, index) => {
          if (!line.trim()) return <br key={index} />;
          count++;
          const [before, after] = index === liveLine ? line.split(live!) : [line, ""];
          return (
            <p key={index} className="zine-line" data-count={count}>
              {marked(before)}
              {index === liveLine && (
                <button type="button" className="zine-live" onClick={onLive}>
                  {marked(live!)}
                </button>
              )}
              {marked(after)}
            </p>
          );
        })}
      </div>
    </div>
  );
}
