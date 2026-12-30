import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { trackEvent } from "@/lib/analytics";
import { fetchPublishedPhotoCollections } from "@/lib/studioApi";
import { animateField } from "@/work/photography/animateField";
import { publishedCollections } from "@/work/photography/collections";
import { prints as ownPrints, printsFrom, type Print } from "@/work/photography/prints";
import "@/work/photography/field.css";

const Back = ({ print }: { print: Print }) => (
  <>
    <p className="photo-print__note">{print.note}</p>
    <p className="photo-print__series">
      {print.series}, {print.count}
    </p>
    {print.lab.length > 0 && (
      <p className="photo-print__lab">
        {print.lab.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>
    )}
  </>
);

/** Photographs drifting through a lens. See docs/features/art-and-photography.md. */
export default function CreativePhotography() {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const field = useRef<ReturnType<typeof animateField>>(null);
  const [prints, setPrints] = useState(ownPrints);
  const [opened, setOpened] = useState(-1);
  const [back, setBack] = useState(false);
  const [flat, setFlat] = useState(false);

  const series = useMemo(
    () =>
      prints.flatMap(({ series: name, tint }, start) =>
        name === prints[start - 1]?.series ? [] : [{ name, start, tint }],
      ),
    [prints],
  );

  useEffect(() => {
    let left = false;
    void fetchPublishedPhotoCollections().then(({ items }) => {
      const more = printsFrom(publishedCollections(items));
      if (!left && more.length) setPrints([...ownPrints, ...more]);
    });
    return () => {
      left = true;
    };
  }, []);

  useEffect(() => {
    const animation = animateField(root.current!, {
      prints,
      series,
      onOpen: setOpened,
      onClosed: () => setOpened(-1),
      onTurn: setBack,
    });
    if (!animation) return setFlat(true);
    animation.onLost(() => setFlat(true));
    field.current = animation;
    return () => {
      field.current = null;
      animation.destroy();
    };
  }, [prints, series]);

  useLayoutEffect(() => {
    if (opened < 0 || !card.current) return;
    const { id } = prints[opened];
    field.current?.open(opened, card.current);
    card.current.focus({ preventScroll: true });
    trackEvent("photo_opened", { photoId: id, category: "photo", label: id });
    const list = root.current;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") field.current?.close();
      else if (event.key === "ArrowRight") setOpened((opened + 1) % prints.length);
      else if (event.key === "ArrowLeft") setOpened((opened + prints.length - 1) % prints.length);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      list?.querySelector<HTMLElement>(`[data-photo="${opened}"]`)?.focus({ preventScroll: true });
    };
  }, [opened, prints]);

  const print = prints[opened];

  return (
    <div className="photo-field">
      <Nav theme="lens" />
      {flat ? (
        <section className="photo-field__flat">
          <h1>Photography</h1>
          {prints.map((item) => (
            <figure key={item.id}>
              {item.video ? (
                <video src={item.video} poster={item.large} controls playsInline preload="none" />
              ) : (
                <img src={item.large} alt={item.alt} loading="lazy" />
              )}
              <figcaption>
                <Back print={item} />
              </figcaption>
            </figure>
          ))}
        </section>
      ) : (
        <section ref={root} className="photo-field__walk" aria-label="Photography">
          <div className="photo-field__view">
            {/* A finished canvas can't start again, so new photos get a new one */}
            <canvas key={prints.length} data-field aria-hidden="true" />
            <h1 className="sr-only">Photography</h1>
            <ul className="sr-only">
              {prints.map((item, index) => (
                <li key={item.id}>
                  <button
                    type="button"
                    data-photo={index}
                    onClick={() => setOpened(index)}
                    onFocus={(event) => {
                      if (event.target.matches(":focus-visible")) field.current?.focus(index);
                    }}
                    onBlur={() => field.current?.focus(-1)}
                  >
                    {item.series}: {item.alt}
                  </button>
                </li>
              ))}
            </ul>
            <canvas
              data-ring
              className="photo-field__ring"
              tabIndex={0}
              role="slider"
              aria-label="Series"
              aria-valuemin={1}
              aria-valuemax={series.length}
            />
            {print && (
              <>
                <div
                  key={print.id}
                  ref={card}
                  className="photo-print"
                  role="button"
                  tabIndex={0}
                  aria-label={back ? "Turn to the photo" : "Turn over"}
                  aria-describedby="photo-back"
                  onClick={() => field.current?.turn()}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    field.current?.turn();
                  }}
                >
                  <div className="photo-print__front">
                    {print.video ? (
                      <video
                        src={print.video}
                        poster={print.large}
                        autoPlay
                        loop
                        muted
                        playsInline
                      />
                    ) : (
                      <img src={print.small} alt="" />
                    )}
                    {!print.video && <img src={print.large} alt={print.alt} />}
                  </div>
                  <div className="photo-print__back" id="photo-back">
                    <Back print={print} />
                  </div>
                </div>
                <div className="photo-field__buttons">
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => setOpened((opened + prints.length - 1) % prints.length)}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setOpened((opened + 1) % prints.length)}
                  >
                    →
                  </button>
                  <button type="button" onClick={() => field.current?.turn()}>
                    Turn over
                  </button>
                  <button type="button" onClick={() => field.current?.close()}>
                    Put back
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      )}
      <Footer theme="lens" />
    </div>
  );
}
