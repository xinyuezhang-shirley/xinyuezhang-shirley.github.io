export function animateCover(root) {
  const listeners = new AbortController();
  let restore;

  function connect() {
    const ratio = Math.min(1, 1120 / document.documentElement.clientWidth);
    const endX = 720 + 554 * ratio,
      endY = 806 + 56 * ratio;
    const segment = " C1485 376 1512 762 " + endX + " " + endY;
    const tangent = (endY - 762) / (1512 - endX);
    root.querySelector("#trace").setAttribute("d", "M353 498 C478 636 630 425 1014 403" + segment);
    root.querySelector("#rootline").setAttribute("d", "M692 446 Q843 409 1014 403" + segment);
    for (const route of root.querySelectorAll(".atlas svg>path.thread,#carrier")) {
      if (!route.dataset.base) route.dataset.base = route.getAttribute("d");
      route.setAttribute(
        "d",
        route.dataset.base.replace("1060 909", "1060 " + (806 + 214 * tangent)),
      );
    }
  }
  connect();
  window.addEventListener("resize", connect, { signal: listeners.signal });
  const flash = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.querySelectorAll("#blocks .cut").forEach((piece, index) => {
      piece.getAnimations().forEach((animation) => animation.cancel());
      piece.animate(
        [
          { opacity: 1, transform: "translateX(var(--dx))" },
          { opacity: 1, transform: "translateX(4px)" },
          { opacity: 0 },
          { opacity: 1, transform: "translateX(-8px)" },
          { opacity: 0 },
        ],
        { duration: 490, delay: (index % 3) * 48, easing: "steps(2,end)" },
      );
    });
    root
      .querySelector("#blocks")
      .animate([{ opacity: 1 }, { opacity: 1 }, { opacity: 0 }], { duration: 610 });
  };
  const find = (selector) => root.querySelector(selector);
  const svg = find("svg"),
    arrival = find("#arrival"),
    eye = find("#eye");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const carrier = find("#carrier");
  let distance = carrier.getTotalLength();
  const forms = [...root.querySelectorAll(".form")].map((form, index) => [
    ...form.querySelectorAll(
      index === 4 ? "#choice" : !index ? "path" : index === 3 ? ":scope > ellipse" : "ellipse",
    ),
  ]);
  forms.flat().forEach((ring) => (ring.dataset.rest = ring.getAttribute("transform") || ""));
  const guides = [...root.querySelectorAll('.atlas textPath:not([href="#verse"])')];
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const tau = 2 * Math.PI;
  const glyphs = find("#dream");
  const letterOffsets = Array.from(
    glyphs.textContent,
    (_, index) => glyphs.getStartPositionOfChar(index).x,
  );
  const group = document.createElementNS(svg.namespaceURI, "g");
  for (const attr of glyphs.attributes) group.setAttribute(attr.name, attr.value);
  glyphs.replaceWith(group);
  group.replaceChildren(
    ...Array.from(glyphs.textContent, (letter, index) => {
      const span = document.createElementNS(svg.namespaceURI, "text");
      span.style.transformOrigin = "center";
      span.style.transformBox = "fill-box";
      span.setAttribute("x", letterOffsets[index]);
      span.setAttribute("y", 0);
      span.textContent = letter;
      if (!motion.matches) {
        const frames = Array.from({ length: 49 }, (_, step) => {
          const phase = (step * Math.PI) / 24 + index * 0.58;
          return {
            transform:
              "translate(" +
              (8 * Math.cos(phase) + 3 * Math.sin(2 * phase)) +
              "px," +
              (9 * Math.sin(phase) + 3 * Math.cos(2 * phase)) +
              "px) rotate(" +
              2 * Math.sin(phase) +
              "deg)",
          };
        });
        span.animate(frames, { duration: 13200 + index * 217, iterations: Infinity });
      }
      return span;
    }),
  );
  const dust = find("#transfer");
  let seed = 42;
  function sample() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let index = 0; index < 310; index++) {
    const path = find("#edge");
    const ratio = 0.38 + 0.56 * sample();
    const point = path.getPointAtLength(path.getTotalLength() * ratio);
    const fleck = document.createElementNS(svg.namespaceURI, "rect");
    const size = 0.6 + sample() * 2.6;
    fleck.setAttribute("width", size);
    fleck.setAttribute("height", size);
    fleck.setAttribute("fill", sample() > 0.84 ? "#213dec" : "#1c2027");
    fleck.setAttribute("x", point.x);
    fleck.setAttribute("y", point.y);
    const drop = 7 + sample() ** 2 * 44;
    dust.append(fleck);
    if (motion.matches) fleck.setAttribute("opacity", ".24");
    else
      fleck.animate(
        [
          { transform: "translate(0,-5px)", opacity: 0.88 },
          { transform: "translate(" + -drop * 0.24 + "px," + drop + "px)", opacity: 0 },
        ],
        { duration: 2700 + sample() * 4200, delay: -sample() * 7100, iterations: Infinity },
      );
  }

  let start = 0,
    frame = 0,
    previous = 0,
    playing = false,
    progress = 0,
    mapVisible = false;

  const steam = [...root.querySelectorAll(".form")[2].querySelectorAll("path")];
  const titles = [...root.querySelectorAll(".chapter")];
  const artwork = [...root.querySelectorAll(".form")];
  const filament = find("#tail");
  let goal = 0,
    pace = 0;
  function locate() {
    const box = find(".atlas").getBoundingClientRect();
    goal = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    mapVisible = box.top + box.height * 0.04 < innerHeight;
    find("#end").style.opacity = motion.matches ? 1 : 0;
    if (motion.matches) return;
    find("#tides").setAttribute("transform", "translate(0 " + 24 * (1 - goal) + ")");
  }
  function track() {
    const rate =
      0.19 -
      0.078 *
        Math.max(
          ...[0.29, 0.53, 0.72].map((stop) => Math.exp(-(((progress - stop) / 0.047) ** 2))),
        );
    const delta = goal - progress;
    progress = Math.abs(delta) < 0.0001 ? goal : progress + delta * rate;
    pace = pace * 0.7 + 0.3 * Math.min(1, Math.abs(delta) * 12);
    const position = progress * distance;
    const point = carrier.getPointAtLength(position);
    const ahead = carrier.getPointAtLength(Math.min(distance, position + 3));
    const angle = (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;
    const color = point.y > 2360 ? "white" : "#213dec";
    const star = find("#traveler");
    star.setAttribute(
      "transform",
      "translate(" +
        point.x +
        " " +
        point.y +
        ") rotate(" +
        angle +
        ") scale(" +
        (1 + pace * 0.86) +
        " " +
        (1 - pace * 0.28) +
        ")",
    );
    star.firstElementChild.setAttribute("fill", color);
    if (pace > 0.01) {
      const trail = Array.from({ length: 11 }, (_, index) =>
        carrier.getPointAtLength(position - Math.sign(delta) * index * pace * 12),
      );
      filament.setAttribute("d", "M" + trail.map((dot) => dot.x + " " + dot.y).join("L"));
      filament.setAttribute("stroke", color);
    }
    filament.style.opacity = pace * 0.82;
  }
  function intro(time) {
    const amount = clamp((time - 430) / 1190);
    eye.style.opacity = clamp(time / 150);
    dust.style.opacity = clamp((time - 1050) / 540);
    find("#dream").style.opacity = clamp((time - 300) / 760);
    find("#backdrop").style.opacity = 0.46 * amount;
    find("#outline").style.opacity = clamp((time - 980) / 550);
    const line = find("#rootline");
    line.style.strokeDasharray = "1400";
    line.style.strokeDashoffset = 1400 * (1 - clamp((time - 140) / 1280));
    line.style.opacity = clamp(time / 210) * (1 - amount);
    find("#traveler").style.opacity = motion.matches ? 0 : clamp((time - 1250) / 280);
    arrival.style.opacity = clamp(amount * 3);
    if (time > 520 && time < 1580 && !motion.matches && !find("#blocks").dataset.started) {
      find("#blocks").dataset.started = "true";
      flash();
    }
  }
  const levels = [0, 0, 0, 0, 0];
  const concepts = [
    ["language", 221, 916, [0], "verse"],
    ["poetry", 402, 978, [0], "rhythm"],
    ["patterns", 736, 1074, [0, 1], "structure"],
    ["meaning", 682, 962, [0, 1], "interpretation"],
    ["context", 954, 994, [1, 4], "setting"],
    ["human", 1154, 920, [1], "perspective"],
    ["preference", 790, 1240, [1, 2], "taste"],
    ["food", 924, 1355, [2], "flavor"],
    ["discovery", 646, 1415, [2, 3], "exploration"],
    ["habit", 337, 1515, [3], "practice"],
    ["care", 166, 1455, [3], "rest"],
    ["feedback", 713, 1741, [3, 4], "reflection"],
    ["choice", 1098, 1690, [2, 4], "tradeoff"],
    ["risk", 1299, 1836, [4], "impact"],
    ["bias", 1330, 1519, [1, 4], "assumption"],
  ];
  const terms = [...root.querySelectorAll(".term")];
  terms.forEach((term, index) => {
    const label = document.createElementNS(svg.namespaceURI, "g");
    label.id = "atlas-label-" + index;
    label.append(...term.children);
    label.querySelector("rect").setAttribute("fill", "#213dec");
    label.querySelector("text").setAttribute("fill", "white");
    term.append(label);
    term.insertAdjacentHTML(
      "beforeend",
      `
      <clipPath id="slice-${index}"><rect x="-115" y="-8" width="230" height="9"/></clipPath>
      <g class="splice" aria-hidden="true" clip-path="url(#slice-${index})">
        <use href="#${label.id}"/>
      </g>`,
    );
  });
  const roads = [...root.querySelectorAll(".road")];
  const lands = [...root.querySelectorAll(".land")];
  const targets = [...root.querySelectorAll(".atlas .target")];
  const markers = [...root.querySelectorAll('.atlas circle[r="16"]')];
  let activeProject = -1,
    activated = 0,
    hover = -1,
    prior = 0,
    release,
    linked = [],
    pinned = -1;
  function signal(index) {
    if (motion.matches) return;
    const term = terms[index];
    term.classList.remove("signal");
    void term.getBoundingClientRect();
    term.classList.add("signal");
  }
  function select(ids = []) {
    linked = ids;
    activeProject = ids[0] ?? -1;
    activated = performance.now();
    const visible = concepts.map((item) => item[3].some((id) => ids.includes(id)));
    terms.forEach((term, index) => {
      term.classList.toggle("lit", visible[index]);
      term.style.opacity = !ids.length || visible[index] ? 1 : 0.32;
      term.setAttribute("aria-pressed", String(index === pinned));
      if (visible[index] && (hover === index + 10 || term.classList.contains("anchor")))
        signal(index);
    });
    roads.forEach((road) => {
      const pair = road.dataset.pair.split(",").map(Number);
      const lit =
        pair.every((index) => visible[index]) &&
        pair.some((id) =>
          concepts[id][3].some(
            (project) =>
              ids.includes(project) &&
              concepts[pair.find((other) => other !== id)][3].includes(project),
          ),
        );
      road.classList.toggle("lit", lit);
      road.style.opacity = !ids.length ? "" : lit ? 1 : 0.32;
    });
    artwork.forEach((art, index) => {
      const live = ids.includes(index);
      art.style.opacity = !ids.length || live ? 1 : 0.34;
      titles[index].style.opacity = !ids.length || live ? 1 : 0.55;
      guides[index].style.fill = live ? "#213dec" : "";
      markers[index].style.fill = !ids.length || live ? "#213dec" : "#a4aec4";
    });
    lands.forEach(
      (land, index) =>
        (land.style.opacity = !ids.length
          ? 0.92
          : ids.some((id) => Math.floor(id / 2) === index)
            ? 1
            : 0.4),
    );
    update();
  }
  function reset() {
    hover = -1;
    select(pinned < 0 ? [] : concepts[pinned][3]);
  }
  function stamp(index) {
    const marker = markers[index];
    if (marker.parentNode.querySelector(".stamp")) return;
    marker.insertAdjacentHTML("beforebegin", '<circle class="stamp" r="23"/>');
    try {
      sessionStorage.setItem("atlas-seen-" + index, "1");
    } catch {}
  }
  function wire(area, enter, click) {
    area.onpointerenter = (event) => {
      if (event.pointerType !== "touch") enter();
    };
    area.onpointerleave = () => {
      reset();
    };
    area.onfocus = enter;
    area.onblur = () => {
      reset();
    };
    area.onclick = click;
    area.onkeydown = (event) => {
      if (area.matches(".term") && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        click();
      }
    };
  }
  targets.forEach((area, index) => {
    try {
      if (sessionStorage.getItem("atlas-seen-" + index)) stamp(index);
    } catch {}
    wire(
      area,
      () => {
        clearTimeout(release);
        hover = index;
        select([index]);
      },
      () => stamp(index),
    );
  });
  terms.forEach((term, index) => {
    const enter = () => {
      clearTimeout(release);
      hover = 10 + index;
      select(concepts[index][3]);
    };
    wire(term, enter, () => {
      pinned = pinned === index ? -1 : index;
      reset();
    });
  });
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        pinned = -1;
        reset();
      }
    },
    { signal: listeners.signal },
  );
  wire(
    find(".target"),
    () => {
      if (playing && !motion.matches) flash();
    },
    flash,
  );
  function measureStops() {
    distance = carrier.getTotalLength();
    return ["325 921", "1090 908", "819 1305", "305 1500", "970 1710"].map((coord) => {
      const measure = carrier.cloneNode();
      const route = carrier.getAttribute("d");
      measure.setAttribute("d", route.slice(0, route.indexOf(coord) + coord.length));
      return measure.getTotalLength() / distance;
    });
  }
  let stops = measureStops();
  window.addEventListener(
    "resize",
    () => {
      stops = measureStops();
    },
    { signal: listeners.signal },
  );
  function activateStop() {
    const crossing = stops.findIndex(
      (value) => (prior < value && progress >= value) || (prior > value && progress <= value),
    );
    prior = progress;
    if (pinned >= 0 || hover !== -1 || crossing === -1 || motion.matches) return;
    clearTimeout(release);
    select([crossing]);
    release = setTimeout(() => {
      if (hover === -1) reset();
    }, 1350);
  }
  function current(time) {
    const elapsed = performance.now() - activated;

    carrier.style.opacity = 0;
    forms.forEach((shape, index) => {
      const hovered = linked.includes(index) && !motion.matches;
      if (!hovered && !levels[index]) return;
      levels[index] = hovered
        ? Math.min(1, levels[index] + 0.16)
        : Math.max(0, levels[index] - 0.095);
      const energy = levels[index];
      const cycle = ((performance.now() - activated) / 2200) * tau;
      guides[index].setAttribute(
        "startOffset",
        String(
          [54, 0, 0, 24, 80][index] +
            energy * (0.6 + 0.4 * Math.sin(cycle)) * [18, 19, 10, 18, 22][index],
        ),
      );
      shape.forEach((ring, order) => {
        const depth = order / Math.max(1, shape.length - 1);
        const phase = cycle - depth * 6.1;
        const amplitude = energy * (0.8 + 0.2 * Math.cos(phase));
        const wave = Math.sin(phase) * amplitude;
        const lift = Math.cos(phase) * amplitude;
        let pose;
        if (index === 0) {
          const crest = energy * Math.sin(cycle - depth * 0.9);
          ring.setAttribute(
            "d",
            "M135 " +
              (1231 + order * 4) +
              " C226 " +
              (1222 + order * 4 + crest * 32) +
              " " +
              (213 + crest * 44) +
              " " +
              (1031 + order * 13) +
              " " +
              (311 + crest * 44) +
              " " +
              (1031 + order * 13) +
              " S424 " +
              (1211 + order * 5 - crest * 48) +
              " 557 " +
              (1121 + order * 5),
          );
          pose = "translate(0 0)";
        } else if (index === 3) {
          if (order === 0)
            find("#eyes").style.transform =
              "scaleY(" + (1 - 0.93 * energy * Math.pow(Math.max(0, Math.sin(cycle)), 36)) + ")";
          pose =
            "rotate(" +
            energy * 12 * Math.sin(cycle) +
            ") scale(" +
            (1 + 0.15 * energy * Math.sin(cycle + depth * 6.28)) +
            ")";
        } else if (index === 4) {
          const fraction = (elapsed % 3000) / 3000;
          const pathLength = ring.getTotalLength();
          const step = energy > 0 && hovered ? Math.min(1, fraction * 1.5) : 1;
          ring.style.strokeDasharray = pathLength + " " + pathLength;
          ring.style.strokeDashoffset = String(pathLength * (1 - step));
          const cursor = ring.getPointAtLength(step * pathLength);
          find("#chosen").setAttribute("cx", cursor.x);
          find("#chosen").setAttribute("cy", cursor.y);
          return;
        } else if (index === 1) {
          const split = Math.tanh((depth - 0.5) * 8) * energy * (1 - Math.cos(cycle)) * 0.5;
          pose = "translate(" + split * 34 + " " + -split * 29 + ") rotate(" + split * 9 + ")";
        } else {
          pose =
            "translate(0 " +
            wave * 8 +
            ") scale(" +
            (1 + lift * 0.09) +
            " " +
            (1 + wave * 0.14) +
            ")";
          if (order === 0)
            steam.forEach((line, slot) => {
              const rise = (cycle / tau + slot / 3) % 1;
              line.setAttribute(
                "transform",
                "translate(" +
                  energy * 7 * Math.sin(cycle + slot) +
                  " " +
                  -energy * rise * 42 +
                  ")",
              );
              line.style.opacity = 1 - energy + energy * Math.sin(Math.PI * rise);
            });
        }
        ring.setAttribute("transform", pose + " " + ring.dataset.rest);
        ring.style.strokeWidth = String([1.3, 1.3, 1.3, 1.25, 1.5][index] + 0.65 * amplitude);
      });
    });

    const moment = Math.max(0, Math.floor(time / 1250));
    if (moment !== current.last && mapVisible && !motion.matches) {
      current.last = moment;
      const candidates = terms.flatMap((term, index) => {
        const box = term.getBoundingClientRect();
        const related = !linked.length || term.classList.contains("lit");
        return related && box.bottom > 0 && box.top < innerHeight ? [index] : [];
      });
      if (!candidates.length) return;
      const index = candidates[moment % candidates.length];
      signal(index);
      const text = terms[index].querySelector("text");
      const tile = terms[index].querySelector("rect");
      const swap = (value) => {
        text.textContent = value;
        tile.setAttribute("width", 14 + 12 * value.length);
        tile.setAttribute("x", -7 - 6 * value.length);
      };
      swap(concepts[index][4]);
      restore = setTimeout(() => {
        signal(index);
        swap(concepts[index][0]);
      }, 690);
    }
  }
  function loop(now) {
    if (now - previous > 32) {
      track();
      activateStop();
      const elapsed = now - start;
      if (!playing) {
        intro(elapsed);
        playing = elapsed >= 1620;
      }
      if ((mapVisible || levels.some(Boolean) || activeProject >= 0) && playing)
        current(elapsed - 1530);
      previous = now;
    }
    if (
      progress !== goal ||
      pace > 0.01 ||
      !playing ||
      mapVisible ||
      levels.some(Boolean) ||
      activeProject >= 0
    )
      frame = requestAnimationFrame(loop);
    else frame = 0;
  }
  function update() {
    locate();
    if (!motion.matches && !frame) frame = requestAnimationFrame(loop);
  }
  function begin() {
    cancelAnimationFrame(frame);
    frame = 0;
    activeProject = -1;
    levels.fill(0.05);
    start = performance.now();
    playing = motion.matches;
    intro(playing ? 1800 : 0);
    current(0);
    update();
  }
  find("#return").onclick = (event) => {
    event.preventDefault();
    scrollTo({ top: 0, behavior: motion.matches ? "instant" : "smooth" });
  };
  window.addEventListener("scroll", update, { passive: true, signal: listeners.signal });
  window.addEventListener("resize", update, { signal: listeners.signal });
  motion.addEventListener("change", begin);
  begin();
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(release);
    clearTimeout(restore);
    listeners.abort();
    motion.removeEventListener("change", begin);
  };
}
