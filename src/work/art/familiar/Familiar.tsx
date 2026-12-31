import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { fetchPublishedArtworks } from "@/lib/studioApi";
import { publishedWorks, type Work } from "../works";
import { Nav } from "@/components/layout/Nav";
import { collection, number, exhibitions, starts, roomAt } from "./scene";
import { walk } from "./room";
import { Viewer } from "./Viewer";
import "./familiar.css";

export default function Familiar({ initial }: { initial: string }) {
  const initialRoom = Math.max(
    0,
    exhibitions.findIndex((room) => room.slug === initial),
  );
  const start = useRef(starts[initialRoom]);
  const root = useRef<HTMLElement>(null);
  const tour = useRef<ReturnType<typeof walk>>(null);
  const [active, setActive] = useState(start.current);
  const roomIndex = roomAt(active);
  const room = exhibitions[roomIndex];
  const offset = active - starts[roomIndex];
  const [selected, setSelected] = useState<number | null>(null);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [unsupported, setUnsupported] = useState(false);
  const [list, setList] = useState(false);
  const flat = reduced || unsupported || list;
  const [published, setPublished] = useState<Work[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetchPublishedArtworks().then(({ items }) => {
      if (!cancelled && items.length) setPublished(publishedWorks(items));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (flat) return;
    const room = walk(root.current!, start.current, setActive, () => setUnsupported(true));
    if (!room) return setUnsupported(true);
    tour.current = room;
    return () => {
      room.destroy();
      tour.current = null;
    };
  }, [flat]);

  useEffect(() => {
    if (flat || selected !== null) return;
    const key = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        document.querySelector(".ask-popup-root")
      )
        return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      tour.current?.go(active + (event.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, flat, selected]);

  const work = collection[active];
  return (
    <div className="familiar" data-room={room.slug} data-index={flat || undefined}>
      <Nav theme="hall" />
      <section
        ref={root}
        aria-label={"The " + room.name}
        className={flat ? "familiar-list" : "familiar-tour"}
      >
        <div key={flat ? "index" : "walk"} className={flat ? "familiar-index" : "familiar-view"}>
          {!flat && <canvas aria-hidden="true" />}
          <header className="familiar-title">
            <p className="familiar-small">
              Room {room.numeral} <span /> {room.count} works
            </p>
            <h1>
              The <em>{room.name}</em>
            </h1>
          </header>
          {flat && (
            <nav className="familiar-rooms" aria-label="Exhibition rooms">
              {exhibitions.map((item, index) => (
                <button
                  key={item.slug}
                  aria-current={index === roomIndex ? "page" : undefined}
                  onClick={() => {
                    setActive(starts[index]);
                    window.scrollTo({ top: 0, behavior: "instant" });
                  }}
                >
                  {item.numeral} &nbsp; The {item.name}
                </button>
              ))}
            </nav>
          )}
          {(flat
            ? roomIndex === 0
              ? room.pieces.concat(published)
              : room.pieces
            : collection
          ).map((piece, index) => (
            <button
              type="button"
              hidden={!flat}
              className={flat ? "familiar-entry" : "familiar-print"}
              key={piece.slug}
              aria-label={`Open ${piece.title}`}
              aria-description={flat ? undefined : piece.alt}
              onClick={() => {
                if (!flat) setSelected(index);
                else if (index < room.pieces.length) setSelected(starts[roomIndex] + index);
                else setSelected(collection.length + index - room.pieces.length);
              }}
            >
              {flat && <img src={piece.large} alt={piece.alt} draggable={false} />}
              {flat && (
                <span>
                  {number(index)} &ensp; {piece.title}
                  <small>{piece.facts}</small>
                </span>
              )}
            </button>
          ))}
          {!flat && (
            <div className="familiar-controls">
              <button
                className="familiar-caption"
                onClick={() => setSelected(active)}
                aria-live="polite"
              >
                <span>{work.title}</span>
                <small>{work.facts}</small>
              </button>
              <nav aria-label="Walk through the room">
                <button
                  aria-label="Walk back"
                  disabled={!active}
                  onClick={() => tour.current?.go(active - 1)}
                >
                  <ArrowLeft />
                </button>
                <span>
                  {number(offset)} <i>/</i> {number(room.pieces.length - 1)}
                </span>
                <button
                  aria-label="Walk forward"
                  disabled={active === collection.length - 1}
                  onClick={() => tour.current?.go(active + 1)}
                >
                  <ArrowRight />
                </button>
              </nav>
              <div className="familiar-tools">
                {!offset && (
                  <button onClick={() => tour.current?.go(active + 1)}>
                    Scroll <ArrowDown />
                  </button>
                )}
                {offset === room.pieces.length - 1 &&
                  (roomIndex < exhibitions.length - 1 ? (
                    <button onClick={() => tour.current?.go(active + 1)}>
                      The {exhibitions[roomIndex + 1].name} <ArrowRight />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        start.current = 0;
                        setActive(0);
                        setList(true);
                        window.scrollTo({ top: 0, behavior: "instant" });
                      }}
                    >
                      All rooms
                    </button>
                  ))}
                <button
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: "instant" });
                    setList(true);
                  }}
                >
                  Index
                </button>
              </div>
            </div>
          )}
          {flat && (
            <div className="familiar-links">
              {!reduced && !unsupported && (
                <button
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: "instant" });
                    start.current = starts[roomIndex];
                    setList(false);
                  }}
                >
                  Walk through the room
                </button>
              )}
              <Link to="/creative/art?view=archive">Archive</Link>
              <Link to="/creative">Creative</Link>
            </div>
          )}
        </div>
      </section>
      <Footer theme="hall" />
      {selected !== null && (
        <Viewer start={selected} published={published} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
