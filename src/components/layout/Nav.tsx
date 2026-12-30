import { Link, NavLink } from "react-router-dom";
import { useOwnerSession } from "@/hooks/useOwnerSession";
import "./site-chrome.css";

const links = [
  ["Work", "/work"],
  ["Research", "/research"],
  ["Creative", "/creative"],
  ["Thoughts", "/thoughts"],
  ["About", "/about"],
  ["Résumé", "/resume"],
];

/** Same positions on every page (see site-chrome.css); `theme` only changes the look. */
export function Nav({ theme = "paper" }: { theme?: "cover" | "paper" | "folder" }) {
  const { ownerMode } = useOwnerSession();
  const items = ownerMode ? [...links, ["Insights", "/insights"]] : links;

  return (
    <header className={`site-header site-header--${theme}`}>
      <Link to="/">Xinyue (Shirley) Zhang</Link>
      <nav aria-label="Main">
        {items.map(([label, url]) => (
          <NavLink key={url} to={url} className="site-slot" data-slot={label}>
            <span>{label}</span>
            {url === "/resume" && (
              <span aria-hidden="true" className="resume-arrow">
                ↗
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
