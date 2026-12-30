import type { ReactNode } from "react";
import { contact } from "@/content/contact";
import "./site-chrome.css";

const links = [
  [contact.email, `mailto:${contact.email}`],
  ["LinkedIn", contact.linkedin],
  ["GitHub", contact.github],
];

/**
 * Same positions on every page, measured from the bottom (see site-chrome.css).
 * `theme` only changes the look; `children` is optional background artwork.
 */
export function Footer({
  theme = "paper",
  children,
}: {
  theme?: "cover" | "paper" | "folder" | "hall" | "lens" | "zine";
  children?: ReactNode;
}) {
  return (
    <footer id="contact" className={`site-footer site-footer--${theme}`}>
      {children}
      <section aria-labelledby="contact-heading">
        <h2 id="contact-heading">
          <span className="site-slot" data-slot="Get in touch">
            <span>Get in touch</span>
          </span>
        </h2>
        <div className="site-footer__links">
          {links.map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="site-slot"
              data-slot={`${label} ↗`}
              {...(href.startsWith("https:") && { target: "_blank", rel: "noopener noreferrer" })}
            >
              <span>{label} ↗</span>
            </a>
          ))}
        </div>
      </section>
    </footer>
  );
}
