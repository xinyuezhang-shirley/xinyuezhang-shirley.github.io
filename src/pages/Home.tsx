import { useLayoutEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import artwork from "./aftercurrent.svg?raw";
import { animateCover } from "./animateCover";
import "./aftercurrent.css";

export default function Home() {
  const cover = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useLayoutEffect(() => {
    const root = cover.current;
    const phone = window.matchMedia("(max-width:740px),(max-aspect-ratio:4/5)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cleanup: (() => void) | undefined;
    function renderArtwork() {
      cleanup?.();
      root.innerHTML = artwork;
      cleanup = animateCover(root, phone.matches, reduced.matches);
    }
    renderArtwork();
    phone.addEventListener("change", renderArtwork);
    reduced.addEventListener("change", renderArtwork);
    return () => {
      phone.removeEventListener("change", renderArtwork);
      reduced.removeEventListener("change", renderArtwork);
      cleanup?.();
      root.replaceChildren();
    };
  }, []);
  return (
    <div className="aftercurrent">
      <Nav theme="cover" />
      <h1 className="sr-only">Shirley Zhang — AI / software engineer &amp; daydreamer</h1>
      <div
        className="cover-art"
        ref={cover}
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          const href = (event.target as Element).closest("a")?.getAttribute("href");
          if (href?.startsWith("/")) {
            event.preventDefault();
            navigate(href);
          }
        }}
      />
      <Footer theme="cover">
        <svg aria-hidden="true" viewBox="0 0 1440 380" preserveAspectRatio="none">
          <g stroke="white" fill="none" opacity=".41">
            {Array.from({ length: 22 }, (_, index) => (
              <path
                key={index}
                d={`M-30 ${134 + index * 13} C340 ${-145 + index * 20} 685 ${608 + index * 8} 1470 ${20 + index * 13}`}
              />
            ))}
          </g>
        </svg>
      </Footer>
    </div>
  );
}
