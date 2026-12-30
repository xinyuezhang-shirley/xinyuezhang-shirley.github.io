import { approach, clamp, createStage, ease, mix, run, smooth } from "@/work/depth/stage";

/*
 * The walk. Units: your eye is at y = 0 and you walk towards -z. The pieces stand in groups by
 * feeling (moods in works.ts); each group has its own air, and the colors change into the next
 * as you walk. A piece hangs on wires from above, stands on the ground, or stands in glass.
 * Everything faces you straight: nothing is tilted or turned.
 */
const FLOOR = -1.3;
const EDGE = 0.05; // the thickness of a canvas
const MARGIN = 0.11; // of glass around a picture
const FOOT = 0.06; // the plinth under a standing picture
const LABEL = 1.3; // the width of a label's texture, four times its height
const SEEN = [8, 11.5]; // pieces come out of the haze between these distances
const GAP = 4.4; // of empty ground between two moods
const PER_UNIT = 260; // px of scrolling for one unit of walking
const WALK_IN = 1.2;

const FRAGMENT = `
in vec2 at;
in vec3 place;
uniform sampler2D uPicture;
uniform int uKind;
uniform float uAlpha, uVeil, uHover;
uniform vec2 uSize;
uniform vec3 uColor, uEye, uHaze, uSky, uGround;
out vec4 color;
void main() {
  float away = uEye.z - place.z;
  float air = max(.8 * smoothstep(3.6, 11.5, away), uVeil);
  vec4 c;
  if (uKind == 0) {
    c = texture(uPicture, at);
    c.rgb = mix(c.rgb, uHaze * c.a, air);
  } else if (uKind == 1) {
    // Its reflection in the floor
    c = texture(uPicture, at) * .3 * (1. - smoothstep(0., 1.2, ${FLOOR} - place.y)) * (1. - air);
  } else if (uKind == 2) {
    vec2 q = min(at, 1. - at) * uSize;
    float d = min(q.x, q.y);
    float rim = 1. - smoothstep(.004, .004 + fwidth(d) * 1.2, d);
    float sheen = smoothstep(.3, .9, at.x * .6 + at.y * .5) * .05;
    c = mix(vec4(1.) * (.03 + sheen), vec4(uColor, 1.) * (.45 + .4 * uHover), rim) * (1. - air * .8);
  } else if (uKind == 3) c = vec4(mix(uColor, uHaze, air), 1.);
  else if (uKind == 4) c = vec4(mix(uGround, uHaze, smoothstep(1.5, 14., length(place.xz - uEye.xz))), 1.);
  else if (uKind == 5) c = vec4(mix(uHaze, uSky, pow(smoothstep(0., 1., at.y), .7)), 1.);
  else if (uKind == 6) {
    // A soft round shadow, or with uHover a pool of light
    vec2 q = (at - .5) * 2.;
    c = vec4(uColor, 1. - uHover) * pow(max(0., 1. - dot(q, q)), 2.) * (1. - air);
  } else if (uKind == 7) c = vec4(uColor, 1.) * texture(uPicture, at).a * (1. - air);
  else {
    // A beam of light from above
    float down = 1. - at.y;
    float x = abs(at.x - .5) * 2. / mix(.16, 1., down);
    c = vec4(uColor, 0.) * pow(max(0., 1. - x * x), 1.6) * (1. - smoothstep(.55, 1., down)) * mix(1., .35, down) * (1. - uVeil);
  }
  // Enough noise to keep the air from banding
  c.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 130. * c.a;
  color = c * uAlpha;
}`;
const PICTURE = 0;
const MIRROR = 1;
const GLASS = 2;
const PLAIN = 3;
const FLAT = 4;
const SKY = 5;
const POOL = 6;
const WORDS = 7;
const BEAM = 8;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const TONES = ["haze", "sky", "ground", "ink", "beam"];

