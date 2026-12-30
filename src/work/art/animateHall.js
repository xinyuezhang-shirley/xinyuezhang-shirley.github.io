import { approach, clamp, createStage, ease, mix, run, smooth } from "@/work/depth/stage";

/*
 * The hall, a daylit museum room. Units: a unit is about 1.2 m, your eye is at y = 0, and
 * you walk towards -z. Every easel is a sheet of glass in a concrete block, with a framed
 * picture in the middle of it and a small label underneath. All pictures hang on one center
 * line at eye level, whatever their size, in pairs on both sides of the aisle.
 */
const FLOOR = -1.3;
const HALF = 4.4; // from the middle to a wall
const ROW = 1.8; // between one pair and the next
const DEPTH = 0.05; // of a frame
const MARGIN = 0.13; // of glass around a frame
const LABEL = 1.1; // the width of a label's texture, four times its height
const SEEN = [7.5, 11.5]; // pieces come out of the haze between these distances
const PER_UNIT = 300; // px of scrolling for one unit of walking
const WALK_IN = 1.5;

const HAZE = [0.915, 0.91, 0.9];
const WALL = [0.945, 0.94, 0.93];
const CEILING = [0.86, 0.857, 0.85];
const GROUND = [0.74, 0.732, 0.72];
const CONCRETE = [0.66, 0.655, 0.645];

const FRAGMENT = `
in vec2 at;
in vec3 place;
uniform sampler2D uPicture;
uniform int uKind;
uniform float uAlpha, uVeil, uClear, uFrame, uCeiling, uEnd, uHover;
uniform vec2 uSize;
uniform vec3 uColor, uEye;
out vec4 color;
const vec3 haze = vec3(${HAZE});
float edge(float d) { return exp(-max(d, 0.) * 2.6); }
void main() {
  float away = uEye.z - place.z;
  float air = max(.62 * smoothstep(3., 14., away) * (1. - uClear), uVeil);
  vec4 c;
  if (uKind <= 1) {
    // The print in its frame
    vec2 q = min(at, 1. - at) * uSize;
    float in_ = min(q.x, q.y) - uFrame;
    vec2 uv = (at * uSize - uFrame) / (uSize - 2. * uFrame);
    vec4 print = texture(uPicture, clamp(uv, 0., 1.));
    vec3 paper = print.rgb + (1. - print.a) * .97;
    paper *= .86 + .14 * smoothstep(0., .02, in_);
    float inside = smoothstep(-fwidth(in_) * .5, fwidth(in_) * .5, in_);
    c = vec4(mix(vec3(.12, .115, .11), paper, inside), 1.);
    if (uKind == 1) c *= .3 * (1. - smoothstep(0., 1.5, ${FLOOR} - place.y));
  } else if (uKind == 2) {
    // Glass: almost nothing, with a green edge
    vec2 q = min(at, 1. - at) * uSize;
    float d = min(q.x, q.y);
    float rim = 1. - smoothstep(.005, .005 + fwidth(d) * 1.2, d);
    float sheen = smoothstep(.0, .5, at.x * .6 + at.y * .5 - .35) * .1;
    c = vec4(1.) * (.05 + sheen);
    c = mix(c, vec4(.42, .53, .5, 1.) * (.26 + .5 * uHover), rim);
  } else if (uKind == 3) c = vec4(uColor, 1.);
  else if (uKind == 4) {
    // The room, darker where its planes meet
    float d = 1. - .13 * edge(abs(place.x) > ${HALF} - .001 ? 9. : ${HALF} - abs(place.x));
    d *= 1. - .13 * edge(place.y > uCeiling - .001 ? 9. : uCeiling - place.y);
    d *= 1. - .16 * edge(place.y < ${FLOOR} + .001 ? 9. : place.y - ${FLOOR});
    d *= 1. - .1 * edge(place.z < uEnd + .001 ? 9. : place.z - uEnd);
    c = vec4(uColor * d, 1.);
  } else if (uKind == 5) c = vec4(uColor, 1.) * texture(uPicture, at).a;
  else {
    // A soft shadow
    vec2 q = (at - .5) * 2.;
    c = vec4(.1, .095, .09, 1.) * pow(max(0., 1. - dot(q, q)), 2.);
  }
  c.rgb = mix(c.rgb, haze * c.a, air);
  // Enough noise to keep the walls from banding
  c.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200. * c.a;
  color = c * uAlpha;
}`;
const PICTURE = 0;
const MIRROR = 1;
const GLASS = 2;
const PLAIN = 3;
const ROOM = 4;
const WORDS = 5;
const SHADOW = 6;

