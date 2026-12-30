import { Link } from "react-router-dom";
import { projects, research, type ProjectEntry } from "@/content/projects";
import { useNextPageFromTop } from "@/hooks/useNextPageFromTop";

function Entries({ entries }: { entries: ProjectEntry[] }) {
  return (
    <ul className="border-b border-line">
      {entries.map(({ name, what, where, dates, people, to }) => {
        const external = to.startsWith("https:");
        const row = (
          <>
            <h3 className="font-serif text-heading-1 text-ink transition-colors group-hover:text-accent">
              {name}
              {external && <span aria-label=" (opens in a new tab)"> ↗</span>}
            </h3>
            <div>
              <p className="font-serif text-xl leading-snug text-ink">{what}</p>
              {people && (
                <p className="mt-2 font-sans text-[0.9375rem] text-ink-soft">
                  with {people.join(" and ")}
                </p>
              )}
            </div>
            <div className="font-sans text-[0.9375rem] leading-relaxed text-ink-soft">
              {dates && <p>{dates}</p>}
              {where && <p>{where}</p>}
            </div>
          </>
        );
        const look =
          "group grid gap-x-10 gap-y-3 py-8 md:grid-cols-[5fr_5fr_4fr] md:items-baseline md:py-9";
        return (
          <li key={to} className="border-t border-line">
            {external ? (
              <a href={to} target="_blank" rel="noopener noreferrer" className={look}>
                {row}
              </a>
            ) : (
              <Link to={to} className={look}>
                {row}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Projects() {
  return (
    <div className="container pb-8 pt-12 md:pt-20" onClick={useNextPageFromTop()}>
      <h1 className="mb-12 font-serif text-display-2 font-light text-ink md:mb-16">Projects</h1>
      <Entries entries={projects} />
      <h2 className="mb-12 mt-24 font-serif text-display-2 font-light text-ink md:mb-16 md:mt-32">
        Research
      </h2>
      <Entries entries={research} />
    </div>
  );
}
