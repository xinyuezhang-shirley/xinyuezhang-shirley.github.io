import { approach, clamp, createStage, ease, mix, run, smooth } from "@/work/depth/stage";
import { FLOOR, FOOT, layOut, MARGIN, THICK } from "@/work/art/layout";

/*
 * The museum, drawn from the far room to the near one: its walls, floor and ceiling, what is
 * in it, and last the wall with the doorway you see it through. Everything faces you straight:
 * nothing is tilted or turned.
 */
const EDGE = 0.05; // the thickness of a canvas
const SKIRT = 0.07;
const PER_UNIT = 240; // px of scrolling for one unit of walking
const WALK_IN = 1.2;
const CARD = 1.1; // the width of a label's texture, half its height
const PAPER = [0.965, 0.958, 0.94];
const INK = [0.13, 0.12, 0.115];

const FRAGMENT = `
in vec2 at;
in vec3 place;
uniform sampler2D uPicture;
uniform int uKind;
uniform float uAlpha, uVeil, uHover;
uniform vec2 uSize;
uniform vec3 uColor, uEye, uShade;
uniform vec4 uRoom; // half its width, ceiling, near end, far end
uniform vec3 uDoor; // half its width, its top, 1 if there is one
out vec4 color;
float corner(float d) { return exp(-max(d, 0.) * 2.4); }
void main() {
  float away = uEye.z - place.z;
  float air = max(.5 * smoothstep(5., 26., away), uVeil);
  vec4 c;
  if (uKind == 0) c = texture(uPicture, at);
  else if (uKind == 1) c = texture(uPicture, at) * .26 * (1. - smoothstep(0., 1.3, ${FLOOR} - place.y));
  else if (uKind == 2) {
    vec2 q = min(at, 1. - at) * uSize;
    float d = min(q.x, q.y);
    float rim = 1. - smoothstep(.004, .004 + fwidth(d) * 1.2, d);
    float sheen = smoothstep(.3, .9, at.x * .6 + at.y * .5) * .06;
    c = mix(vec4(1.) * (.03 + sheen), vec4(uColor, 1.) * (.45 + .4 * uHover), rim);
  } else if (uKind == 3) c = vec4(uColor, 1.);
  else if (uKind == 4) {
    // The room, darker where its planes meet
    float d = 1. - .2 * corner(uRoom.x - abs(place.x)) * step(abs(place.x), uRoom.x - .001);
    d *= 1. - .2 * corner(uRoom.y - place.y) * step(place.y, uRoom.y - .001);
    d *= 1. - .24 * corner(place.y - ${FLOOR}) * step(${FLOOR} + .001, place.y);
    d *= 1. - .2 * corner(place.z - uRoom.w) * step(uRoom.w + .001, place.z);
    c = vec4(uColor * d, 1.);
    if (uHover > 0.) {
      // Floor tiles: thin joints
      vec2 t = abs(fract(vec2(place.x + .55, place.z) / 1.1) - .5) * 1.1;
      vec2 w = fwidth(place.xz) + .004;
      vec2 line = smoothstep(.55 - w * 1.4, .55 - w * .4, t) * clamp(.02 / w, 0., 1.);
      c.rgb *= 1. - .15 * max(line.x, line.y);
    }
  } else if (uKind == 5) {
    // The wall with the doorway
    if (uDoor.z > .5 && abs(place.x) < uDoor.x && place.y < uDoor.y) discard;
    float d = 1. - .2 * corner(uRoom.x - abs(place.x));
    d *= (1. - .2 * corner(uRoom.y - place.y)) * (1. - .24 * corner(place.y - ${FLOOR}));
    c = vec4(uColor * d, 1.);
    if (place.y < ${FLOOR + SKIRT}) c.rgb = uShade;
  } else if (uKind == 6) {
    // A soft round shadow, or with uHover a pool of light
    vec2 q = (at - .5) * 2.;
    c = vec4(uColor, 1. - uHover) * pow(max(0., 1. - dot(q, q)), 2.);
  } else if (uKind == 7) c = vec4(uColor, 1.) * texture(uPicture, at).a;
  else {
    // A soft square shadow
    vec2 q = smoothstep(vec2(0.), vec2(uHover) / uSize, at) * smoothstep(vec2(0.), vec2(uHover) / uSize, 1. - at);
    c = vec4(uColor, 1.) * q.x * q.y;
  }
  c.rgb = mix(c.rgb, uShade * c.a, air);
  // Enough noise to keep the paint from banding
  c.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 160. * c.a;
  color = c * uAlpha;
}`;
const PICTURE = 0;
const MIRROR = 1;
const GLASS = 2;
const PLAIN = 3;
const ROOM = 4;
const WALL = 5;
const POOL = 6;
const WORDS = 7;
const SOFT = 8;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const times = (color, by) => color.map((value) => value * by);
const mixed = (a, b, t) => a.map((value, i) => mix(value, b[i], t));