export function animateHall(root, { works, finale, moods, onOpen, onClose }) {
  const canvas = root.querySelector("canvas");
  const view = canvas.parentElement;
  const label = root.querySelector("[data-label]");
  const stage = createStage(canvas, FRAGMENT);
  if (!stage) return null;
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Where everything stands
  let narrow = false; // a tall screen: one picture at a time, left and right
  let lens = 1; // half the height of the view, one unit away
  let end = 0;
  let start = 2.5; // how far from the first pictures you begin, and stop at each one
  const pieces = [...works, finale].map((work, index) => ({
    work,
    index,
    last: work === finale,
    shown: 1,
    hover: 0,
    picture: null,
    large: null,
    words: null,
  }));
  const sign = { words: null, x: 0, y: 0, z: 0, w: 1.1, h: 0.55 };
  // Where each mood begins and ends along the walk, and its colors
  const airs = moods.map((mood) => ({
    from: 0,
    to: 0,
    beams: mood.beams,
    tones: Object.fromEntries(TONES.map((tone) => [tone, rgb(mood.air[tone])])),
  }));

  const arrange = () => {
    stage.resize();
    const aspect = stage.width / stage.height;
    narrow = aspect < 0.9;
    start = narrow ? 3.5 : 2.8;
    lens = narrow ? 0.62 : 0.5;
    let z = 0;
    moods.forEach((mood, m) => {
      airs[m].from = z;
      let deep = 0;
      for (const piece of pieces) {
        if (piece.work.mood !== m) continue;
        const { ratio, tall, x, y, back, how } = piece.work;
        // On a phone everything moves in towards the middle, one behind the other
        piece.h = narrow ? Math.min(tall * 0.78, (piece.last ? 1.55 : 0.98) / ratio) : tall;
        piece.w = piece.h * ratio;
        piece.how = how;
        const inner = Math.max(0, Math.abs(x) - (tall * ratio) / 2);
        piece.x = narrow ? Math.sign(x) * Math.min(inner * 0.3 + piece.w / 2, 0.52) : x;
        const depth = back * (narrow ? 1.45 : 1);
        piece.z = z - depth;
        piece.y =
          how === "hang"
            ? narrow ? y * 0.9 + 0.08 : y
            : FLOOR + piece.h / 2 + (how === "glass" ? 0.2 + MARGIN + (narrow ? 0.3 : 0.12) : FOOT);
        deep = Math.max(deep, depth);
      }
      airs[m].to = z - deep;
      z -= deep + GAP;
    });
    end = pieces[pieces.length - 1].z;
    Object.assign(sign, narrow ? { x: 0.3, y: -0.72, w: 0.8, h: 0.4 } : { x: 0.62, y: -0.8, w: 1.1, h: 0.55 });
    root.style.height = `${walkLength() * PER_UNIT + stage.height}px`;
    placeLabel();
  };
  // Where the walk ends: far enough from the last picture to see it whole, with its title
  const leave = () => clamp((pieces[pieces.length - 1].w * 1.14 * stage.height) / (2 * lens * stage.width), 4.2, 6);
  const walkLength = () => -end - leave() + start;
  const scrollTop = () => root.getBoundingClientRect().top + scrollY;
  const scrollFor = (piece) =>
    scrollTop() + clamp(-piece.z, 0, walkLength()) * PER_UNIT;

  // ---- Standing in front of a piece: it fills most of the view, with its label underneath
  const raise = () => (narrow ? 0.09 : 0.045); // how far above the middle of the view it hangs, for the label's sake
  const poseAt = (piece, close) => {
    const aspect = stage.width / stage.height;
    const away =
      Math.max(piece.h / (narrow ? 0.54 : 0.66), piece.w / ((narrow ? 0.88 : 0.8) * aspect)) /
      (2 * lens);
    if (close)
      return {
        x: piece.x + pointer.x * piece.w * 0.3,
        y: piece.y - pointer.y * piece.h * 0.32,
        z: piece.z + away * 0.42,
        turn: 0,
      };
    return { x: piece.x, y: piece.y - raise() * 2 * lens * away, z: piece.z + away, turn: 0 };
  };
  const placeLabel = () => {
    const piece = pieces[opened];
    if (!piece) return;
    const pose = poseAt(piece);
    const unit = stage.height / (2 * lens * (pose.z - piece.z));
    const width = Math.max(piece.w * unit, Math.min(300, stage.width * 0.88));
    label.style.left = `${(stage.width - width) / 2}px`;
    label.style.top = `${stage.height / 2 + (pose.y - piece.y + piece.h / 2) * unit + 16}px`;
    label.style.width = `${width}px`;
  };

  // ---- State
  let opened = -1;
  let close = false;
  let expected = 0; // where the page was scrolled to when a piece opened
  let walked = reduced ? 0 : -WALK_IN;
  let from = null;
  let going = 1; // 0…1, from one pose to the next
  let length = 1;
  let hovered = -1;
  let veil = 0; // while one is open, the rest of the hall steps back into the haze
  let last = "";
  const look = { x: 0, y: 0 };
  const eye = { x: 0, y: 0, z: start - walked, turn: 0 };
  const move = (seconds) => {
    from = { ...eye };
    going = reduced ? 1 : 0;
    length = seconds;
  };

  const open = (index) => {
    if (index === opened) return;
    const piece = pieces[index];
    const first = opened < 0;
    opened = index;
    close = false;
    delete root.dataset.close;
    // Stand here when it closes
    expected = Math.round(scrollFor(piece));
    scrollTo({ top: expected, behavior: "instant" });
    move(first ? 1.25 : 1.5);
    placeLabel();
    if (!piece.large) stage.load(piece.work.large).then((large) => (piece.large = large));
    onOpen(index);
  };
  const shut = () => {
    if (opened < 0) return;
    opened = -1;
    close = false;
    delete root.dataset.close;
    const target = clamp((scrollY - scrollTop()) / PER_UNIT, 0, walkLength());
    walked = target;
    move(1.1);
    onClose();
  };

  const pointer = run(view, { signal, frame, resize: arrange });

  // The piece under a point of the canvas: follow the line of sight to each glass
  const under = (px, py) => {
    const sx = ((px / stage.width) * 2 - 1) * lens * (stage.width / stage.height);
    const sy = (1 - (py / stage.height) * 2) * lens;
    const cos = Math.cos(eye.turn);
    const sin = Math.sin(eye.turn);
    const dx = cos * sx + sin;
    const dz = sin * sx - cos;
    for (const piece of pieces) {
      const reach = (piece.z - eye.z) / dz;
      if (reach < 0.4 || piece.shown < 0.5 || (reach > SEEN[1] && !piece.last)) continue;
      const x = eye.x + dx * reach;
      const y = eye.y + sy * reach;
      const inside = Math.abs(x - piece.x) < piece.w / 2 && Math.abs(y - piece.y) < piece.h / 2;
      if (inside) return piece.index;
    }
    return -1;
  };
  view.addEventListener(
    "click",
    (event) => {
      if (event.target !== canvas) return;
      const box = canvas.getBoundingClientRect();
      const index = under(event.clientX - box.left, event.clientY - box.top);
      if (opened < 0) {
        if (index >= 0) open(index);
      } else if (index === opened) {
        close = !close;
        root.dataset.close = close ? "yes" : "";
        move(0.8);
      } else shut();
    },
    { signal },
  );
  addEventListener(
    "scroll",
    () => {
      if (opened >= 0 && Math.abs(scrollY - expected) > 24) shut();
    },
    { signal, passive: true },
  );

  // ---- Drawing
  function frame(dt) {
    const top = scrollTop();
    const goal = clamp((scrollY - top) / PER_UNIT, 0, walkLength());
    walked = reduced ? goal : approach(walked, goal, walked < -0.02 ? 1.6 : 5, dt);
    look.x = approach(look.x, pointer.inside && !reduced ? pointer.x : 0, 4, dt);
    look.y = approach(look.y, pointer.inside && !reduced ? pointer.y : 0, 4, dt);

    const target =
      opened >= 0
        ? poseAt(pieces[opened], close)
        : { x: 0, y: -look.y * 0.12, z: start - walked, turn: look.x * 0.2 };
    if (going < 1) {
      going = Math.min(1, going + dt / length);
      const t = ease(going);
      for (const key in target) eye[key] = mix(from[key], target[key], t);
    } else if (close) for (const key in target) eye[key] = approach(eye[key], target[key], 6, dt);
    else Object.assign(eye, target);
    label.classList.toggle("is-shown", opened >= 0 && !close && going > 0.72);

    hovered = pointer.inside && going === 1 ? under(pointer.px, pointer.py) : -1;
    canvas.style.cursor =
      opened >= 0 ? (hovered === opened ? (close ? "zoom-out" : "zoom-in") : "default") : hovered >= 0 ? "pointer" : "";

    for (const piece of pieces) {
      const inFront = opened >= 0 && piece.index !== opened && piece.z > pieces[opened].z - 0.3;
      piece.shown = reduced ? +!inFront : approach(piece.shown, inFront ? 0 : 1, 5, dt);
      const over = opened < 0 && (hovered === piece.index || focused === piece.index);
      piece.hover = approach(piece.hover, over ? 1 : 0, 9, dt);
    }
    veil = approach(veil, opened >= 0 ? 0.8 : 0, 4, dt);
    breathe(dt);

    const state = [...Object.values(eye), ...TONES.flatMap((tone) => air[tone]), veil, opened, loaded, stage.width, stage.height]
      .concat(pieces.map((piece) => piece.shown * 3 + piece.hover))
      .map((value) => value.toFixed(4))
      .join();
    if (state === last) return;
    last = state;
    render();
  }

  // The air of the mood you are in, on its way to the next
  const air = {};
  let settled = false;
  function breathe(dt) {
    const here = opened >= 0 ? pieces[opened].z : eye.z - start;
    let m = 0;
    while (m < airs.length - 1 && here < airs[m + 1].from) m++;
    const next = airs[m + 1];
    const t = next ? smooth(airs[m].to + 0.3, next.from + 0.5, here) : 0;
    for (const tone of TONES)
      air[tone] = airs[m].tones[tone].map((value, i) => {
        const goal = next ? mix(value, next.tones[tone][i], t) : value;
        return settled && !reduced ? approach(air[tone][i], goal, 5, dt) : goal;
      });
    settled = true;
    for (const tone of ["ink", "haze"])
      root.style.setProperty(`--${tone}`, `rgb(${air[tone].map((value) => Math.round(value * 255)).join(" ")})`);
  }

  let loaded = 0;
  let focused = -1;
  const X = (w) => [w, 0, 0];
  const Y = (h) => [0, h, 0];

  function render() {
    const aspect = stage.width / stage.height;
    stage.begin(air.haze, {
      uEye: [eye.x, eye.y, eye.z],
      uTurn: [Math.cos(eye.turn), Math.sin(eye.turn)],
      uLens: [1 / (lens * aspect), 1 / lens],
      uHaze: air.haze,
      uSky: air.sky,
      uGround: air.ground,
      uVeil: 0,
      uHover: 0,
      uAlpha: 1,
    });
    stage.draw([eye.x, 7.4, eye.z - 28], X(90), Y(narrow ? 24 : 16), { uKind: SKY });
    stage.draw([eye.x, FLOOR, eye.z - 15], X(90), [0, 0, -34], { uKind: FLAT });

    const seen = (piece) => {
      const away = eye.z - piece.z;
      if (opened === piece.index) return 1;
      return piece.shown * smooth(0.35, 1.1, away) * (1 - smooth(...SEEN, away));
    };
    const near = [...pieces].sort((a, b) => a.z - b.z).filter((piece) => seen(piece) > 0);
    for (const piece of near) {
      if (!piece.picture) continue;
      stage.set({ uVeil: opened === piece.index ? 0 : veil });
      stage.draw([piece.x, 2 * FLOOR - piece.y, piece.z], X(piece.w), Y(-piece.h), { uKind: MIRROR, uAlpha: seen(piece) }, piece.picture);
    }
    const beams = airs.flatMap(({ from, beams, tones }) =>
      beams.map(([x, back, w, strength]) => {
        const z = from - back * (narrow ? 1.45 : 1);
        const away = eye.z - z;
        const glow = strength * smooth(1.2, 3, away) * (1 - smooth(8, 12, away));
        return { x: narrow ? x * 0.5 : x, z, w, color: tones.beam.map((value) => value * glow), glow };
      }),
    ).filter(({ glow }) => glow > 0);
    stage.set({ uVeil: veil, uAlpha: 1 });
    for (const { x, z, w, color } of beams)
      stage.draw([x, FLOOR, z], X(w * 1.2), [0, 0, -w * 0.8], { uKind: POOL, uHover: 1, uColor: color.map((value) => value * 0.55) });
    stage.set({ uHover: 0 });

    for (const piece of near) {
      const alpha = seen(piece);
      stage.set({ uVeil: opened === piece.index ? 0 : veil });
      stand(piece, alpha);
      if (piece.words && opened !== piece.index) caption(piece, alpha);
    }
    const alpha = smooth(0.8, 1.6, eye.z - sign.z) * (1 - veil / 0.8);
    if (sign.words && alpha > 0) {
      const { x, y, z, w, h } = sign;
      stage.draw([x, y, z], X(w), Y(h), { uKind: WORDS, uColor: air.ink, uAlpha: alpha, uVeil: 0 }, sign.words);
    }
    stage.set({ uVeil: veil, uAlpha: 1 });
    for (const { x, z, w, color } of beams)
      stage.draw([x, 3.2, z], X(w * 1.15), Y(9.6), { uKind: BEAM, uColor: color.map((value) => value * 0.34) });
  }

  /** A piece and what holds it. */
  function stand({ how, x, y, z, w, h, hover, large, picture, work }, alpha) {
    const texture = large ?? picture;
    if (!texture) return;
    const dark = air.ground.map((value) => value * 0.62 + 0.04);
    const shadow = how === "hang" ? [1.5, 0.9, 0.22] : [1.3, 0.5, 0.6];
    stage.draw([x, FLOOR, z], X(w * shadow[0]), [0, 0, -shadow[1]], { uKind: POOL, uColor: [0, 0, 0], uAlpha: alpha * shadow[2] });
    const box = (cy, bw, bh, d, color) => {
      stage.set({ uKind: PLAIN, uAlpha: alpha });
      stage.draw([x, cy + bh / 2, z], X(bw), [0, 0, -d], { uColor: color.map((value) => value * 1.35) });
      const side = Math.sign(eye.x - x);
      if (Math.abs(eye.x - x) > bw / 2) stage.draw([x + (side * bw) / 2, cy, z], [0, 0, d], Y(bh), { uColor: color.map((value) => value * 0.7) });
      stage.draw([x, cy, z + d / 2], X(bw), Y(bh), { uColor: color });
    };
    const wire = air.ink.map((value, i) => mix(value, air.haze[i], 0.45));
    if (how === "hang")
      for (const at of work.cutout ? [0] : [-0.4, 0.4]) {
        const foot = work.cutout ? y + h * 0.42 : y + h / 2;
        stage.draw([x + at * w, foot + 4, z], X(0.005), Y(8), { uKind: PLAIN, uColor: wire, uAlpha: alpha * 0.7 });
      }
    if (how === "ground") box(FLOOR + FOOT / 2, w * 0.86, FOOT, 0.24, dark);
    if (how === "glass") {
      box(FLOOR + 0.1, 0.36, 0.2, 0.32, dark.map((value) => value * 1.25));
      const top = y + h / 2 + MARGIN;
      const low = FLOOR + 0.2;
      const size = [w + 2 * MARGIN, top - low];
      stage.draw([x, (top + low) / 2, z], X(size[0]), Y(size[1]), { uKind: GLASS, uColor: [0.92, 0.96, 0.95], uSize: size, uHover: hover, uAlpha: alpha });
      stage.set({ uHover: 0 });
    }
    if (!work.cutout) {
      const side = Math.sign(eye.x - x);
      if (Math.abs(eye.x - x) > w / 2)
        stage.draw([x + (side * w) / 2, y, z - EDGE / 2], [0, 0, EDGE], Y(h), { uKind: PLAIN, uColor: dark, uAlpha: alpha });
    }
    stage.draw([x, y, z], X(w), Y(h), { uKind: PICTURE, uAlpha: alpha }, texture);
  }

  /** Under a hanging piece; beside a standing one, on the side of the path. */
  function caption({ how, x, y, z, w, h, words, work }, alpha) {
    const { texture, width, height } = words;
    let left = x - w / 2;
    let high = y - (h / 2) * (work.cutout ? 0.86 : 1) - 0.05;
    if (work.cutout) left = x - width / 2;
    if (how === "ground") {
      left = x < 0 ? x + w / 2 + 0.07 : x - w / 2 - 0.07 - width;
      high = FLOOR + 0.06 + height;
      if (narrow) return; // no room beside it; its words come when it opens
    }
    stage.draw([left + LABEL / 2, high - LABEL / 8, z], X(LABEL), Y(LABEL / 4), { uKind: WORDS, uColor: air.ink, uAlpha: alpha }, texture);
  }

  // ---- Pictures arrive nearest first, the far wall right after the entrance
  const { signal: gone } = controller;
  (async () => {
    await Promise.all([document.fonts.load(TITLES), document.fonts.load(FACTS)]).catch(() => {});
    introduction(stage).then((words) => ((sign.words = words), loaded++));
    const queue = [...pieces.slice(0, 5), pieces[pieces.length - 1], ...pieces.slice(5, -1)];
    const next = async () => {
      const piece = queue.shift();
      if (!piece || gone.aborted) return;
      piece.picture = await stage.load(piece.work.small);
      if (gone.aborted) return;
      piece.words = await write(stage, piece);
      loaded++;
      return next();
    };
    await Promise.all([next(), next(), next(), next()]);
  })();

  canvas.addEventListener("webglcontextlost", () => !gone.aborted && onLost?.(), { signal });
  let onLost = null;

  return {
    open,
    close: shut,
    step: (by) => open((opened + by + pieces.length) % pieces.length),
    focus(index) {
      focused = index;
      if (index >= 0 && opened < 0) scrollTo({ top: scrollFor(pieces[index]), behavior: "instant" });
    },
    onLost: (then) => (onLost = then),
    destroy() {
      controller.abort();
      stage.destroy();
    },
  };
}

