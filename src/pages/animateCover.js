export function animateCover(root) {
  const find = (selector) => root.querySelector(selector);
  const svg = find("svg"),
    arrival = find("#arrival"),
    eye = find("#eye");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const carrier = find("#carrier"),
    distance = carrier.getTotalLength();
  const forms = [...root.querySelectorAll(".form")].map((form) => [
    ...form.querySelectorAll("ellipse"),
  ]);
  forms.flat().forEach((ring) => (ring.dataset.rest = ring.getAttribute("transform") || ""));
  const words = [...root.querySelectorAll(".word")].map((group) => {
    const text = group.querySelector("text");
    return { group, text, value: text.textContent, base: group.getAttribute("transform") };
  });
  const guides = [...root.querySelectorAll("textPath")].slice(-3);
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const tau = 2 * Math.PI;
  const bands = [
    [116, 80, 77],
    [199, 9, -56],
    [214, 67, -22],
    [288, 10, 79],
    [312, 56, -43],
    [387, 7, 65],
    [402, 83, 26],
    [501, 20, -83],
    [543, 16, 58],
    [562, 78, -31],
    [675, 15, 36],
  ];
  const strips = bands.map(([top, height, shift], index) => {
    const layer = document.createElementNS(svg.namespaceURI, "g");
    layer.innerHTML =
      '<clipPath id="band' +
      index +
      '"><rect y="' +
      top +
      '" width="1440" height="' +
      height +
      '"/></clipPath><g clip-path="url(#band' +
      index +
      ')"><rect width="1440" height="800" fill="#edf1fb"/><g><use href="#photo"/><use href="#lettering" style="mix-blend-mode:difference"/></g></g>';
    arrival.after(layer);
    layer.style.display = "none";
    return { layer, ink: layer.lastElementChild.lastElementChild, shift };
  });
  let start = 0,
    frame = 0,
    previous = 0,
    playing = false,
    progress = 0,
    mapVisible = false;

  const fields = [
    [0, 1, 2, 3, 4],
    [3, 4, 5, 6, 7, 8],
    [4, 8, 9, 10],
  ];
  const steam = [...root.querySelectorAll(".form path")];
  const phases = [...root.querySelectorAll(".branch")];
  const titles = [...root.querySelectorAll(".chapter")];
  const artwork = [...root.querySelectorAll(".form")];
  const filament = find("#tail");
  let goal = 0,
    pace = 0;
  function locate() {
    const box = svg.getBoundingClientRect();
    goal = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    mapVisible = box.top + box.height * 0.38 < innerHeight;
    find("#end").style.opacity = motion.matches ? 1 : 0;
    if (motion.matches) return;
    find("#transfer").setAttribute("transform", "translate(" + -20 * goal + " " + 32 * goal + ")");
    find("#tides").setAttribute("transform", "translate(0 " + 56 * (1 - goal) + ")");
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
    const color = point.y > 1800 ? "white" : "#213dec";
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
    find("#transfer").style.opacity = clamp((time - 1030) / 500);
    find("#dream").style.opacity = clamp((time - 300) / 760);
    find("#backdrop").style.opacity = 0.46 * amount;
    find("#outline").style.opacity = clamp((time - 980) / 550);
    const line = find("#rootline");
    line.style.strokeDasharray = "1400";
    line.style.strokeDashoffset = 1400 * (1 - clamp((time - 140) / 1280));
    line.style.opacity = clamp(time / 210) * (1 - amount);
    find("#traveler").style.opacity = motion.matches ? 0 : clamp((time - 1250) / 280);
    arrival.style.opacity = clamp(amount * 3);
    const phase = Math.floor(time / 67);
    strips.forEach(({ layer, ink, shift }, index) => {
      const strength = amount < 0.42 ? 1 : amount < 0.68 ? 0.37 : amount < 0.81 ? 0.56 : 0.14;
      const live =
        amount > 0 &&
        amount < 1 &&
        (amount < 0.3 || (index + phase) % 3 === 0 || (index % 2 && amount < 0.83));
      layer.style.display = live ? "" : "none";
      if (live)
        ink.setAttribute(
          "transform",
          "translate(" + Math.round(shift * strength * Math.cos(phase * 1.9 + index)) + ",0)",
        );
    });
  }
  const levels = [0, 0, 0];
  let activeProject = -1,
    activated = 0,
    tapTimer;
  function selectProject(index) {
    phases.forEach((branch, slot) => {
      branch.style.opacity = slot === index ? 0.94 : 0;
      artwork[slot].style.opacity = index < 0 || slot === index ? 1 : 0.34;
      titles[slot].style.opacity = index < 0 || slot === index ? 1 : 0.63;
    });
    find("#web").style.opacity = index < 0 ? 0.47 : 0.16;
    words.forEach(({ group, text }, slot) => {
      const chosen = index >= 0 && fields[index].includes(slot);
      group.style.opacity = index < 0 || chosen ? 1 : 0.18;
      const rect = group.querySelector("rect");
      rect.style.fill = chosen ? "#213dec" : "";
      text.style.fill = chosen ? "white" : "";
    });
    if (motion.matches) {
      activeProject = index;
      return;
    }
    clearTimeout(tapTimer);
    if (index !== activeProject) activated = performance.now();
    activeProject = index;
    update();
  }
  function nameGlitch() {
    if (!playing || motion.matches) return;
    root.querySelectorAll(".echoSlice").forEach((slice, index) => {
      const jump = [-26, 14, 34, -19, 23, -32][index];
      slice.getAnimations().forEach((animation) => animation.cancel());
      slice.animate(
        [0, 1, -0.5, 0.2, 0, -0.38, 0.12, 0].map((amount) => ({
          transform: "translateX(" + jump * amount + "px)",
          opacity: amount ? 1 : 0,
        })),
        { duration: 480, delay: index * 9, easing: "steps(10,end)" },
      );
    });
  }
  root.querySelectorAll(".target").forEach((area, position) => {
    const index = position - 1;
    const enter = () => (index < 0 ? nameGlitch() : selectProject(index));
    const leave = () => {
      if (index >= 0 && activeProject === index) selectProject(-1);
    };
    area.onpointerenter = (event) => {
      if (event.pointerType !== "touch") enter();
    };
    area.onpointerleave = (event) => {
      if (event.pointerType !== "touch") leave();
    };
    area.onfocus = enter;
    area.onblur = leave;
    area.onpointerdown = (event) => {
      if (event.pointerType !== "touch") return;
      enter();
      if (index >= 0) tapTimer = setTimeout(leave, 1700);
    };
    area.onkeydown = (event) => {
      if (index < 0 && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        enter();
      }
    };
  });
  function current(time) {
    const beat = (time / 10900) % 1;
    const pulse = beat * 1.12 - 0.06;
    carrier.style.opacity = clamp(Math.min(pulse, 1 - pulse) * 12) * 0.8;
    carrier.style.strokeDasharray = "102 " + (distance + 130);
    carrier.style.strokeDashoffset = -(pulse * distance - 51);
    const swell = (where, width) => Math.exp(-(((pulse - where) / width) ** 2));
    forms.forEach((shape, index) => {
      const hovered = index === activeProject && !motion.matches;
      if (!hovered && !levels[index]) return;
      levels[index] = hovered
        ? Math.min(1, levels[index] + 0.16)
        : Math.max(0, levels[index] - 0.095);
      const energy = levels[index];
      const cycle = ((performance.now() - activated) / 2200) * tau;
      guides[index].setAttribute(
        "startOffset",
        String(energy * (0.6 + 0.4 * Math.sin(cycle)) * [31, 19, 13][index]),
      );
      shape.forEach((ring, order) => {
        const depth = order / (shape.length - 1);
        const phase = cycle - depth * 6.1;
        const amplitude = energy * (0.8 + 0.2 * Math.cos(phase));
        const wave = Math.sin(phase) * amplitude;
        const lift = Math.cos(phase) * amplitude;
        let pose;
        if (index === 0) {
          const radius = 1 + 0.145 * wave;
          pose = "scale(" + radius + ") rotate(" + lift * 14 + ")";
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
        ring.style.strokeWidth = String([0.58, 1, 1][index] + 0.65 * amplitude);
      });
    });
    const cues = [0.082, 0.123, 0.173, 0.365, 0.431, 0.522, 0.487, 0.609, 0.705, 0.753, 0.798];
    const tick = Math.floor(time / 78);
    words.forEach(({ group, text, value, base }, index) => {
      const power =
        activeProject < 0
          ? swell(cues[index], 0.019)
          : fields[activeProject].includes(index)
            ? Math.max(0, Math.sin(time / 201 + index * 2.7)) ** 14
            : 0;
      const active = !motion.matches && power > 0.16;
      if (!active && !group.dataset.active) return;
      group.dataset.active = active ? "yes" : "";
      const cut = (tick + index) % value.length;
      text.textContent = active
        ? value.slice(0, cut) + "▰_+/01×"[tick % 7] + value.slice(cut + 1)
        : value;
      group.setAttribute(
        "transform",
        base +
          " translate(" +
          Math.round(11 * power * Math.sin(tick * 2)) +
          ",0) scale(" +
          (1 + 0.18 * power) +
          ")",
      );
    });
  }
  function loop(now) {
    if (now - previous > 32) {
      track();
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
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  motion.addEventListener("change", begin);
  begin();
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(tapTimer);
    removeEventListener("scroll", update);
    removeEventListener("resize", update);
    motion.removeEventListener("change", begin);
  };
}
