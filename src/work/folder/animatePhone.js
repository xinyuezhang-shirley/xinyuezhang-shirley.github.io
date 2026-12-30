import { animateObjects } from "./animateObjects";
import { OPEN_QUESTION, questions } from "./jobs";

/** On a phone the page simply scrolls; papers scatter as each binder comes into view. */
export function animatePhone(root, jobs, start) {
  const controller = new AbortController();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pages = [...root.querySelectorAll("[data-right]")];
  const arrived = jobs.map(() => (reduced ? 1 : 0));
  let scale = 1;
  const objects = animateObjects(root, {
    jobs,
    questions,
    openQuestion: OPEN_QUESTION,
    arrived,
    reduced,
    signal: controller.signal,
    scale: () => scale,
    compact: true,
  });
  const fit = new ResizeObserver(() => {
    scale = pages[0].clientWidth / 566;
    root.style.setProperty("--scale", String(scale));
    root.style.setProperty("--unit", String(root.clientWidth / 390));
  });
  fit.observe(pages[0]);
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const index = pages.indexOf(target);
        arrived[index] = 1;
        if (index === jobs.length - 1 && !reduced) objects.spin.speed = 420;
        seen.unobserve(target);
      }
      objects.play();
    },
    { threshold: 0.35 },
  );
  for (const page of pages) seen.observe(page);
  // Leaving for a project remembers the job, so Back returns to it.
  root.addEventListener(
    "click",
    (event) => {
      const job = event.target.closest("a") && event.target.closest(".wf-binder")?.id.slice(4);
      if (job) history.replaceState(history.state, "", `#${job}`);
    },
    { signal: controller.signal },
  );
  if (start) root.querySelector(`#job-${CSS.escape(start)}`)?.scrollIntoView();
  return () => {
    controller.abort();
    fit.disconnect();
    seen.disconnect();
  };
}