export function animateHall(root, { works, rooms, onOpen, onClose }) {
  const canvas = root.querySelector("canvas");
  const view = canvas.parentElement;
  const label = root.querySelector("[data-label]");
  const stage = createStage(canvas, FRAGMENT);
  if (!stage) return null;
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Where everything stands
  const paints = rooms.map(({ tones, bright }) => ({
    ...Object.fromEntries(Object.entries(tones).map(([name, hex]) => [name, rgb(hex)])),
    bright,
  }));
  const pieces = works.map((work, index) => ({ work, index, shown: 1, hover: 0, picture: null, large: null, words: null }));
  const sign = { words: null };
  let plan; // the museum laid out for this window
  let narrow = false;
  let lens = 1; // half the height of the view, one unit away
  let start = 3;

  const arrange = () => {
    stage.resize();
    plan = layOut(rooms, works, stage.width / stage.height);
    ({ narrow, lens, start } = plan);
    plan.pieces.forEach(({ how, x, y, z, w, h, room, stop }, k) => Object.assign(pieces[k], { how, x, y, z, w, h, room, stop }));
    root.style.height = `${walkLength() * PER_UNIT + stage.height}px`;
    placeLabel();
  };
  const walkLength = () => plan.length;
  const scrollTop = () => root.getBoundingClientRect().top + scrollY;
  const scrollFor = (piece) =>
    scrollTop() + clamp(start - piece.z - piece.stop, 0, walkLength()) * PER_UNIT;

  // ---- Standing in front of a piece: it fills most of the view, with its label underneath
  // On a phone: px kept free for the header above, and for the label and buttons underneath
  const ABOVE = 96;
  const BELOW = 222;
  // How far above the middle of the view it hangs, for the label's sake
  const raise = () => (narrow ? (BELOW - ABOVE) / 2 / stage.height : 0.045);
  const poseAt = (piece, close) => {
    const aspect = stage.width / stage.height;
    const away =
      Math.max(piece.h / (narrow ? Math.max(0.3, 1 - (ABOVE + BELOW) / stage.height) : 0.66), piece.w / ((narrow ? 0.88 : 0.8) * aspect)) /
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
    const spot = (z) => {
      const reach = (z - eye.z) / dz;
      return { reach, x: eye.x + dx * reach, y: eye.y + sy * reach };
    };
    // No further than the first wall in the way
    let best = 99;
    for (const { to, door } of plan.rooms) {
      const { reach, x, y } = spot(to);
      if (reach > 0 && !(door && Math.abs(x) < plan.door && y < plan.lintel)) best = Math.min(best, reach);
    }
    let found = -1;
    for (const piece of pieces) {
      const { reach, x, y } = spot(piece.z);
      if (reach < 0.4 || piece.shown < 0.5 || reach > best) continue;
      if (Math.abs(x - piece.x) > piece.w / 2 || Math.abs(y - piece.y) > piece.h / 2) continue;
      best = reach;
      found = piece.index;
    }
    return found;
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
    breathe();

    const state = [...Object.values(eye), veil, opened, loaded, stage.width, stage.height]
      .concat(pieces.map((piece) => piece.shown * 3 + piece.hover))
      .map((value) => value.toFixed(4))
      .join();
    if (state === last) return;
    last = state;
    render();
  }

  // The page around the canvas (header, words) takes the colors of the room you are in
  const inks = paints.map(({ ceiling }) => (ceiling[1] > 0.5 ? [0.2, 0.09, 0.09] : [0.97, 0.92, 0.86]));
  function breathe() {
    let r = opened >= 0 ? pieces[opened].room : plan.rooms.findIndex(({ to }) => eye.z > to);
    if (r < 0) r = rooms.length - 1;
    const next = Math.min(r + 1, rooms.length - 1);
    const t = opened >= 0 ? 0 : smooth(1.1, 0.1, eye.z - plan.rooms[r].to);
    const tones = {
      ink: inks[r].map((value, i) => mix(value, inks[next][i], t)),
      haze: paints[r].wall.map((value, i) => mix(value, paints[next].wall[i], t)),
    };
    for (const name in tones)
      root.style.setProperty(`--${name}`, `rgb(${tones[name].map((value) => Math.round(value * 255)).join(" ")})`);
  }

  let loaded = 0;
  let focused = -1;
  const X = (w) => [w, 0, 0];
  const Y = (h) => [0, h, 0];

  const Z = (d) => [0, 0, d];

  function render() {
    const aspect = stage.width / stage.height;
    stage.begin(paints[rooms.length - 1].wall, {
      uEye: [eye.x, eye.y, eye.z],
      uTurn: [Math.cos(eye.turn), Math.sin(eye.turn)],
      uLens: [1 / (lens * aspect), 1 / lens],
      uHover: 0,
      uAlpha: 1,
    });
    // The room you are in and the two you can see beyond it
    let here = plan.rooms.findIndex(({ to }) => eye.z > to + 0.1);
    if (here < 0) here = rooms.length - 1;
    for (let r = Math.min(rooms.length - 1, here + 2); r >= here; r--) furnish(r);
  }

  /** One room: its shell, what is on the wall, then what stands in it, from far to near. */
  function furnish(r) {
    const { from, to, door } = plan.rooms[r];
    const { half, ceiling } = plan;
    const paint = paints[r];
    const deep = door ? THICK : 0;
    const length = from - to + deep;
    const middle = (from + to - deep) / 2;
    const tall = ceiling - FLOOR;
    stage.set({
      uVeil: veil,
      uHover: 0,
      uAlpha: 1,
      // Haze: deeper paint, or in the light room plain paint while a picture is open, for its words
      uShade: times(paint.wall, mix(0.62, paint.ceiling[1] > 0.5 ? 1.1 : 0.62, veil)),
      uRoom: [half, ceiling, from, to],
      uDoor: [plan.door, plan.lintel, door ? 1 : 0],
    });
    if (door) {
      const reveal = { uKind: PLAIN, uColor: times(paint.wall, 0.72) };
      for (const side of [-1, 1])
        stage.draw([side * plan.door, (FLOOR + plan.lintel) / 2, to - THICK / 2], Z(THICK), Y(plan.lintel - FLOOR), reveal);
      stage.draw([0, plan.lintel, to - THICK / 2], X(plan.door * 2), Z(THICK), { uColor: times(paint.wall, 0.55) });
      stage.draw([0, FLOOR, to - THICK / 2], X(plan.door * 2), Z(THICK), { uKind: ROOM, uColor: times(paint.floor, 0.8) });
    }
    stage.draw([0, FLOOR + tall / 2, to], X(half * 2), Y(tall), { uKind: WALL, uColor: paint.wall });
    for (const side of [-1, 1])
      stage.draw([side * half, FLOOR + tall / 2, (from + to) / 2], Z(from - to), Y(tall), { uKind: ROOM, uColor: times(paint.wall, 0.86) });
    for (const side of [-1, 1])
      stage.draw([side * half * 0.999, FLOOR + SKIRT / 2, (from + to) / 2], Z(from - to), Y(SKIRT), { uKind: PLAIN, uColor: times(paint.wall, 0.55) });
    stage.draw([0, ceiling, (from + to) / 2], X(half * 2), Z(from - to), { uKind: ROOM, uColor: paint.ceiling });
    stage.draw([0, FLOOR, (from + to) / 2], X(half * 2), Z(from - to), { uKind: ROOM, uHover: 1, uColor: paint.floor });
    stage.set({ uHover: 0 });
    // The light in the ceiling
    const panel = Math.min(length, 12) - 1.6;
    stage.draw([0, ceiling - 0.002, to + 0.8 + panel / 2], X(half * 0.62), Z(panel), {
      uKind: PLAIN,
      uColor: paint.ceiling.map((value, i) => mix(value, paint.light[i], 0.25 + 0.7 * paint.bright)),
    });
    if (r === 0 && sign.words) {
      const w = plan.narrow ? 1.5 : 1.9;
      stage.draw([0, plan.lintel + 0.62, to + 0.01], X(w), Y(w / 2), { uKind: WORDS, uColor: inks[0] }, sign.words);
    }

    const alphaOf = (piece) =>
      opened === piece.index ? 1 : piece.shown * (piece.how === "wall" ? 1 : smooth(...(narrow ? [1.4, 2.1] : [0.35, 1.1]), eye.z - piece.z));
    const mine = pieces.filter((piece) => piece.room === r && piece.picture && alphaOf(piece) > 0).sort((a, b) => a.z - b.z);
    const lit = (piece, by) => ({ uKind: POOL, uHover: 1, uColor: times(paint.light, by * paint.bright * (1 - veil)) });
    for (const piece of mine)
      if (piece.how === "wall") stage.draw([piece.x, piece.y + 0.12, to + 0.01], X(piece.w + 1.7), Y(piece.h + 1.6), lit(piece, 0.3));
      else stage.draw([piece.x, FLOOR, piece.z + 0.15], X(piece.w * 1.9), Z(1.5), lit(piece, 0.26));
    stage.set({ uHover: 0 });
    for (const piece of mine) {
      const alpha = alphaOf(piece);
      stage.set({ uVeil: opened === piece.index ? 0 : veil });
      if (piece.y - piece.h / 2 < FLOOR + 0.6)
        stage.draw([piece.x, 2 * FLOOR - piece.y, piece.z], X(piece.w), Y(-piece.h), { uKind: MIRROR, uAlpha: alpha * (opened === piece.index ? 0.8 - veil : 0.8) }, piece.picture);
      stand(piece, alpha, paint);
      if (piece.words && opened !== piece.index) caption(piece, alpha ** 3, paint);
    }
  }

  /** A piece and what holds it. */
  function stand({ how, x, y, z, w, h, hover, large, picture, work, index }, alpha, paint) {
        // Up close, what holds it makes way for the words underneath
    const held = opened === index ? alpha * (1 - veil / 0.8) : alpha;
    const box = (cy, bw, bh, d, color) => {
      stage.set({ uKind: PLAIN, uAlpha: held });
      stage.draw([x, cy + bh / 2, z], X(bw), Z(-d), { uColor: times(color, 1.12) });
      const side = Math.sign(eye.x - x);
      if (Math.abs(eye.x - x) > bw / 2) stage.draw([x + (side * bw) / 2, cy, z], Z(d), Y(bh), { uColor: times(color, 0.72) });
      stage.draw([x, cy, z + d / 2], X(bw), Y(bh), { uColor: color });
    };
    const plinth = paint.wall.map((value) => mix(value, 1, 0.3) * (0.45 + 0.45 * paint.bright));
    if (how === "wall") {
      const spread = 0.26;
      stage.draw([x, y - 0.05, z - 0.02], X(w + spread), Y(h + spread), { uKind: SOFT, uColor: [0, 0, 0], uHover: spread, uSize: [w + spread, h + spread], uAlpha: alpha * 0.42 });
      stage.set({ uHover: 0 });
      stage.draw([x, y, z - 0.005], X(w + 0.05), Y(h + 0.05), { uKind: PLAIN, uColor: mixed([0.08, 0.06, 0.055], paint.light, hover * 0.8), uAlpha: alpha });
    } else {
      stage.draw([x, FLOOR, z], X(w * 1.35), Z(-0.8), { uKind: POOL, uColor: [0, 0, 0], uAlpha: alpha * (how === "hang" ? 0.24 : 0.5) });
    }
    if (how === "hang")
      for (const at of work.cutout ? [0] : [-0.4, 0.4]) {
        const foot = work.cutout ? y + h * 0.42 : y + h / 2;
        stage.draw([x + at * w, (foot + plan.ceiling) / 2, z], X(0.006), Y(plan.ceiling - foot), {
          uKind: PLAIN,
          uColor: paint.bright > 0.9 ? [0.32, 0.24, 0.23] : [0.75, 0.68, 0.64],
          uAlpha: alpha * 0.8,
        });
      }
    if (how === "ground") box(FLOOR + FOOT / 2, w + 0.16, FOOT, 0.4, plinth);
    if (how === "glass") {
      box(FLOOR + 0.1, 0.4, 0.2, 0.34, plinth);
      const top = y + h / 2 + MARGIN;
      const low = FLOOR + 0.2;
      const size = [w + 2 * MARGIN, top - low];
      stage.draw([x, (top + low) / 2, z], X(size[0]), Y(size[1]), { uKind: GLASS, uColor: [0.92, 0.96, 0.95], uSize: size, uHover: hover, uAlpha: held });
      stage.set({ uHover: 0 });
    }
    if (!work.cutout && how !== "wall") {
      const side = Math.sign(eye.x - x);
      if (Math.abs(eye.x - x) > w / 2)
        stage.draw([x + (side * w) / 2, y, z - EDGE / 2], Z(EDGE), Y(h), { uKind: PLAIN, uColor: times(paint.wall, 0.35), uAlpha: alpha });
    }
    stage.draw([x, y, z], X(w), Y(h), { uKind: PICTURE, uAlpha: alpha }, large ?? picture);
  }

  /** A card under a piece that hangs; beside one that stands, on the side of the path. */
  function caption({ how, x, y, z, w, h, words, work }, alpha, paint) {
    const { texture, width, height } = words;
    const wide = width + 0.09;
    const tall = height + 0.07;
    let cx = work.cutout ? x : x - w / 2 + wide / 2;
    let cy = y - (h / 2) * (work.cutout ? 0.86 : 1) - 0.09 - tall / 2;
    if (how === "ground" || work.low) {
      if (narrow) return; // no room beside it; its words come when it opens
      const inner = x < 0 ? 1 : -1;
      cx = x + inner * (w / 2 + 0.16 + wide / 2);
      cy = -0.42;
      if (work.low && Math.abs(cx) - wide / 2 < plan.door + 0.08) cx = x - inner * (w / 2 + 0.16 + wide / 2);
      if (how === "ground") {
        // On a thin stand
        cy = FLOOR + 0.52;
        const post = cy - FLOOR;
        stage.draw([cx, FLOOR + post / 2, z - 0.01], X(0.016), Y(post), { uKind: PLAIN, uColor: [0.12, 0.1, 0.1], uAlpha: alpha });
      }
    }
    const light = 0.62 + 0.38 * paint.bright;
    stage.draw([cx + 0.008, cy - 0.012, z + 0.004], X(wide + 0.02), Y(tall + 0.02), { uKind: PLAIN, uColor: [0, 0, 0], uAlpha: alpha * 0.18 });
    stage.draw([cx, cy, z + 0.006], X(wide), Y(tall), { uKind: PLAIN, uColor: times(PAPER, light), uAlpha: alpha });
    stage.draw([cx - width / 2 + CARD / 2, cy + height / 2 - CARD / 4, z + 0.008], X(CARD), Y(CARD / 2), { uKind: WORDS, uColor: INK, uAlpha: alpha }, texture);
  }

  // ---- Pictures arrive in walking order
  const { signal: gone } = controller;
  (async () => {
    await Promise.all([document.fonts.load(TITLES), document.fonts.load(FACTS)]).catch(() => {});
    introduction(stage).then((words) => ((sign.words = words), loaded++));
    const queue = [...pieces];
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
async function write(stage, { how, work, w }) {
  const px = 1024 / CARD;
  const beside = how === "ground" || work.low;
  const room = (beside ? 0.6 : clamp(w - 0.1, 0.62, 0.98)) * px;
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
  return { texture: await stage.words(set, 1024, 512), width: widest / px, height: y / px };
}

/** The words above the first door. */
function introduction(stage) {
  const pen = document.createElement("canvas").getContext("2d");
  const centered = ([text, font, y]) => {
    pen.font = font;
    return { text, font, y, x: 512 - pen.measureText(text).width / 2 };
  };
  return stage.words(
    [
      ["Art", '190px "Italiana"', 250],
      ["Digital paintings, original characters", '46px "Bellefair"', 335],
      ["and album designs", '46px "Bellefair"', 385],
    ].map(centered),
    1024,
    512,
  );
}
