import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { trackEvent } from "@/lib/analytics";
import { fetchPublishedArtworks } from "@/lib/studioApi";
import { animateHall } from "@/work/art/animateHall";
import { publishedWorks, rooms, withPublished, type Work } from "@/work/art/works";
import "@/work/art/hall.css";

const Familiar = lazy(() => import("@/work/art/familiar/Familiar"));

export default function CreativeArt() {
  const [params] = useSearchParams();
  if (params.get("view") === "archive") return <Museum />;
  const room = params.get("room") ?? "familiar";
  return (
    <Suspense fallback={null}>
      <Familiar key={room} initial={room} />
    </Suspense>
  );
}

function Museum() {
  const root = useRef<HTMLElement>(null);
  const hall = useRef<ReturnType<typeof animateHall>>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [published, setPublished] = useState<Work[]>([]);
  const [opened, setOpened] = useState(-1);
  const [shown, setShown] = useState(0); // keeps the words while the label fades
  const [flat, setFlat] = useState(false);
  const all = useMemo(() => withPublished(published), [published]);

  useEffect(() => {
    let left = false;
    void fetchPublishedArtworks().then(({ items }) => {
      const more = publishedWorks(items);
      if (!left && more.length) setPublished(more);
    });
    return () => {
      left = true;
    };
  }, []);

  useEffect(() => {
    const animation = animateHall(root.current!, {
      works: all,
      rooms,
      onOpen: (index: number) => {
        setOpened(index);
        setShown(index);
        const { slug } = all[index];
        trackEvent("photo_opened", { photoId: slug, category: "art", label: slug });
      },
      onClose: () => setOpened(-1),
    });
    if (!animation) return setFlat(true);
    animation.onLost(() => setFlat(true));
    hall.current = animation;
    return () => {
      hall.current = null;
      animation.destroy();
    };
  }, [all]);

  const close = useCallback(() => {
    hall.current?.close();
    root.current
      ?.querySelector<HTMLElement>(`[data-piece="${shown}"]`)
      ?.focus({ preventScroll: true });
  }, [shown]);

  useEffect(() => {
    if (opened < 0) return;
    closeButton.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      else if (event.key === "ArrowRight") hall.current?.step(1);
      else if (event.key === "ArrowLeft") hall.current?.step(-1);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opened, close]);

  const piece = all[shown];

  return (
    <div className="art-hall">
      <Nav theme="hall" />
      {flat ? (
        <section className="art-hall__flat">
          <h1>Art</h1>
          {all.map((work) => (
            <figure key={work.slug}>
              <img src={work.large} alt={work.alt} loading="lazy" />
              <figcaption>
                <h2>{work.title}</h2>
                <p>{work.facts}</p>
                <p>{work.text}</p>
              </figcaption>
            </figure>
          ))}
        </section>
      ) : (
        <section ref={root} className="art-hall__walk" aria-label="Art">
          <div className="art-hall__view" data-open={opened >= 0 || undefined}>
            {/* A finished canvas can't start again, so new pictures get a new one */}
            <canvas key={published.length} aria-hidden="true" />
            <h1 className="sr-only">Art</h1>
            <ul className="sr-only">
              {all.map((work, index) => (
                <li key={work.slug}>
                  <button
                    type="button"
                    data-piece={index}
                    onClick={() => hall.current?.open(index)}
                    onFocus={(event) => {
                      if (event.target.matches(":focus-visible")) hall.current?.focus(index);
                    }}
                    onBlur={() => hall.current?.focus(-1)}
                  >
                    {work.title}
                  </button>
                </li>
              ))}
            </ul>
            <div data-label className="art-hall__label" aria-live="polite">
              {opened >= 0 && (
                <span className="sr-only">
                  {opened + 1} of {all.length}
                </span>
              )}
              <h2>{piece.title}</h2>
              <p>{piece.facts}</p>
              <p>{piece.text}</p>
            </div>
            {opened >= 0 && (
              <div className="art-hall__buttons">
                <button
                  type="button"
                  onClick={() => hall.current?.step(-1)}
                  aria-label="Previous piece"
                >
                  ←
                </button>
                <button type="button" onClick={() => hall.current?.step(1)} aria-label="Next piece">
                  →
                </button>
                <button ref={closeButton} type="button" onClick={close}>
                  Step back
                </button>
              </div>
            )}
          </div>
        </section>
      )}
      <Footer theme="hall" />
    </div>
  );
}
