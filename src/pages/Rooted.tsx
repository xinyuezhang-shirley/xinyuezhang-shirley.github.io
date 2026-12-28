import { useState } from "react";
import { Link } from "react-router-dom";

const branches = [
  [
    "Run a pilot",
    "Compare completion with the existing flow. Expand the rollout if more people finish onboarding.",
  ],
  [
    "Launch to everyone",
    "Monitor drop-off after launch. Roll back if fewer people finish onboarding.",
  ],
];

export default function Rooted() {
  const [choice, setChoice] = useState<number | null>(null);
  return (
    <article className="mx-auto max-w-3xl px-6 py-20">
      <Link className="font-mono" to="/">
        ↖ Project map
      </Link>
      <h1 className="mt-16 font-serif text-8xl">Rooted</h1>
      <p className="mt-6 text-xl">
        A decision trajectory tracker for product managers. Follow a decision from the initial
        assumption to the outcome that would change your mind.
      </p>
      <section className="mt-20 border-t pt-8">
        <p className="font-mono text-blue-700">Illustrative decision</p>
        <h2 className="mt-4 font-serif text-4xl">How should we release a new onboarding flow?</h2>
        <div className="my-8 flex flex-wrap gap-8">
          {branches.map(([label], index) => (
            <button
              key={label}
              aria-pressed={choice === index}
              onClick={() => setChoice(index)}
              className="border-l border-blue-700 px-3 py-2 font-mono aria-pressed:bg-blue-700 aria-pressed:text-white"
            >
              {label}
            </button>
          ))}
        </div>
        <p aria-live="polite">{choice !== null && branches[choice][1]}</p>
      </section>
    </article>
  );
}
