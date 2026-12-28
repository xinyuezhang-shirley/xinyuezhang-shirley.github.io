import { useLayoutEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useOwnerSession } from "@/hooks/useOwnerSession";
import { contact } from "@/content/contact";
import artwork from "./aftercurrent.svg?raw";
import { animateCover } from "./animateCover";
import "./aftercurrent.css";

const links = [
  ["Work", "/work"],
  ["Research", "/research"],
  ["Creative", "/creative"],
  ["Thoughts", "/thoughts"],
  ["About", "/about"],
  ["Résumé ↗", "/resume"],
];

export default function Home() {
  const { ownerMode } = useOwnerSession();
  const cover = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useLayoutEffect(() => {
    const root = cover.current;
    root.innerHTML = artwork;
    const cleanup = animateCover(root);
    return () => {
      cleanup();
      root.replaceChildren();
    };
  }, []);
  return (
    <div className="aftercurrent">
      <header>
        <Link to="/" aria-label="Shirley Zhang">
          Xinyue (Shirley) Zhang
        </Link>
        <nav>
          {links.map(([label, url]) => (
            <Link key={url} to={url}>
              {label}
            </Link>
          ))}
          {ownerMode && <Link to="/insights">Insights</Link>}
        </nav>
      </header>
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
          const href = (event.target as Element).closest("a.target")?.getAttribute("href");
          if (href?.startsWith("/")) {
            event.preventDefault();
            navigate(href);
          }
        }}
      />
      <footer>
        <a href={"mailto:" + contact.email}>{contact.email} ↗</a>
        <a href={contact.linkedin}>LinkedIn ↗</a>
        <a href={contact.github}>GitHub ↗</a>
        <a
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            window.scrollTo(0, 0);
          }}
        >
          Top ↑
        </a>
      </footer>
    </div>
  );
}