const TITLES = '58px "Italiana"';
const FACTS = '39px "Bellefair"';
const CJK = ', "Songti SC", "Noto Serif SC", serif';

/** A label: the title, broken to a width that fits its piece, and the facts. */
async function write(stage, { work, w }) {
  const px = 1024 / LABEL;
  const room = (work.how === "ground" ? 0.8 : Math.max(w, 0.7)) * px;
  const pen = document.createElement("canvas").getContext("2d");
  const lines = [];
  let widest = 0;
  for (const [text, font, size] of [
    [work.title, TITLES + CJK, 58],
    [work.facts, FACTS + CJK, 39],
  ]) {
    pen.font = font;
    let line = "";
    const end = () => {
      widest = Math.max(widest, pen.measureText(line).width);
      lines.push({ text: line, font, size });
    };
    for (const word of text.split(" ")) {
      const longer = `${line} ${word}`.trim();
      if (line && pen.measureText(longer).width > room) {
        end();
        line = word;
      } else line = longer;
    }
    end();
  }
  let y = 0;
  const set = lines.map(({ size, ...line }) => ({ ...line, y: (y += size * 1.12) - size * 0.2 }));
  return { texture: await stage.words(set, 1024, 256), width: widest / px, height: y / px };
}

/** The words at the entrance. */
const introduction = (stage) =>
  stage.words(
    [
      { text: "Art", font: '150px "Italiana"', y: 130 },
      { text: "Digital paintings, original characters", font: '50px "Bellefair"', y: 214 },
      { text: "and album designs", font: '50px "Bellefair"', y: 270 },
    ],
    1024,
    512,
  );
