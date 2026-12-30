import { COLUMNS, runQuery } from "./query";

const REACH = 130;

/**
 * The things you can touch: loose papers, the query, the PwC questions and the brake disc.
 * `arrived[n]` says how far job n's page has landed: 0 still stacked, 1 scattered.
 */
export function animateObjects(
  root,
  { jobs, questions, openQuestion, arrived, reduced, signal, scale, compact },
) {
  const find = (selector) => root.querySelector(selector);
  const all = (selector) => [...root.querySelectorAll(selector)];
  const listen = (node, types, handler) => {
    for (const type of types.split(" ")) node.addEventListener(type, handler, { signal });
  };
  const RELEASE = "pointerup pointercancel lostpointercapture";

  // Papers: springs that always go home
  const papers = all("[data-right]").flatMap((page) =>
    [...page.querySelectorAll(".wf-loose")].map((node, order) => {
      const { rot, sx, sy, doc } = node.dataset;
      const paper = {
        node,
        doc,
        order,
        job: Number(page.dataset.right),
        home: { x: Number(sx), y: Number(sy), turn: Number(rot) },
        x: Number(sx),
        y: Number(sy),
        turn: 0,
        vx: 0,
        vy: 0,
        vturn: 0,
        held: null,
      };
      node.style.zIndex = order + 1;
      listen(node, "pointerdown", (event) => {
        if (event.button) return;
        if (event.pointerType === "mouse") event.preventDefault();
        paper.held = { fromX: event.clientX, fromY: event.clientY, x: 0, y: 0 };
        node.setPointerCapture(event.pointerId);
        node.classList.add("is-held");
        play();
      });
      listen(node, "pointermove", (event) => {
        if (!paper.held) return;
        const x = (event.clientX - paper.held.fromX) / scale();
        const y = (event.clientY - paper.held.fromY) / scale();
        const distance = Math.hypot(x, y) || 1;
        const give = (REACH * Math.tanh(distance / REACH)) / distance;
        paper.held.x = x * give;
        paper.held.y = y * give;
        play();
      });
      listen(node, RELEASE, () => {
        if (!paper.held) return;
        paper.held = null;
        node.classList.remove("is-held");
        play();
      });
      return paper;
    }),
  );

  const spin = { angle: 0, speed: 0, held: false, braking: false };
  const wheel = find(".wf-wheel");
  const caliper = find(".wf-caliper");
  let playing = 0;
  let before = 0;
  function play() {
    if (playing || signal.aborted) return;
    before = performance.now();
    playing = requestAnimationFrame(frame);
  }
  function frame(now) {
    const seconds = Math.min(0.034, (now - before) / 1000 || 0.016);
    before = now;
    let busy = false;
    for (const paper of papers) {
      const landed = arrived[paper.job];
      const { home, held } = paper;
      const x = home.x * (1 - landed) + (held?.x ?? 0);
      const y = home.y * (1 - landed) + (held?.y ?? 0);
      const turn = home.turn * landed + (held?.x ?? 0) * 0.04;
      if (reduced || landed === 0) Object.assign(paper, { x, y, turn, vx: 0, vy: 0, vturn: 0 });
      else {
        const pull = (held ? 420 : 150) * (1 - 0.05 * (paper.order % 5));
        const drag = held ? 32 : 13;
        const step = seconds / 4;
        for (let count = 0; count < 4; count++) {
          paper.vx += ((x - paper.x) * pull - paper.vx * drag) * step;
          paper.vy += ((y - paper.y) * pull - paper.vy * drag) * step;
          paper.vturn += ((turn - paper.turn) * pull - paper.vturn * drag) * step;
          paper.x += paper.vx * step;
          paper.y += paper.vy * step;
          paper.turn += paper.vturn * step;
        }
        const off = Math.hypot(x - paper.x, y - paper.y) + Math.abs(turn - paper.turn);
        if (off > 0.1 || Math.hypot(paper.vx, paper.vy) > 2) busy = true;
        else Object.assign(paper, { x, y, turn, vx: 0, vy: 0, vturn: 0 });
      }
      paper.node.style.transform = `translate(${paper.x}px,${paper.y}px) rotate(${paper.turn}deg)`;
    }
    if (spin.held) busy = true;
    else {
      if (reduced) spin.speed = 0;
      spin.speed *= Math.exp(-(spin.braking ? 7 : 0.55) * seconds);
      spin.angle += spin.speed * seconds;
      if (Math.abs(spin.speed) < 2) spin.speed = 0;
      else busy = true;
    }
    wheel.style.transform = `rotate(${spin.angle}deg)`;
    playing = busy ? requestAnimationFrame(frame) : 0;
  }

  // Tesla: drag the disc to spin it, press the caliper to brake
  const angleAt = (event) => {
    const box = wheel.getBoundingClientRect();
    return (
      (Math.atan2(
        event.clientY - (box.top + box.bottom) / 2,
        event.clientX - (box.left + box.right) / 2,
      ) *
        180) /
      Math.PI
    );
  };
  let grabbed = 0;
  let seen = 0;
  listen(wheel, "pointerdown", (event) => {
    if (event.button) return;
    if (event.pointerType === "mouse") event.preventDefault();
    spin.held = true;
    spin.speed = 0;
    grabbed = angleAt(event);
    seen = event.timeStamp;
    wheel.setPointerCapture(event.pointerId);
    wheel.classList.add("is-held");
    play();
  });
  listen(wheel, "pointermove", (event) => {
    if (!spin.held) return;
    const angle = angleAt(event);
    let moved = angle - grabbed;
    moved -= 360 * Math.round(moved / 360);
    grabbed = angle;
    spin.angle += moved;
    const seconds = Math.max(4, event.timeStamp - seen) / 1000;
    seen = event.timeStamp;
    spin.speed = spin.speed * 0.6 + Math.max(-1600, Math.min(1600, moved / seconds)) * 0.4;
  });
  listen(wheel, RELEASE, (event) => {
    if (!spin.held) return;
    spin.held = false;
    wheel.classList.remove("is-held");
    if (event.timeStamp - seen > 120) spin.speed = 0;
    play();
  });
  const brake = (on) => {
    spin.braking = on;
    caliper.classList.toggle("is-braking", on);
    play();
  };
  listen(caliper, "pointerdown", (event) => {
    event.preventDefault();
    caliper.setPointerCapture(event.pointerId);
    brake(true);
  });
  listen(caliper, RELEASE, () => brake(false));

  // PwC: a question brings its document to the top and swaps the card
  const pile = papers.filter((paper) => paper.doc !== undefined);
  const card = find(".wf-card");
  let asked = openQuestion;
  function ask(index) {
    const changed = index !== asked;
    asked = index;
    const moving = changed && !reduced;
    for (const paper of pile) {
      if (paper.doc === "note" || paper.doc === "reply") {
        paper.node.style.zIndex = paper.doc === "note" ? 40 : 41;
        if (paper.doc === "reply" && moving) Object.assign(paper, { y: 130, turn: -9 });
        continue;
      }
      const chosen = Number(paper.doc) === index;
      paper.node.style.zIndex = chosen ? 20 : paper.order + 1;
      paper.node.classList.toggle("is-cited", chosen);
      if (chosen && moving) Object.assign(paper, { x: 330, y: -20, turn: paper.home.turn + 9 });
    }
    const [title, reply] = card.children;
    title.textContent = questions[index].ask;
    reply.textContent = questions[index].reply;
    for (const button of all("[data-ask]"))
      button.setAttribute("aria-pressed", String(Number(button.dataset.ask) === index));
    play();
  }
  for (const button of all("[data-ask]"))
    listen(button, "click", () => ask(Number(button.dataset.ask)));

  // VortexNet: rows that match turn lime and slide out; a single match grows
  const input = find(".wf-query");
  const answer = find(".wf-answer");
  const rows = new Map(jobs.map((job, index) => [job, all(".wf-row")[index]]));
  const table = jobs.map((job) => ({
    job,
    company: job.company,
    title: job.role,
    started: job.started,
    ended: job.ended,
  }));
  const columns = compact ? [14, 0, 262, 370] : [14, 136, 326, 398];
  [...find(".wf-columns").children].forEach((name, index) => {
    name.style.left = `${columns[index]}px`;
  });
  function show() {
    let result;
    try {
      result = runQuery(input.value, table);
    } catch (error) {
      answer.textContent = error.message;
      return;
    }
    const { matched, count } = result;
    const single = matched.size === 1 && !count;
    const usual = (440 - 24 - (single ? 124 : 0)) / (single ? 4 : 5);
    let top = 0;
    for (const row of result.rows) {
      const node = rows.get(row.job);
      const on = matched.has(row);
      const large = single && on;
      const height = large ? 124 : usual;
      node.classList.toggle("is-on", on);
      node.classList.toggle("is-large", large);
      node.style.top = `${top}px`;
      node.style.height = `${height}px`;
      const line = large ? 86 : height / 2 - (compact ? 13 : 9);
      COLUMNS.forEach((column, index) => {
        const cell = node.children[index];
        cell.style.left = `${large && index === 1 ? 14 : columns[index]}px`;
        cell.style.top = `${index ? line : large ? 12 : height / 2 - 17}px`;
        cell.style.opacity = on && !result.columns.includes(column) ? 0 : 1;
      });
      top += height + 6;
    }
    answer.textContent = count
      ? `count(*) is ${matched.size}.`
      : matched.size
        ? `${matched.size} of ${table.length} rows. Edit the query to pull different ones.`
        : "No rows match.";
  }
  listen(input, "input", show);

  show();
  ask(openQuestion);
  signal.addEventListener("abort", () => cancelAnimationFrame(playing));
  return { play, spin, input };
}
