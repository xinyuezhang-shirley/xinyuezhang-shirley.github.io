import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, X } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import type { Work } from "../works";
import { collection, number } from "./scene";
import { inspect } from "./inspect";

export function Viewer({
  start,
  published,
  onClose,
}: {
  start: number;
  published: Work[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const zoom = useRef<ReturnType<typeof inspect>>(null);
  const [index, setIndex] = useState(start);
  const [scale, setScale] = useState(1);
  const [failed, setFailed] = useState(false);
  const total = collection.length + published.length;
  const piece = collection[index] ?? published[index - collection.length];

  useEffect(() => {
    trackEvent("photo_opened", { photoId: piece.slug, category: "art", label: piece.slug });
  }, [piece.slug]);

  function step(direction: number) {
    setFailed(false);
    setIndex((old) => (old + direction + total) % total);
  }

  useLayoutEffect(() => {
    const element = dialog.current!;
    const position = window.scrollY;
    element.showModal();
    return () => {
      element.close();
      window.scrollTo({ top: position, behavior: "instant" });
    };
  }, []);

  useLayoutEffect(() => {
    const pan = inspect(field.current!, setScale);
    zoom.current = pan;
    return pan.destroy;
  }, [index]);

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const pan = zoom.current!;
      switch (event.key) {
        case "ArrowLeft":
          if (scale > 1) pan.move(65, 0);
          else step(-1);
          break;
        case "ArrowRight":
          if (scale > 1) pan.move(-65, 0);
          else step(1);
          break;
        case "ArrowUp":
          pan.move(0, 65);
          break;
        case "ArrowDown":
          pan.move(0, -65);
          break;
        case "+":
        case "=":
          pan.change(1.5);
          break;
        case "-":
          pan.change(1 / 1.5);
          break;
        case "0":
          pan.reset();
          break;
        default:
          return;
      }
      event.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [scale]);

  return (
    <dialog
      ref={dialog}
      className="familiar-viewer"
      aria-labelledby="focus-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <button onClick={onClose} aria-label="Step back">
          <X /> Step back
        </button>
        <nav aria-label="View artwork">
          <button
            aria-label="Zoom out"
            disabled={scale <= 1}
            onClick={() => zoom.current?.change(1 / 1.5)}
          >
            <Minus />
          </button>
          <button onClick={() => zoom.current?.reset()}>Reset</button>
          <button
            aria-label="Zoom in"
            disabled={scale >= 8}
            onClick={() => zoom.current?.change(1.5)}
          >
            <Plus />
          </button>
        </nav>
      </header>
      <div ref={field} className="familiar-field" data-zoomed={scale > 1} key={piece.slug}>
        <div
          className="familiar-image"
          style={{ aspectRatio: piece.ratio, width: `min(100cqw, ${piece.ratio * 100}cqh)` }}
        >
          <img src={piece.large} alt="" draggable={false} />
          {!failed && (
            <img
              src={piece.original}
              alt={piece.alt}
              draggable={false}
              onError={() => setFailed(true)}
            />
          )}
        </div>
      </div>
      <footer>
        <div aria-live="polite">
          <h2 id="focus-title">{piece.title}</h2>
          <small>{piece.facts}</small>
          <p>{piece.text}</p>
          {failed && <small>Original unavailable. Showing the preview.</small>}
        </div>
        <nav aria-label="Other works">
          <button aria-label="Previous piece" onClick={() => step(-1)}>
            <ArrowLeft />
          </button>
          <span>
            {number(index)} / {total}
          </span>
          <button aria-label="Next piece" onClick={() => step(1)}>
            <ArrowRight />
          </button>
        </nav>
      </footer>
    </dialog>
  );
}
