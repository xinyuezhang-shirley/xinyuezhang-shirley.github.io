import { approach, clamp, createStage, ease, mix, run, smooth } from "@/work/depth/stage";

/*
 * The hall. Units: a picture is about one unit tall, your eye is at y = 0, and you walk
 * towards -z. Every easel is a glass panel in a concrete block, with the picture and its
 * label on the glass; the floor reflects them. The walls take the color of the pictures
 * you are passing.
 */
const FLOOR = -1.3;
const HALF = 4.6; // from the middle to a wall
const ROW = 1.55; // between one row and the next
const BEFORE = 2.7; // how far in front of a piece you stand when you scroll to it
const LABEL = 0.72; // the width of the words beside a picture
const PER_UNIT = 300; // px of scrolling for one unit of walking
const WALK_IN = 3;
const START = 2.5; // where you stand before scrolling

const FRAGMENT = `
in vec2 at;
in vec3 place;
uniform sampler2D uPicture;
uniform int uKind;
uniform float uAlpha, uLight, uFar, uGlow;
uniform vec2 uSize;
uniform vec3 uColor, uEye;
out vec4 color;
void main() {
  float away = uEye.z - place.z;
  float dark = pow(1. - .9 * smoothstep(2., uFar, away), 1.8);
  dark = mix(dark, 1., uGlow);
  vec4 c;
  if (uKind == 0) c = texture(uPicture, at);
  else if (uKind == 1) c = texture(uPicture, at) * .34 * (1. - smoothstep(0., 1.7, ${FLOOR} - place.y));
  else if (uKind == 2) {
    vec2 q = min(at, 1. - at) * uSize;
    float edge = min(q.x, q.y);
    float rim = 1. - smoothstep(.004, .004 + fwidth(edge) * 1.5, edge);
    float sheen = smoothstep(.0, .5, at.x * .6 + at.y * .5 - .35) * .025;
    c = vec4(.82, .93, .9, 1.) * mix(.035 + sheen, .62, rim);
  } else if (uKind == 3) c = vec4(uColor * (1. - smoothstep(0., .5, ${FLOOR} - place.y) * step(place.y, ${FLOOR})), 1.);
  else c = vec4(uColor, 1.);
  color = vec4(c.rgb * uLight * dark, c.a) * uAlpha;
}`;
const PICTURE = 0;
const MIRROR = 1;
const GLASS = 2;
const BLOCK = 3;
const FLAT = 4;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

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
  let narrow = false; // a tall screen: the words hang under the picture
  let ceiling = 1.75;
  let lens = 1; // half the height of the view, one unit away
  let end = 0;
  const pieces = [...works, finale].map((work, index) => ({
    work,
    index,
    last: work === finale,
    ground: rgb(work.ground),
    shown: 1,
    hover: 0,
    picture: null,
    large: null,
    words: null,
  }));
  const sign = { picture: null };

  const arrange = () => {
    stage.resize();
    const aspect = stage.width / stage.height;
    narrow = aspect < 0.9;
    lens = narrow ? 0.62 : 0.5;
    ceiling = narrow ? 3.1 : 1.75;
    let row = 1;
    pieces.forEach((piece, k) => {
      const { ratio } = piece.work;
      const tall = Math.sqrt(0.86 / ratio);
      piece.h = tall;
      piece.w = tall * ratio;
      if (piece.last) return;
      // One by the aisle and one behind it on the other side, trading sides on every row
      const near = k % 2 === 0;
      if (near && k) row++;
      const side = (row % 2 ? -1 : 1) * (near ? 1 : -1);
      piece.panel = narrow ? piece.w + 0.2 : piece.w + LABEL + 0.32;
      const inner = narrow ? 0.14 : 0.32;
      piece.middle = side * (near ? inner + piece.panel / 2 : narrow ? 1.5 : 2.75);
      piece.x = narrow ? piece.middle : piece.middle - (LABEL + 0.12) / 2;
      piece.y = narrow ? 0.12 : 0;
      piece.z = -(row + (near ? 0 : 0.5)) * ROW;
      piece.top = piece.y + piece.h / 2 + 0.16;
    });
    end = -(row + 2.6) * ROW;
    const big = pieces[pieces.length - 1];
    big.w = narrow ? 2.6 : 3.9;
    big.h = big.w / big.work.ratio;
    big.x = big.middle = 0;
    big.y = narrow ? 0.3 : 0.2;
    big.z = end + 0.02;
    root.style.height = `${walkLength() * PER_UNIT + stage.height}px`;
    placeLabel();
  };
  // Where the walk ends: far enough from the last picture to see it whole, with its title
  const leave = () => (narrow ? 2.7 : clamp((3.5 * stage.height) / (lens * stage.width), 3, 4.3));
  const walkLength = () => -end - leave() + START;
  const scrollTop = () => root.getBoundingClientRect().top + scrollY;
  const scrollFor = (piece) =>
    scrollTop() + clamp(START - BEFORE - piece.z, 0, walkLength()) * PER_UNIT;

  // ---- Standing in front of a piece
  const poseAt = (piece, close) => {
    const aspect = stage.width / stage.height;
    const gap = piece.last ? 0.2 : 0.12;
    const words = piece.last ? LABEL * 1.7 : LABEL;
    const across = narrow ? piece.w : piece.w + gap + words;
    const down = narrow ? piece.h + (piece.last ? 1.3 : 0.62) : piece.h;
    const away = Math.max(down / (narrow ? 0.8 : 0.7), across / (0.88 * aspect)) / (2 * lens);
    if (close)
      return {
        x: piece.x + pointer.x * piece.w * 0.3,
        y: piece.y - pointer.y * piece.h * 0.32,
        z: piece.z + away * 0.42,
        turn: 0,
      };
    return {
      x: narrow ? piece.x : piece.x + (gap + words) / 2,
      y: narrow ? piece.y - (down - piece.h) / 2 : piece.y,
      z: piece.z + away,
      turn: 0,
    };
  };
  const placeLabel = () => {
    const piece = pieces[opened];
    if (!piece) return;
    const pose = poseAt(piece);
    const unit = stage.height / (2 * lens * (pose.z - piece.z));
    const gap = piece.last ? 0.2 : 0.12;
    const left = narrow ? piece.x - piece.w / 2 : piece.x + piece.w / 2 + gap;
    const top = narrow ? piece.y - piece.h / 2 - 0.08 : piece.y + piece.h / 2;
    const width = narrow ? piece.w : piece.last ? LABEL * 1.7 : LABEL;
    label.style.left = `${stage.width / 2 + (left - pose.x) * unit}px`;
    label.style.top = `${stage.height / 2 - (top - pose.y) * unit}px`;
    label.style.width = `${width * unit}px`;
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
  let last = "";
  const look = { x: 0, y: 0 };
  const eye = { x: 0, y: 0, z: START - walked, turn: 0 };
  const air = [0.6, 0.6, 0.6];
  let house = 1; // the hall lights: down while a piece is open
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
      if (reach < 0.4 || piece.shown < 0.5) continue;
      const x = eye.x + dx * reach;
      const y = eye.y + sy * reach;
      const inside = piece.last
        ? Math.abs(x - piece.x) < piece.w / 2 && Math.abs(y - piece.y) < piece.h / 2
        : Math.abs(x - piece.middle) < piece.panel / 2 && y < piece.top && y > FLOOR;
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
        : { x: 0, y: -look.y * 0.12, z: START - walked, turn: look.x * 0.2 };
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

    // The air: the grounds of the pictures just ahead
    const now = [0.0001, 0.0001, 0.0001];
    let total = 0.0003;
    for (const piece of pieces) {
      const ahead = eye.z - piece.z - (opened >= 0 ? 1.6 : 2.4);
      const weight = opened === piece.index ? 4 : Math.exp(-ahead * ahead * (piece.last ? 0.25 : 1.4)) * (Math.abs(piece.middle) > 2 ? 0.2 : 1);
      total += weight;
      piece.ground.forEach((value, i) => (now[i] += value * weight));
      const inFront = opened >= 0 && piece.index !== opened && piece.z > pieces[opened].z - 0.3;
      piece.shown = reduced ? +!inFront : approach(piece.shown, inFront ? 0 : 1, 5, dt);
      piece.hover = approach(piece.hover, opened < 0 && (hovered === piece.index || focused === piece.index) ? 1 : 0, 9, dt);
    }
    const middle = (now[0] + now[1] + now[2]) / 3;
    now.forEach((value, i) => {
      const richer = clamp((middle + (value - middle) * 1.5) / total);
      air[i] = approach(air[i], richer, 2.5, dt);
    });
    house = approach(house, opened >= 0 ? 0.3 : 1, 3, dt);

    const state = [...Object.values(eye), ...air, house, opened, loaded, stage.width, stage.height]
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
    const far = eye.z - end;
    stage.begin([0, 0, 0], {
      uEye: [eye.x, eye.y, eye.z],
      uTurn: [Math.cos(eye.turn), Math.sin(eye.turn)],
      uLens: [1 / (lens * aspect), 1 / lens],
      uFar: Math.min(17, Math.max(far + 2, 9)),
      uGlow: 0,
      uLight: 1,
      uAlpha: 1,
    });
    const ordered = [...pieces].sort((a, b) => a.z - b.z);
    const near = (piece) =>
      opened === piece.index ? 1 : piece.shown * smooth(0.25, 0.9, eye.z - piece.z);
    // While one is open, the rest of the hall steps back
    const light = (piece) => (opened >= 0 && opened !== piece.index ? 0.4 : 1);

    // Under the floor first: the reflections
    for (const piece of ordered) {
      const alpha = near(piece);
      if (alpha <= 0 || !piece.picture) continue;
      stage.draw([piece.x, 2 * FLOOR - piece.y, piece.z], X(piece.w), Y(-piece.h), { uKind: MIRROR, uAlpha: alpha, uLight: light(piece), uGlow: piece.last ? 0.5 : 0 }, piece.picture);
      if (!piece.last) block(piece, alpha * 0.4, true);
    }
    stage.set({ uLight: 1, uAlpha: 1, uGlow: 0 });
    const depth = eye.z + 1 - end;
    const middle = (eye.z + 1 + end) / 2;
    const paint = (scale, base = 0) => air.map((value) => (value * scale + base) * house);
    stage.draw([0, FLOOR, middle], X(2 * HALF), [0, 0, -depth], { uKind: FLAT, uColor: paint(0.05, 0.012), uAlpha: 0.55 });
    stage.draw([0, ceiling, middle], X(2 * HALF), [0, 0, -depth], { uColor: paint(0.3, 0.035), uAlpha: 1 });
    for (const side of [-1, 1])
      stage.draw([side * HALF, (FLOOR + ceiling) / 2, middle], [0, 0, -depth], Y(ceiling - FLOOR), { uColor: paint(0.72, 0.05) });
    stage.draw([0, (FLOOR + ceiling) / 2, end], X(2 * HALF), Y(ceiling - FLOOR), { uColor: paint(0.5, 0.05) });
    for (let z = -0.8; z > end; z -= ROW)
      if (z < eye.z - 0.2)
        stage.draw([0, ceiling - 0.01, z], X(HALF * 1.5), [0, 0, 0.11], { uColor: [house, house * 0.985, house * 0.95] });

    for (const piece of ordered) {
      const alpha = near(piece);
      if (alpha <= 0) continue;
      const lit = light(piece);
      if (!piece.last) {
        block(piece, alpha, false, lit);
        const bottom = FLOOR + 0.17;
        const tall = piece.top - bottom;
        stage.draw([piece.middle, bottom + tall / 2, piece.z], X(piece.panel), Y(tall), { uKind: GLASS, uSize: [piece.panel, tall], uAlpha: alpha, uLight: lit * (1 + piece.hover * 0.9) });
      }
      const picture = piece.large ?? piece.picture;
      if (picture)
        stage.draw([piece.x, piece.y, piece.z], X(piece.w), Y(piece.h), { uKind: PICTURE, uAlpha: alpha, uLight: lit, uGlow: piece.last ? 0.75 : 0 }, picture);
      stage.set({ uGlow: 0 });
      if (piece.words && opened !== piece.index) {
        const size = piece.last && !narrow ? LABEL * 1.7 : LABEL;
        const left = narrow ? piece.x - piece.w / 2 : piece.x + piece.w / 2 + (piece.last ? 0.2 : 0.12);
        const high = narrow ? piece.y - piece.h / 2 - 0.08 : piece.y + piece.h / 2;
        stage.draw([left + size / 2, high - size / 4, piece.z], X(size), Y(size / 2), { uKind: PICTURE, uAlpha: alpha * 0.9, uLight: lit }, piece.words);
      }
    }

    // The sign at the entrance
    const signAway = eye.z + 0.1;
    if (sign.picture && signAway > 0.2 && opened < 0) {
      const w = narrow ? 1.15 : 1.5;
      // Against the left edge of the view when you arrive, whole
      const x = narrow ? -0.12 : -Math.min(2, lens * aspect * (START + 0.1) - 0.08 - w / 2);
      const tall = narrow ? 2.65 : 2.17; // the word hangs above the first pictures
      const stand = { x, middle: x, panel: w, z: -0.1 };
      const alpha = smooth(0.2, 1, signAway);
      block(stand, alpha);
      stage.draw([x, FLOOR + 0.17 + tall / 2, -0.1], X(w), Y(tall), { uKind: GLASS, uSize: [w, tall], uAlpha: alpha });
      stage.draw([x, narrow ? 0.92 : 0.62, -0.1], X(w * 0.92), Y(w * 0.92 * 0.75), { uKind: PICTURE }, sign.picture);
    }
  }

  // The concrete block a panel stands in: the faces you can see
  function block({ middle, z }, alpha, mirrored = false, light = 1) {
    const w = 0.3;
    const h = 0.26;
    const y = FLOOR + (mirrored ? -h / 2 : h / 2);
    stage.set({ uKind: BLOCK, uAlpha: alpha, uLight: light });
    const gray = (value) => air.map((part) => value * (0.72 + part * 0.4));
    if (!mirrored) stage.draw([middle, FLOOR + h, z], X(w), [0, 0, -h], { uColor: gray(0.62) });
    const side = Math.sign(eye.x - middle);
    if (Math.abs(eye.x - middle) > w / 2)
      stage.draw([middle + (side * w) / 2, y, z], [0, 0, h], Y(h), { uColor: gray(0.3) });
    stage.draw([middle, y, z + h / 2], X(w), Y(h), { uColor: gray(0.42) });
  }

  // ---- Pictures arrive nearest first, the far wall right after the entrance
  const { signal: gone } = controller;
  (async () => {
    stage
      .words([{ text: "Art", font: '400 96px "Bodoni Moda"', scale: 4.9, x: 10, y: 520 }], 1000, 750)
      .then((picture) => ((sign.picture = picture), loaded++));
    const queue = [...pieces.slice(0, 5), pieces[pieces.length - 1], ...pieces.slice(5, -1)];
    const next = async () => {
      const piece = queue.shift();
      if (!piece || gone.aborted) return;
      piece.picture = await stage.load(piece.work.small);
      if (gone.aborted) return;
      piece.words = await stage.words(titleLines(piece.work.title), 768, 384);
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

/** A title broken to the width of the glass beside a picture. */
function titleLines(title) {
  // Small lettering, enlarged: the font's small sizes have sturdier hairlines
  const scale = 5.2;
  const font = '500 15px "Bodoni Moda"';
  const pen = document.createElement("canvas").getContext("2d");
  pen.font = font;
  const lines = [""];
  for (const word of title.split(" ")) {
    const line = `${lines[lines.length - 1]} ${word}`.trim();
    if (pen.measureText(line).width * scale > 740 && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = line;
  }
  return lines.map((text, i) => ({ text, font, scale, y: 66 + i * 84 }));
}
