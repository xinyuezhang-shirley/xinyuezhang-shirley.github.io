import { animateObjects } from "./animateObjects";
import { OPEN_QUESTION, questions } from "./jobs";
import { media } from "./materials";

const mix = (from, to, amount) => from + (to - from) * amount;
const clamp = (value) => Math.max(0, Math.min(1, value));
const ease = (value) => value * value * (3 - 2 * value);

// Scroll is measured in units: one to turn the folder sideways, then one for each page.
// A page turns during the first 65% of its unit and lies still for the rest.
const TURNING = 0.65;
const CLOSED_X = -270; // closed, the folder sits mid-desk; it slides right to make room as it opens
const HANG = [150, 235, 320, 405, 490]; // the badge drops one stop per job
const PULL = 2600; // gravity on the badge
const STRETCH = 70; // stiffness of the lanyard

export function animateFolder(root, { jobs, titles, start }) {
  const find = (selector) => root.querySelector(selector);
  const all = (selector) => [...root.querySelectorAll(selector)];
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const last = jobs.length - 1;
  const UNITS = jobs.length + 1.35;
  const step = (value) => (reduced ? (value < 0.5 ? 0 : 1) : ease(clamp(value)));

  const view = find(".wf-view");
  const stage = find(".wf-stage");
  const menu = find(".site-header nav");
  const world = find(".wf-world");
  const closed = find(".wf-closed");
  const back = find(".wf-cover--back");
  const left = jobs.map((_, index) => find(`[data-left="${index}"]`));
  const right = jobs.map((_, index) => find(`[data-right="${index}"]`));
  const flap = find('[data-right="cover"]');
  const halves = all(".wf-half");
  const desk = all(".wf-desk");
  const layers = {
    base: find(".wf-board--right"),
    baseLeft: find(".wf-board--left"),
    tabs: find(".wf-tabs"),
    right: find(".wf-stack--right"),
    left: find(".wf-stack--left"),
    rings: find(".wf-rings"),
  };
  const underRight = all(".wf-tabs .wf-tab--right");
  const underLeft = all(".wf-tabs .wf-tab--left");
  const depthRight = [...layers.right.children];
  const depthLeft = [...layers.left.children];
  const [previous, next] = all("[data-step]");
  const announce = find("[data-announce]");
  const titleRow = jobs.map((job) =>
    titles.findIndex((title) => title.join() === job.badge.join()),
  );

  let scale = 1;
  let top = 0; // where the window's top edge falls on the stage
  const arrived = jobs.map(() => 0);
  const objects = animateObjects(root, {
    jobs,
    questions,
    openQuestion: OPEN_QUESTION,
    arrived,
    reduced,
    signal,
    scale: () => scale,
  });

  // ---- The turning page. Front and back are pictures of the finished pages.
  const turn = find(".wf-turn");
  const strips = all(".wf-strip3d");
  const fronts = strips.map((strip) => strip.children[0]);
  const backs = strips.map((strip) => strip.children[1]);
  const castRight = find(".wf-cast--right");
  const castLeft = find(".wf-cast--left");
  const picture = (index) => [
    media(`turn-right-${index ? index - 1 : "cover"}`),
    media(`turn-left-${index}`),
  ];
  // Fetched once the page has settled, so they never compete with the first view.
  const warmed = [];
  const warm = setTimeout(() => {
    for (const source of jobs.flatMap((_, index) => picture(index))) {
      const image = new Image();
      image.src = source;
      warmed.push(image);
    }
  }, 300);
  let pictured = -1;
  function bend(index, amount) {
    const turning = index >= 0;
    for (const node of [turn, castRight, castLeft])
      node.style.visibility = turning ? "visible" : "hidden";
    if (!turning) return;
    if (pictured !== index) {
      pictured = index;
      const [front, reverse] = picture(index);
      for (const node of fronts) node.style.backgroundImage = `url(${front})`;
      for (const node of backs) node.style.backgroundImage = `url(${reverse})`;
    }
    // The hand leads the outer edge over, then the page trails behind it. The cover is stiff.
    const stiffness = index === 0 ? 0.12 : 1;
    const wave = Math.sin(Math.PI * amount);
    const curl = (amount < 0.5 ? -74 : 58) * Math.abs(Math.sin(2 * Math.PI * amount)) * stiffness;
    let angle = 0;
    strips.forEach((strip, order) => {
      const along = order / strips.length;
      const wanted = order
        ? angle + (curl / (strips.length - 1)) * (1.7 - 1.4 * along)
        : -180 * amount - curl * 0.42;
      const limited = Math.max(-180, Math.min(0, wanted));
      strip.style.transform = `rotateY(${limited - angle}deg)`;
      angle = limited;
      // Light comes from the upper left: a page facing left is lit, one facing right is in shade.
      const facing = Math.cos((angle * Math.PI) / 180);
      const side = -Math.sin((angle * Math.PI) / 180);
      const showFront = facing > -0.02;
      const showBack = facing < 0.02;
      fronts[order].style.display = showFront ? "" : "none";
      backs[order].style.display = showBack ? "" : "none";
      if (showFront)
        fronts[order].style.filter =
          `brightness(${(1 - 0.36 * side * (1 - 0.3 * facing)).toFixed(3)})`;
      if (showBack)
        backs[order].style.filter =
          `brightness(${(1 + 0.1 * side - 0.42 * side * Math.max(0, facing) - 0.12 * side * side).toFixed(3)})`;
    });
    const reach = (value) => `scaleX(${Math.max(0.05, Math.min(1, value))})`;
    castRight.style.opacity = amount < 0.5 ? 0.25 + 0.75 * wave : wave * 0.55;
    castRight.style.transform = reach(1.15 * Math.cos(Math.PI * amount * 0.72) + 0.15);
    castLeft.style.opacity = amount < 0.5 || index === 0 ? 0 : wave;
    castLeft.style.transform = reach(-1.15 * Math.cos(Math.PI * amount) + 0.2);
  }

  // ---- The badge. It hangs from the very top of the window, so the lanyard is one
  // unbroken strap however tall the window is.
  const badge = find(".wf-badge");
  const titleStrip = find(".wf-titles");
  const straps = all(".wf-lanyard > path");
  let size = 1;
  let rest;
  let hung = null;
  let held = null;
  let grip;
  let swinging = 0;
  let before = 0;
  function hang() {
    badge.style.left = `${hung.x - 105}px`;
    badge.style.top = `${hung.y + 66}px`;
    badge.style.scale = size;
    badge.style.transform = `rotate(${hung.turn}deg)`;
    badge.style.zIndex = held ? 7 : 5;
    const slack = Math.max(0, rest.y - top - Math.hypot(hung.x - rest.x, hung.y - top));
    const strap = (x) =>
      `M${x} ${top}Q${(x + hung.x) / 2} ${(hung.y + top) / 2 + slack * 0.9} ${hung.x} ${hung.y}`;
    for (const path of straps) {
      path.setAttribute("stroke-width", 26 * size);
      path.setAttribute("d", strap(rest.x - 227 * rest.spread) + strap(rest.x + 139 * rest.spread));
    }
  }
  function swing(seconds) {
    const dx = hung.x - rest.x;
    const dy = hung.y - top;
    const distance = Math.hypot(dx, dy) || 1;
    const ux = dx / distance;
    const uy = dy / distance;
    const length = rest.y - top - PULL / STRETCH;
    if (held) {
      const follow = Math.min(1, seconds * 40);
      const x = hung.x + (held.x - hung.x) * follow;
      const y = hung.y + (held.y - hung.y) * follow;
      Object.assign(hung, { vx: (x - hung.x) / seconds, vy: (y - hung.y) / seconds, x, y });
    } else {
      const taut = distance > length;
      const force = taut ? -STRETCH * (distance - length) - 9 * (hung.vx * ux + hung.vy * uy) : 0;
      hung.vx += (force * ux - 2 * hung.vx) * seconds;
      hung.vy += (force * uy + PULL - 2 * hung.vy) * seconds;
      hung.x += hung.vx * seconds;
      hung.y += hung.vy * seconds;
    }
    // It tilts in line with the lanyard and drags behind its own speed.
    const line = (-Math.atan2(dx, Math.max(60, dy)) * 180) / Math.PI;
    const lag = Math.max(-40, Math.min(40, hung.vx * 0.03));
    const tilt = held ? line * 0.35 + lag : line + lag * 0.4;
    const wanted = rest.turn + Math.max(-65, Math.min(65, tilt));
    hung.vturn += ((wanted - hung.turn) * 130 - hung.vturn * 5) * seconds;
    hung.turn += hung.vturn * seconds;
  }
  function loop(now) {
    const seconds = Math.min(0.034, (now - before) / 1000 || 0.016);
    before = now;
    const still = { vx: 0, vy: 0, vturn: 0 };
    if (reduced) Object.assign(hung, held ?? { x: rest.x, y: rest.y }, { turn: rest.turn }, still);
    else for (let count = 0; count < 8; count++) swing(seconds / 8);
    const quiet =
      !held &&
      Math.hypot(hung.x - rest.x, hung.y - rest.y) < 0.3 &&
      Math.hypot(hung.vx, hung.vy) < 4 &&
      Math.abs(hung.turn - rest.turn) < 0.1 &&
      Math.abs(hung.vturn) < 1;
    if (quiet) Object.assign(hung, { x: rest.x, y: rest.y, turn: rest.turn }, still);
    hang();
    swinging = quiet ? 0 : requestAnimationFrame(loop);
  }
  function wake() {
    if (swinging || signal.aborted) return;
    before = performance.now();
    swinging = requestAnimationFrame(loop);
  }
  const listen = (node, types, handler, options) => {
    for (const type of types.split(" "))
      node.addEventListener(type, handler, { signal, ...options });
  };
  const pointer = (event) => {
    const box = stage.getBoundingClientRect();
    return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale };
  };
  listen(badge, "pointerdown", (event) => {
    if (event.button) return;
    event.preventDefault();
    const { x, y } = pointer(event);
    grip = { x: x - hung.x, y: y - hung.y };
    held = { x: hung.x, y: hung.y };
    badge.setPointerCapture(event.pointerId);
    badge.classList.add("is-held");
    wake();
  });
  listen(badge, "pointermove", (event) => {
    if (!held) return;
    const { x, y } = pointer(event);
    held = {
      x: Math.max(40, Math.min(1400, x - grip.x)),
      y: Math.max(top + 20, Math.min(860, y - grip.y)),
    };
  });
  listen(badge, "pointerup pointercancel lostpointercapture", () => {
    if (!held) return;
    held = null;
    badge.classList.remove("is-held");
    wake();
  });

  // ---- Scroll decides where everything is.
  const distance = () => root.offsetHeight - view.offsetHeight;
  const position = () => clamp(-root.getBoundingClientRect().top / distance()) * UNITS;
  const layer = (node, visible, order) => {
    node.style.visibility = visible ? "visible" : "hidden";
    node.style.zIndex = order;
  };
  const cover = (amount) =>
    `translate(${86 * amount}px,${-385 * amount + 400 * amount * (1 - amount)}px) ` +
    `rotate(${90 * amount}deg) scale(${1 - 0.3783 * amount},${1 - 0.4684 * amount}) ` +
    `rotate(${-6 * amount}deg)`;
  for (const node of all(".wf-world .wf-cover")) node.style.transform = cover(1);
  let announced = -1;

  function draw() {
    const width = view.clientWidth;
    const height = view.clientHeight;
    scale = Math.min(width / 1440, height / 900);
    top = Math.min(0, (900 - height / scale) / 2) - 10;
    // In narrower windows the menu reaches the middle, so the desk moves over to keep the lanyard clear of it.
    const clear = menu.getBoundingClientRect().left - width / 2 - 13 * scale - 8;
    const nudge = Math.max(-40 * scale, Math.min(0, clear));
    stage.style.transform = `translateX(${nudge}px) scale(${scale}) translate(-50%,-50%)`;

    const at = position();
    const opening = step(at / 0.9);
    const page = at - 1;
    const open = page >= 0;
    const index = Math.max(0, Math.min(last, Math.floor(page)));
    const amount = open ? step((page - index) / TURNING) : 0;
    const turning = open && amount > 0 && amount < 1;

    // Closed, turning sideways
    const shift = open ? (index ? 0 : CLOSED_X * (1 - amount)) : CLOSED_X;
    world.style.transform = `translateX(${shift}px)`;
    for (const node of desk) {
      const away = 1 - step((at - 0.15) / 0.75);
      const { dx, dy } = node.dataset;
      node.style.transform = `translate(${dx * away}px,${dy * away}px) rotate(${dx * away * 0.02}deg)`;
    }
    closed.firstElementChild.style.transform = `translateX(${CLOSED_X * opening}px) ${cover(opening)}`;
    closed.style.visibility = open ? "hidden" : "visible";
    layer(back, open && !index && amount < 0.6, 0);
    back.style.opacity = 1 - clamp(amount / 0.6);

    // The open folder and the pages waiting on each side
    const under = amount < 1 ? index - 1 : index;
    layer(layers.base, open, 0);
    layer(layers.baseLeft, open && (index > 0 || amount === 1), 0);
    layer(layers.tabs, open, 1);
    layer(layers.right, open, 1);
    layer(layers.left, open && index > 0, 1);
    layer(layers.rings, open && (index > 0 || amount > 0.08), !index && amount < 0.5 ? 3 : 5);
    layers.rings.style.clipPath = !index && amount < 0.5 ? "inset(0 0 0 720px)" : "none";
    for (const node of depthRight)
      node.style.display = node.dataset.depth <= last - index ? "" : "none";
    for (const node of depthLeft) node.style.display = node.dataset.depth <= under ? "" : "none";
    underRight.forEach((node, tab) => {
      node.style.visibility = open && tab > index ? "visible" : "hidden";
    });
    underLeft.forEach((node, tab) => {
      node.style.visibility = open && tab < under - 1 ? "visible" : "hidden";
    });

    // The live pages; hidden ones are out of reach of the keyboard and screen readers
    const showing = new Map();
    if (open) {
      if (amount < 1 && index) showing.set(left[index - 1], 2);
      if (amount > 0 || !index) showing.set(right[index], 2);
      if (amount === 0) showing.set(index ? right[index - 1] : flap, index ? 2 : 4);
      if (amount === 1) showing.set(left[index], 2);
    }
    for (const node of halves) layer(node, showing.has(node), showing.get(node) ?? 0);
    bend(turning ? index : -1, amount);

    const tesla = arrived[last];
    arrived.fill(0);
    if (open) {
      if (index) arrived[index - 1] = 1 - amount;
      arrived[index] = amount;
    }
    if (!reduced) objects.spin.speed += (arrived[last] - tesla) * 420;
    objects.play();

    const reading = open && (index > 0 || amount >= 0.6);
    previous.classList.toggle("is-off", !reading);
    next.classList.toggle("is-off", !reading || (index === last && amount > 0.6));
    const current = !reading ? -1 : amount > 0.6 ? index : index - 1;
    if (current !== announced) {
      if (current >= 0)
        announce.textContent = `${jobs[current].company}, ${jobs[current].role}, ${current + 1} of ${jobs.length}`;
      announced = current;
    }

    // The badge drops one stop per page and its title slides through the slot
    size = 1.25 - 0.45 * opening;
    const y = open
      ? index
        ? mix(HANG[index - 1], HANG[index], amount)
        : HANG[0]
      : mix(408, HANG[0], opening);
    rest = {
      x: mix(540, 720, opening),
      y: y - 66 * size,
      turn: -3 * (1 - opening),
    };
    rest.spread = 1 - opening; // two straps in a V while closed, one when open
    const row = index && open ? mix(titleRow[index - 1], titleRow[index], amount) : 0;
    titleStrip.setAttribute("transform", `translate(0 ${-76 * row})`);
    if (!hung) {
      hung = { ...rest, vx: 0, vy: 0, vturn: 0 };
      hang();
    }
    wake();
  }

  // ---- Tabs, buttons and arrow keys
  let goal = null;
  const stop = (index) => (index < 0 ? 0 : ((1.8 + index) / UNITS) * distance());
  const nearest = () => goal ?? Math.max(-1, Math.min(last, Math.round(position() - 1.8)));
  const go = (index, behavior = reduced ? "auto" : "smooth") => {
    goal = Math.max(-1, Math.min(last, index));
    window.scrollTo({
      top: root.getBoundingClientRect().top + window.scrollY + stop(goal),
      behavior,
    });
  };
  const letGo = () => {
    goal = null;
  };
  listen(window, "scrollend wheel touchmove", letGo, { passive: true });
  listen(root, "click", (event) => {
    // Leaving for a project remembers the job, so Back opens the folder there.
    const page = event.target.closest("a") && event.target.closest("[data-left]");
    if (page) history.replaceState(history.state, "", `#${jobs[page.dataset.left].id}`);
    const button = event.target.closest("[data-go], [data-step]");
    if (!button) return;
    const { go: job, step: by } = button.dataset;
    go(job === undefined ? nearest() + Number(by) : Number(job));
  });
  listen(document, "keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
    // Past the folder, the arrows belong to the page again.
    if (root.getBoundingClientRect().bottom < view.offsetHeight * 0.5) return;
    if (event.key === "ArrowRight") go(nearest() + 1);
    if (event.key === "ArrowLeft") go(nearest() - 1);
  });

  let drawing = 0;
  listen(
    window,
    "scroll",
    () => {
      cancelAnimationFrame(drawing);
      drawing = requestAnimationFrame(draw);
    },
    { passive: true },
  );
  listen(window, "resize", draw);
  if (start >= 0) go(start, "instant");
  goal = null;
  draw();

  return () => {
    controller.abort();
    clearTimeout(warm);
    cancelAnimationFrame(swinging);
    cancelAnimationFrame(drawing);
  };
}
