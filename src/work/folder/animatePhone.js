import { animateObjects } from "./animateObjects";
import { OPEN_QUESTION, questions } from "./jobs";

function swingBadge(root, reduced, signal) {
  const hanger = root.querySelector(".wf-swing");
  const badge = hanger.querySelector(".wf-badge");
  const limit = (angle) => Math.min(6, Math.max(-32, angle));
  const rest = -3;
  let angle = reduced ? rest : -10;
  let speed = 0;
  let grip;
  let frame = 0;
  let time = 0;

  function paint() {
    hanger.style.transform = `rotate(${angle}deg)`;
  }

  function swing(now) {
    const seconds = Math.min(0.032, (now - time) / 1000);
    time = now;
    speed -= ((angle - rest) * 36 + speed * 2.8) * seconds;
    angle += speed * seconds;
    if (angle > 6) speed = Math.min(0, speed);
    angle = limit(angle);
    if (Math.abs(speed) + Math.abs(angle - rest) < 0.08) {
      angle = rest;
      speed = 0;
      frame = 0;
    } else frame = requestAnimationFrame(swing);
    paint();
  }

  function release() {
    grip = null;
    if (reduced) {
      angle = rest;
      paint();
    } else {
      time = performance.now();
      frame = requestAnimationFrame(swing);
    }
  }

  badge.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button || !event.isPrimary) return;
      cancelAnimationFrame(frame);
      badge.setPointerCapture(event.pointerId);
      grip = { start: event.clientX, angle, width: root.clientWidth, time: event.timeStamp };
      speed = 0;
    },
    { signal },
  );
  badge.addEventListener(
    "pointermove",
    (event) => {
      if (!grip || !event.isPrimary) return;
      const next = limit(grip.angle - ((event.clientX - grip.start) * 110) / grip.width);
      speed = Math.max(
        -85,
        Math.min(85, ((next - angle) * 1000) / Math.max(8, event.timeStamp - grip.time)),
      );
      angle = next;
      grip.time = event.timeStamp;
      paint();
    },
    { signal },
  );
  badge.addEventListener(
    "lostpointercapture",
    (event) => {
      if (grip && event.isPrimary) release();
    },
    { signal },
  );
  let lastScroll = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      const delta = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (grip || reduced || lastScroll > root.clientWidth * 1.4) return;
      speed = Math.max(-40, Math.min(40, speed + delta * 0.18));
      if (!frame) release();
    },
    { signal, passive: true },
  );
  signal.addEventListener("abort", () => cancelAnimationFrame(frame));
  paint();
  release();
}

export function animatePhone(root, jobs, start) {
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const notebook = root.querySelector(".wf-notebook");
  const view = root.querySelector(".wf-phone-view");
  const binder = root.querySelector(".wf-binder");
  const covers = root.querySelector(".wf-lying");
  const pages = [...root.querySelectorAll("[data-right]")];
  const words = [...root.querySelectorAll(".wf-sheet--words")];
  const arrived = jobs.map(() => 0);
  swingBadge(root, reduced, signal);
  let scale = 1;
  const objects = animateObjects(root, {
    jobs,
    questions,
    openQuestion: OPEN_QUESTION,
    arrived,
    reduced,
    signal,
    scale: () => scale,
    compact: true,
  });

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => value * value * (3 - 2 * value);
  const readingFraction = 0.38;
  const turnFraction = 0.52;
  let step;
  let position = 0;
  let target = 0;
  let frame = 0;
  let lastTime;
  let previous = -1;

  function draw() {
    const current = Math.floor(position);
    const turn = ease(position - current);
    const active = current + Math.round(turn);

    function face(node, visible, rotation, shade) {
      node.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;
      node.style.transform = rotation ? `rotateX(${rotation}deg)` : "none";
      node.style.zIndex = rotation ? 2 : 1;
      node.style.setProperty("--shade", shade);
    }

    const shade = Math.sin(turn * Math.PI);
    for (let index = 0; index < jobs.length; index++) {
      const outgoing = index === current;
      const incoming = index === current + 1;
      face(
        words[index],
        outgoing || (incoming && turn >= 0.5),
        incoming ? 180 * (turn - 1) : 0,
        shade,
      );
      if (outgoing || incoming) {
        words[index].style.setProperty("--title-opacity", outgoing ? clamp((0.75 - turn) * 5) : 1);
      }
      face(
        pages[index],
        (outgoing && turn < 0.5) || (incoming && turn > 0),
        outgoing ? 180 * turn : 0,
        shade,
      );
      if (previous !== active) pages[index].parentElement.inert = index !== active;
    }
    if (previous !== active) {
      previous = active;
      arrived[active] = 1;
      if (active === jobs.length - 1 && !reduced) objects.spin.speed = 420;
      objects.play();
    }
  }

  function advance(now) {
    const distance = target - position;
    const amount = (Math.max(0, now - lastTime) / 440) * Math.max(1, Math.abs(distance));
    lastTime = now;
    position = Math.abs(distance) <= amount ? target : position + Math.sign(distance) * amount;
    draw();
    frame = position === target ? 0 : requestAnimationFrame(advance);
  }

  function followScroll(instant = false) {
    const offset = Math.max(0, -notebook.getBoundingClientRect().top);
    const halfTurn = (turnFraction * view.clientHeight) / 2;
    target = Math.min(jobs.length - 1, Math.floor((offset + halfTurn) / step));
    if (instant || reduced) {
      cancelAnimationFrame(frame);
      frame = 0;
      position = target;
      draw();
    } else if (!frame && position !== target) {
      lastTime = performance.now();
      frame = requestAnimationFrame(advance);
    }
  }

  function fit() {
    const height = view.clientHeight;
    const before = notebook.getBoundingClientRect().top;
    const oldStep = step;
    const pinned = before < 0 && -before < notebook.offsetHeight - height;
    scale = Math.min(pages[0].clientWidth / 566, pages[0].clientHeight / 710);
    root.style.setProperty("--scale", String(scale));
    root.style.setProperty("--unit", String(covers.clientWidth / 390));
    step = (readingFraction + turnFraction) * height;
    if (step === oldStep) return;
    notebook.style.height = `${height + step * (jobs.length - 1) + readingFraction * height}px`;
    if (oldStep && pinned) {
      window.scrollBy({ top: before * (1 - step / oldStep), behavior: "instant" });
    }
    followScroll(true);
  }

  const observer = new ResizeObserver(fit);
  observer.observe(binder);
  observer.observe(view);
  fit();
  window.addEventListener("scroll", () => followScroll(), { signal, passive: true });
  root.addEventListener(
    "click",
    (event) => {
      const job = event.target.closest("a") && event.target.closest(".wf-spread")?.id.slice(4);
      if (job) history.replaceState(history.state, "", `#${job}`);
    },
    { signal },
  );

  const index = jobs.findIndex((job) => job.id === start);
  if (index >= 0) {
    window.scrollTo({
      top: window.scrollY + notebook.getBoundingClientRect().top + index * step,
      behavior: "instant",
    });
    followScroll(true);
  }
  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}