export function animateHall(root, { works, finale, onOpen, onClose }) {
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
  let ceiling = 2.1;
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
  const sign = { words: null, w: 0.62, h: 0.47, frame: 0 };

  const arrange = () => {
    stage.resize();
    const aspect = stage.width / stage.height;
    narrow = aspect < 0.9;
    start = narrow ? 3.4 : 2.5;
    lens = narrow ? 0.62 : 0.5;
    ceiling = narrow ? 2.7 : 2.1;
    // The first place is the introduction's; the pair behind stands wider, clear of it
    const hang = (piece, place) => {
      const row = narrow ? place : Math.floor(place / 2);
      const outer = !narrow && row % 2 === 1;
      piece.side = place % 2 ? 1 : -1;
      piece.panel = piece.w + 2 * (piece.frame + MARGIN);
      piece.x = piece.side * ((narrow ? 0.02 : outer ? (row === 1 ? 2.3 : 1.72) : 0.52) + piece.panel / 2);
      piece.y = 0;
      piece.z = narrow ? -row * 0.95 : -row * ROW;
      piece.top = piece.h / 2 + piece.frame + MARGIN;
    };
    hang(sign, 0);
    pieces.forEach((piece, k) => {
      const { ratio, tall } = piece.work;
      piece.h = narrow ? Math.min(tall * 0.8, 0.86 / ratio) : tall;
      piece.w = piece.h * ratio;
      piece.frame = 0.01 + 0.01 * piece.h;
      if (!piece.last) hang(piece, k + 1);
    });
    end = pieces[pieces.length - 2].z - 4.2;
    const big = pieces[pieces.length - 1];
    big.w = narrow ? 2.3 : 3.3;
    big.h = big.w / big.work.ratio;
    big.x = 0;
    big.y = narrow ? 0.2 : 0.42;
    big.z = end + 0.03;
    root.style.height = `${walkLength() * PER_UNIT + stage.height}px`;
    placeLabel();
  };
  // Where the walk ends: far enough from the last picture to see it whole, with its title
  const leave = () => (narrow ? 4.7 : clamp((3.7 * stage.height) / (lens * stage.width), 3.7, 5));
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
    label.style.top = `${stage.height / 2 + (pose.y - piece.y + piece.h / 2 + piece.frame) * unit + 16}px`;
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
      const inside = piece.last
        ? Math.abs(x - piece.x) < piece.w / 2 && Math.abs(y - piece.y) < piece.h / 2
        : Math.abs(x - piece.x) < piece.panel / 2 && y < piece.top && y > FLOOR;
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
    veil = approach(veil, opened >= 0 ? 0.72 : 0, 4, dt);

    const state = [...Object.values(eye), veil, opened, loaded, stage.width, stage.height]
      .concat(pieces.map((piece) => piece.shown * 3 + piece.hover))
      .map((value) => value.toFixed(4))
      .join();
    if (state === last) return;
    last = state;
    render();
  }

  let loaded = 0;
  let focused = -1;
  const X = (w) => [w, 0, 0];
  const Y = (h) => [0, h, 0];

  function render() {
    const aspect = stage.width / stage.height;
    stage.begin(HAZE, {
      uEye: [eye.x, eye.y, eye.z],
      uTurn: [Math.cos(eye.turn), Math.sin(eye.turn)],
      uLens: [1 / (lens * aspect), 1 / lens],
      uCeiling: ceiling,
      uEnd: end,
      uVeil: 0,
      uClear: 0,
      uAlpha: 1,
    });
    const standing = pieces.filter((piece) => !piece.last).reverse(); // far to near
    const big = pieces[pieces.length - 1];
    const seen = (piece) => {
      const away = eye.z - piece.z;
      if (opened === piece.index) return 1;
      return piece.shown * smooth(narrow ? 1.2 : 0.3, narrow ? 2.2 : 1, away) * (1 - smooth(...SEEN, away));
    };
    const back = (piece) => (opened === piece.index ? 0 : veil);

    // The room
    const depth = eye.z + 1 - end;
    const middle = (eye.z + 1 + end) / 2;
    const long = [0, 0, -depth];
    const height = ceiling - FLOOR;
    stage.draw([0, FLOOR, middle], X(2 * HALF), long, { uKind: ROOM, uColor: GROUND });
    stage.draw([0, ceiling, middle], X(2 * HALF), long, { uColor: CEILING });
    // Skylights, and the floor's reflection of them
    for (let z = -ROW / 2; z > end + 0.5; z -= narrow ? 2 * ROW : ROW)
      if (z < eye.z - 0.6)
        for (const side of [-1, 1]) {
          const x = side * HALF * 0.36;
          const w = HALF * 0.62;
          stage.draw([x, ceiling, z], X(w), [0, 0, 0.95], { uKind: PLAIN, uColor: [1, 1, 0.995] });
          stage.draw([x, 2 * FLOOR - ceiling, z], X(w), [0, 0, 0.95], { uAlpha: 0.13 });
          stage.set({ uAlpha: 1 });
        }
    picture(big, 0.8, true);
    for (const piece of standing) if (seen(piece) > 0) picture(piece, seen(piece), true);
    stage.set({ uAlpha: 1, uVeil: 0 });
    for (const side of [-1, 1]) {
      const x = side * HALF;
      stage.draw([x, (FLOOR + ceiling) / 2, middle], long, Y(height), { uKind: ROOM, uColor: WALL });
      stage.draw([x, FLOOR + 0.03, middle], long, Y(0.06), { uKind: PLAIN, uColor: [0.5, 0.49, 0.48] });
    }
    stage.draw([0, (FLOOR + ceiling) / 2, end], X(2 * HALF), Y(height), { uKind: ROOM, uColor: WALL });
    stage.draw([0, FLOOR + 0.03, end], X(2 * HALF), Y(0.06), { uKind: PLAIN, uColor: [0.5, 0.49, 0.48] });

    // The far wall
    stage.draw([0, big.y - 0.07, end], X(big.w * 1.12), Y(big.h * 1.16), { uKind: SHADOW, uAlpha: 0.5 });
    stage.set({ uClear: 0.75, uVeil: back(big) });
    picture(big, 1);
    if (opened !== big.index) caption(big, 1, 1.5);
    stage.set({ uClear: 0, uVeil: 0 });

    for (const piece of standing) {
      const alpha = seen(piece);
      if (alpha <= 0) continue;
      stage.set({ uVeil: back(piece) });
      easel(piece, alpha, piece.hover);
      picture(piece, alpha);
      if (opened !== piece.index) caption(piece, alpha);
    }
    const alpha = smooth(narrow ? 1.2 : 0.3, narrow ? 2.2 : 1, eye.z - sign.z) * (1 - veil / 0.72);
    if (sign.words && alpha > 0) {
      stage.set({ uVeil: 0 });
      easel(sign, alpha, 0);
      const { w, h, x, z } = sign;
      stage.draw([x, 0, z], X(w), Y(h), { uKind: PLAIN, uColor: [0.985, 0.982, 0.975], uAlpha: alpha });
      stage.draw([x, 0, z], X(w), Y(h), { uKind: WORDS, uColor: INK, uAlpha: alpha }, sign.words);
    }
  }

  // A framed picture; its sides show when you stand to the left or right of it
  function picture(piece, alpha, mirrored = false) {
    const texture = piece.large ?? piece.picture;
    if (!texture) return;
    const w = piece.w + 2 * piece.frame;
    const h = piece.h + 2 * piece.frame;
    const y = mirrored ? 2 * FLOOR - piece.y : piece.y;
    const front = piece.z + DEPTH / 2;
    if (!mirrored) {
      const side = Math.sign(eye.x - piece.x);
      if (Math.abs(eye.x - piece.x) > w / 2)
        stage.draw([piece.x + (side * w) / 2, y, piece.z], [0, 0, DEPTH], Y(h), { uKind: PLAIN, uColor: [0.2, 0.195, 0.19], uAlpha: alpha });
    }
    const up = Y(mirrored ? -h : h);
    stage.draw([piece.x, y, front], X(w), up, { uKind: mirrored ? MIRROR : PICTURE, uSize: [w, h], uFrame: piece.frame, uAlpha: alpha }, texture);
  }

  function caption(piece, alpha, scale = 1) {
    if (!piece.words) return;
    const w = LABEL * scale;
    const left = piece.x - piece.w / 2 - piece.frame;
    const high = piece.y - piece.h / 2 - piece.frame - 0.05 * scale;
    stage.draw([left + w / 2, high - w / 8, piece.z], X(w), Y(w / 4), { uKind: WORDS, uColor: INK, uAlpha: alpha }, piece.words);
  }

  // The sheet of glass and the concrete block it stands in
  function easel({ x, z, panel, top }, alpha, hover) {
    const w = 0.34;
    const h = 0.24;
    const d = 0.3;
    const y = FLOOR + h / 2;
    const gray = (value) => CONCRETE.map((part) => part * value);
    stage.draw([x, FLOOR, z], X(panel * 1.25), [0, 0, -0.8], { uKind: SHADOW, uAlpha: alpha * 0.22 });
    stage.draw([x, FLOOR, z], X(w * 1.7), [0, 0, -d * 2], { uAlpha: alpha * 0.6 });
    stage.set({ uKind: PLAIN, uAlpha: alpha });
    stage.draw([x, FLOOR + h, z], X(w), [0, 0, -d], { uColor: gray(1.22) });
    const side = Math.sign(eye.x - x);
    if (Math.abs(eye.x - x) > w / 2)
      stage.draw([x + (side * w) / 2, y, z], [0, 0, d], Y(h), { uColor: gray(0.86) });
    stage.draw([x, y, z + d / 2], X(w), Y(h), { uColor: gray(1) });
    const bottom = FLOOR + h;
    const tall = top - bottom;
    stage.draw([x, bottom + tall / 2, z], X(panel), Y(tall), { uKind: GLASS, uSize: [panel, tall], uHover: hover });
  }

  // ---- Pictures arrive nearest first, the far wall right after the entrance
  const { signal: gone } = controller;
  (async () => {
    introduction(stage).then((words) => ((sign.words = words), loaded++));
    const queue = [...pieces.slice(0, 5), pieces[pieces.length - 1], ...pieces.slice(5, -1)];
    const next = async () => {
      const piece = queue.shift();
      if (!piece || gone.aborted) return;
      piece.picture = await stage.load(piece.work.small);
      if (gone.aborted) return;
      piece.words = await stage.words(labelLines(piece), 1024, 256);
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

const INK = [0.13, 0.125, 0.12];
const SANS = "Figtree, system-ui, sans-serif";

/** A museum label: the title, broken to the width of the glass, and the facts. */
function labelLines({ work, w, last }) {
  const px = 1024 / (LABEL * (last ? 1.5 : 1));
  const width = Math.max(w + MARGIN, 0.5) * px;
  const pen = document.createElement("canvas").getContext("2d");
  const lines = [];
  for (const [text, font, size] of [
    [work.title, `600 40px ${SANS}`, 40],
    [work.facts, `400 34px ${SANS}`, 34],
  ]) {
    pen.font = font;
    let line = "";
    for (const word of text.split(" ")) {
      const longer = `${line} ${word}`.trim();
      if (line && pen.measureText(longer).width > width) {
        lines.push({ text: line, font, size });
        line = word;
      } else line = longer;
    }
    lines.push({ text: line, font, size });
  }
  let y = 0;
  return lines.map(({ size, ...line }) => ({ ...line, y: (y += size * 1.25) - size * 0.2 }));
}

/** The text at the entrance. */
const introduction = (stage) =>
  stage.words(
    [
      { text: "Art", font: `600 50px ${SANS}`, x: 56, y: 120 },
      ...["Digital paintings,", "original characters", "and album designs"].map((text, i) => ({
        text,
        font: `400 38px ${SANS}`,
        x: 56,
        y: 210 + i * 50,
      })),
    ],
    620,
    470,
  );
