import { approach, clamp, createStage, ease, mix, run, smooth } from "@/work/depth/stage";

/*
 * The field. Units: the height of the window is 1. Photo n hangs n steps deep; scrolling
 * brings everything closer. Whatever is near the focal plane is sharp, the rest is out of
 * focus. Opening a photo pulls focus to it: it comes out of the field as a real print
 * (an element), and turns over. Every photo is printed: real film grain, blacks and whites no
 * deeper than ink and paper, a white edge, and light that slides over the surface as it moves.
 * Behind them is plain color, changing slowly from one series to the next.
 */
const STEP = 0.115; // depth between one photo and the next
const AHEAD = 34; // photos in view
const FAR = STEP * AHEAD;
const FOCUS = [0.6, 1.55]; // the sharp band, from the camera
const LENS = 0.9; // the distance at which something is drawn at its own size
const SIZE = 0.36; // the side of a square with a photo's area, at that distance
const BLUR = 0.1;
const GRAIN = "/media/creative/photo/print-grain.webp"; // from one of the photos, see scripts/creative-pictures.py
const GRAIN_SIZE = 0.36; // of one tile, in the field
const BORDER = 0.035; // the white edge of a print, for a square one of side 1
const PER_PHOTO = 120; // px of scrolling
const FIRST = 1.3; // how far away the first photo starts
const REACH = 1.05; // how far away a photo is when you scroll to it
const LAG = (FIRST - REACH) / STEP;

// Blur: the middle, a ring of 6 and a ring of 10
const taps = [[0, 0]];
for (let i = 0; i < 6; i++) taps.push([0.45, (i / 6) * 2 * Math.PI]);
for (let i = 0; i < 10; i++) taps.push([0.9, ((i + 0.5) / 10) * 2 * Math.PI]);
const disc = taps.map(([r, a]) => [Math.cos(a) * r, Math.sin(a) * r, Math.exp(-1.6 * r * r)]);
const FRAGMENT = `
in vec2 at;
uniform sampler2D uPicture;
uniform vec2 uRadius;
uniform float uBias, uAlpha, uLight;
uniform int uKind;
uniform sampler2D uGrain;
uniform vec2 uSize;
uniform float uSheen;
uniform vec2 uBorder;
uniform vec3 uTint;
out vec4 color;
const vec3 TAPS[17] = vec3[17](${disc.map((tap) => `vec3(${tap.map((n) => n.toFixed(5)).join()})`).join()});
float inside(vec2 q, vec2 f) {
  vec2 e = smoothstep(-f, f, q) * smoothstep(-f, f, 1. - q);
  return e.x * e.y;
}
vec4 print(vec2 q, float bias) {
  if (uBorder.x == 0.) return texture(uPicture, q, bias); // the title
  vec2 p = (q - uBorder) / (1. - 2. * uBorder);
  vec2 edge = step(vec2(0.), p) * step(p, vec2(1.));
  float grain = texture(uGrain, q * uSize / ${GRAIN_SIZE}, bias).r - .5;
  vec3 c = vec3(.95, .94, .915) + grain * .025;
  if (edge.x * edge.y > .5) {
    vec3 ink = texture(uPicture, p, bias).rgb;
    float l = dot(ink, vec3(.3, .59, .11));
    // Grain shows most in the middle tones
    ink += grain * (.07 + .5 * l * (1. - l));
    c = mix(vec3(.062, .054, .05), vec3(.95, .935, .9), clamp(ink, 0., 1.));
  }
  float across = (q.x * .8 + q.y * .6 - uSheen) * 2.6;
  return vec4(c + .1 * exp(-across * across), 1.);
}
void main() {
  if (uKind == 1) {
    // Plain color, a little darker towards the edges of the view
    vec2 v = at - .5;
    float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
    color = vec4(uTint * (1. - .7 * dot(v, v)) * uLight + noise / 160., 1.);
    return;
  }
  if (uKind == 2) {
    vec2 q = smoothstep(vec2(0.), uRadius, at) * smoothstep(vec2(0.), uRadius, 1. - at);
    color = vec4(0., 0., 0., q.x * q.y * uAlpha);
    return;
  }
  vec2 p = (at - .5) * (1. + 2. * uRadius) + .5;
  vec2 f = max(uRadius * .5, vec2(.0005));
  vec4 sum = vec4(0.);
  float all = 0.;
  if (uRadius.x < .0005) color = print(p, 0.) * inside(p, f);
  else {
    for (int i = 0; i < 17; i++) {
      vec2 q = p + uRadius * TAPS[i].xy;
      sum += print(q, uBias) * inside(q, f) * TAPS[i].z;
      all += TAPS[i].z;
    }
    color = sum / all;
  }
  color = vec4(color.rgb * uLight, color.a) * uAlpha;
}`;

// The same scatter on every visit: cells of the window, each used once per run, in mixed order
const hash = (n, seed) => {
  const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function scatter(n, columns, rows) {
  const cells = columns * rows;
  const round = Math.floor(n / cells);
  const order = Array.from({ length: cells }, (_, i) => i).sort(
    (a, b) => hash(round * cells + a, 5) - hash(round * cells + b, 5),
  );
  const cell = order[n % cells];
  return [
    (((cell % columns) + 0.5 + (hash(n, 3) - 0.5) * 0.7) / columns) * 2 - 1,
    ((Math.floor(cell / columns) + 0.5 + (hash(n, 4) - 0.5) * 0.7) / rows) * 2 - 1,
  ];
}

export function animateField(root, { prints, series, onOpen, onClosed, onTurn }) {
  const canvas = root.querySelector("canvas[data-field]");
  const ring = root.querySelector("canvas[data-ring]");
  const view = canvas.parentElement;
  const stage = createStage(canvas, FRAGMENT);
  if (!stage) return null;
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const photos = prints.map((print, index) => {
    const ratio = print.width / print.height;
    return { print, index, w: SIZE * Math.sqrt(ratio), h: SIZE / Math.sqrt(ratio), picture: null, here: 0, x: 0, y: 0, away: 9, blur: 0 };
  });
  const title = { picture: null };
  const tints = series.map(({ tint }) => [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16) / 255));
  const tint = [...tints[0]];

  let aspect = 1;
  const travel = () => photos.length - 1 + (FIRST - 0.8) / STEP;
  const scrollTop = () => root.getBoundingClientRect().top + scrollY;
  const scrollFor = (index) => scrollTop() + clamp(index + LAG, 0, travel()) * PER_PHOTO;
  const arrange = () => {
    stage.resize(1.75);
    aspect = stage.width / stage.height;
    const tall = aspect < 0.9;
    const [columns, rows] = tall ? [3, 4] : [4, 3];
    // On a phone the photos are measured by the width of the screen
    const scale = tall ? Math.max(0.62, aspect * 1.35) : 1;
    for (const photo of photos) {
      const ratio = photo.print.width / photo.print.height;
      photo.w = SIZE * scale * (Math.sqrt(ratio) + 2 * BORDER);
      photo.h = SIZE * scale * (1 / Math.sqrt(ratio) + 2 * BORDER);
      photo.border = [(SIZE * scale * BORDER) / photo.w, (SIZE * scale * BORDER) / photo.h];
      const [x, y] = scatter(photo.index, columns, rows);
      photo.x = x * aspect * 0.78;
      photo.y = y * 0.6 + 0.03;
    }
    root.style.height = `${travel() * PER_PHOTO + stage.height}px`;
    drawn = "";
  };

  // ---- State
  let moved = reduced ? 0 : -7;
  let opened = -1;
  let closing = false;
  let expected = 0;
  let flight = 0; // 0 in the field, 1 in your hand
  let side = 0; // 0 the photo, 1 its back
  let turned = 0;
  let rested = 0;
  let card = null;
  let defocus = 0;
  let dialed = 0; // the photo the ring points at: the open one, or the nearest in focus
  let hovered = -1;
  let drawn = "";
  let loaded = 0;
  const drift = { x: 0, y: 0 };

  /** Where a photo is on the screen, px from the middle of the window. */
  const seen = (photo) => {
    const scale = (LENS / photo.away) * stage.height;
    return { x: photo.x * scale + drift.x, y: -photo.y * scale + drift.y, w: photo.w * scale, h: photo.h * scale };
  };
  const handSize = ({ width, height }) => {
    const roomX = stage.width * (aspect < 0.9 ? 0.88 : 0.72);
    // On a phone, between the header and the buttons
    const roomY = aspect < 0.9 ? stage.height - 268 : stage.height * (stage.width > 1000 ? 0.7 : 0.6);
    const scale = Math.min(roomX / width, roomY / height, Math.max(1.5, 420 / width));
    const border = Math.round(Math.sqrt(width * height) * scale * BORDER);
    return [Math.round(width * scale) + 2 * border, Math.round(height * scale) + 2 * border, border];
  };

  function open(index, element) {
    const first = opened < 0;
    opened = index;
    card = element;
    closing = false;
    flight = reduced ? 1 : 0;
    side = turned = reduced ? 1 : 0;
    rested = 0;
    const [w, h, border] = handSize(photos[index].print);
    card.style.setProperty("--border", `${border}px`);
    card.style.setProperty("--grain", `url("${GRAIN}")`);
    card.style.width = `${w}px`;
    card.style.height = `${h}px`;
    // Coming from another print, or from the list: bring its place in the field into focus
    const { away } = photos[index];
    expected = scrollY;
    if (!first || away < 0.35 || away > FAR * 0.8) {
      expected = Math.round(scrollFor(index));
      scrollTo({ top: expected, behavior: "instant" });
      moved = clamp((expected - scrollTop()) / PER_PHOTO, 0, travel());
      place();
    }
    fly();
    onTurn(side === 1);
  }
  function close() {
    if (opened < 0 || closing) return;
    closing = true;
    if (reduced) flight = 0;
  }
  function turn() {
    if (opened < 0 || closing) return;
    rested = 9;
    side = 1 - side;
    if (reduced) turned = side;
    onTurn(side === 1);
  }

  /** The open print, between its place in the field and your hand. */
  function fly() {
    const photo = photos[opened];
    const t = ease(clamp(flight));
    const start = seen(photo);
    const scale = mix(start.w / card.offsetWidth, 1, t);
    const lift = Math.sin(turned * Math.PI);
    const angle = turned * 180 + (1 - t) * Math.sin(t * Math.PI) * 30;
    const lean = pointer.inside && !reduced ? t * (1 - lift) : 0;
    card.style.transform =
      `translate(-50%, -50%) translate(${mix(start.x, 0, t)}px, ${mix(start.y, aspect < 0.9 ? -8 : -stage.height * (stage.width > 1000 ? 0.05 : 0.08), t)}px) ` +
      `scale(${scale * (1 + lift * 0.05)}) rotateX(${-pointer.y * 3 * lean}deg) rotateY(${angle + pointer.x * 4 * lean}deg)`;
    card.style.filter = t < 0.6 && photo.blur > 0.001 ? `blur(${photo.blur * card.offsetWidth * (1 - t / 0.6)}px)` : "";
    card.style.setProperty("--gleam", lift.toFixed(3));
    card.style.setProperty("--light", `${(50 - pointer.x * 30 * lean).toFixed(1)}%`);
    card.style.visibility = "visible";
  }

  const pointer = run(view, { signal, frame, resize: arrange });

  const onTitle = () => 1 - smooth(0.5, 3.5, moved);
  function place() {
    for (const photo of photos) {
      photo.away = FIRST + (photo.index - moved) * STEP;
      const soft = Math.max(smooth(FOCUS[1], FAR, photo.away), 1 - smooth(0.15, FOCUS[0], photo.away));
      // At the top of the page the lens is still on the title
      photo.blur = Math.max(soft * BLUR, 0.035 * onTitle());
    }
  }
  const under = (px, py) => {
    const x = px - stage.width / 2;
    const y = py - stage.height / 2;
    for (const photo of photos) {
      if (photo.away < 0.34 || photo.away > FAR * 0.9 || !photo.picture) continue;
      const box = seen(photo);
      if (Math.abs(x - box.x) < box.w / 2 && Math.abs(y - box.y) < box.h / 2) return photo.index;
    }
    return -1;
  };

  view.addEventListener(
    "click",
    (event) => {
      if (event.target !== canvas) return;
      if (opened >= 0) return close();
      const box = canvas.getBoundingClientRect();
      const index = under(event.clientX - box.left, event.clientY - box.top);
      if (index >= 0) onOpen(index);
    },
    { signal },
  );
  addEventListener(
    "scroll",
    () => {
      if (opened >= 0 && Math.abs(scrollY - expected) > 24) close();
    },
    { signal, passive: true },
  );

  function frame(dt) {
    const goal = clamp((scrollY - scrollTop()) / PER_PHOTO, 0, travel());
    moved = reduced ? goal : approach(moved, goal, moved < -0.05 ? 2 : 6, dt);
    const inside = pointer.inside && !reduced;
    drift.x = approach(drift.x, inside ? -pointer.x * stage.width * 0.02 : 0, 4, dt);
    drift.y = approach(drift.y, inside ? -pointer.y * stage.height * 0.02 : 0, 4, dt);
    place();

    if (opened >= 0) {
      if (!closing) {
        flight = Math.min(1, flight + dt / 0.95);
        // Once it is in your hand and you have seen it, it turns over
        if (flight === 1 && rested < 1) {
          rested += dt / 0.55;
          if (rested >= 1 && side === 0) turn();
        }
      } else {
        flight = Math.max(0, flight - dt / 0.7);
        side = 0;
      }
      turned = approachStep(turned, side, dt / (closing ? 0.5 : 0.85));
      fly();
      if (closing && flight === 0) {
        opened = -1;
        closing = false;
        onClosed();
      }
    }
    defocus = approach(defocus, opened >= 0 && !closing ? 1 : 0, 4.5, dt);
    const pointed = opened >= 0 && !closing ? opened + 0.01 : Math.max(0, moved - LAG);
    dialed = reduced ? pointed : approach(dialed, pointed, 9, dt);
    hovered = pointer.inside && opened < 0 ? under(pointer.px, pointer.py) : -1;
    canvas.style.cursor = hovered >= 0 ? "pointer" : "";
    for (const photo of photos) {
      const goal = photo.picture && photo.index !== opened ? 1 : 0;
      photo.here = photo.index === opened ? 0 : approach(photo.here, goal, photo.wasOpen ? 40 : 4, dt);
      photo.wasOpen = photo.index === opened;
      if (photo.picture === null && photo.away < FAR + 1) load(photo);
    }

    const at = dial();
    const k = Math.floor(at);
    const next = tints[Math.min(tints.length - 1, k + 1)];
    for (let i = 0; i < 3; i++) tint[i] = mix(tints[Math.min(k, tints.length - 1)][i], next[i], smooth(0.35, 1, at - k));

    const state = [moved,
      dialed, drift.x, drift.y, defocus, hovered, loaded, stage.width, stage.height, focused]
      .concat(photos.map((photo) => photo.here))
      .map((value) => value.toFixed(3))
      .join();
    if (state === drawn) return;
    drawn = state;
    render();
    engrave();
  }
  const approachStep = (value, goal, step) => (value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step));

  let focused = -1;
  let loading = 0;
  function load(photo) {
    if (loading > 5) return;
    loading++;
    photo.picture = false; // asked for
    stage.load(photo.print.small).then((picture) => {
      loading--;
      loaded++;
      photo.picture = picture ?? undefined;
    });
  }

  function render() {
    const across = 1 / (0.5 * aspect * (1 / LENS));
    stage.begin([0, 0, 0], {
      uEye: [0, 0, 0],
      uTurn: [1, 0],
      uLens: [across, 2 * LENS],
    });
    stage.draw([0, 0, -LENS], [aspect, 0, 0], [0, 1, 0], { uKind: 1, uTint: tint, uLight: mix(1, 0.6, defocus) });
    const drawAt = (item, picture, alpha, light) => {
      const soft = Math.min(0.14, item.blur + defocus * 0.05);
      const radius = [(soft * SIZE) / item.w, (soft * SIZE) / item.h];
      const px = (soft * SIZE * LENS * stage.height) / item.away;
      // The field sways against the pointer by the same number of pixels at every depth
      const sway = item.away / (LENS * stage.height);
      if (item.border) {
        // Its shadow, softer the further out of focus
        const wide = 0.05 + soft * SIZE;
        const size = [item.w + 2 * wide, item.h + 2 * wide];
        stage.draw(
          [item.x + drift.x * sway, item.y - drift.y * sway - 0.02, -item.away],
          [size[0], 0, 0],
          [0, size[1], 0],
          { uKind: 2, uRadius: [(2 * wide) / size[0], (2 * wide) / size[1]], uAlpha: alpha * 0.5 },
        );
      }
      stage.draw(
        [item.x + drift.x * sway, item.y - drift.y * sway, -item.away],
        [item.w * (1 + 2 * radius[0]), 0, 0],
        [0, item.h * (1 + 2 * radius[1]), 0],
        { uKind: 0, uSize: [item.w, item.h], uSheen: 2 - item.away * 1.3 + drift.x * 0.02, uBorder: item.border ?? [0, 0], uRadius: radius, uBias: Math.log2(Math.max(1, px * 0.6)), uAlpha: alpha, uLight: light },
        picture,
      );
    };
    for (let i = photos.length - 1; i >= 0; i--) {
      const photo = photos[i];
      if (photo.away > FAR || photo.away < 0.2 || !photo.picture) continue;
      const alpha = photo.here * (1 - smooth(FAR * 0.78, FAR, photo.away)) * smooth(0.28, 0.75, photo.away);
      const lit = hovered < 0 || hovered === i ? 1 : 0.72;
      if (alpha > 0.002) drawAt(photo, photo.picture, alpha, mix(lit * (1 - 0.4 * onTitle()), 0.32, defocus));
      if (focused === i) hovered = i;
    }
    // The title hangs in the field too, and passes you like everything else
    const away = 0.95 - moved * STEP * 0.55;
    if (title.picture && away > 0.15) {
      const w = Math.min(0.8, aspect * 0.8);
      const soft = 1 - smooth(0.2, 0.75, away);
      drawAt({ x: 0, y: 0, w, h: w * 0.2, away, blur: soft * 0.07 }, title.picture, smooth(0.15, 0.5, away), 1 - defocus * 0.7);
    }
  }

  // ---- The film edge: the names of the series along the foot of the view, sliding as you scroll
  const pen = ring.getContext("2d");
  const APART = 150; // px between two names
  const starts = series.map((entry) => entry.start);
  /** Which series is at the mark, with the way between two of them as a fraction. */
  const dial = () => {
    const at = dialed;
    let k = 0;
    while (k < starts.length - 1 && starts[k + 1] <= at) k++;
    const next = starts[k + 1] ?? photos.length;
    return k + clamp((at - starts[k]) / (next - starts[k]));
  };
  const engraved = document.fonts.load('16px "Cutive Mono"').catch(() => {});
  engraved.then(() => (drawn = ""));
  function engrave() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = ring.clientWidth;
    const height = ring.clientHeight;
    if (ring.width !== Math.round(width * ratio)) {
      ring.width = Math.round(width * ratio);
      ring.height = Math.round(height * ratio);
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, width, height);
    const middle = width / 2;
    pen.fillStyle = "#0b0705";
    pen.fillRect(0, 0, width, height);
    const position = dial();
    pen.textAlign = "center";
    pen.font = '16px "Cutive Mono", monospace';
    pen.lineWidth = 0.4;
    series.forEach(({ name }, k) => {
      const x = middle + (k - position) * APART;
      const near = clamp(1.4 - Math.abs(k - position) * 1.4);
      pen.globalAlpha = 0.6 + 0.4 * near;
      pen.fillStyle = pen.strokeStyle = near > 0.4 ? "#ffb06a" : "#d98a4c";
      pen.fillText(name.toUpperCase(), x, 27);
      pen.strokeText(name.toUpperCase(), x, 27);
      // Frame marks between the names
      pen.globalAlpha = 0.5;
      for (let mark = 1; mark < 4; mark++) pen.fillRect(x + (mark / 4) * APART - 0.5, height - 6, 1, 6);
    });
    pen.globalAlpha = 1;
    pen.fillStyle = "#ffb06a";
    pen.fillRect(middle - 1, 0, 2, 9);
    ring.setAttribute("aria-valuenow", String(Math.min(series.length, Math.floor(position + 0.001) + 1)));
    ring.setAttribute("aria-valuetext", series[Math.min(series.length - 1, Math.floor(position + 0.001))].name);
  }
  // Turn the ring by dragging, or press a name to go there
  const goTo = (k) => scrollTo({ top: scrollFor(starts[clamp(k, 0, starts.length - 1)]) + 1, behavior: reduced ? "instant" : "smooth" });
  let grip = null;
  ring.addEventListener(
    "pointerdown",
    (event) => {
      grip = { x: event.clientX, scroll: scrollY, dragged: false };
      ring.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  ring.addEventListener(
    "pointermove",
    (event) => {
      if (!grip) return;
      const by = event.clientX - grip.x;
      if (Math.abs(by) > 4) grip.dragged = true;
      const perName = (photos.length / series.length) * PER_PHOTO;
      if (grip.dragged)
        scrollTo({ top: clamp(grip.scroll - (by / APART) * perName, scrollTop(), scrollTop() + travel() * PER_PHOTO), behavior: "instant" });
    },
    { signal },
  );
  ring.addEventListener(
    "pointerup",
    (event) => {
      if (grip && !grip.dragged) {
        const box = ring.getBoundingClientRect();
        goTo(Math.round(dial() + (event.clientX - box.left - box.width / 2) / APART));
      }
      grip = null;
    },
    { signal },
  );
  ring.addEventListener("pointercancel", () => (grip = null), { signal });
  ring.addEventListener(
    "keydown",
    (event) => {
      const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (!by) return;
      event.preventDefault();
      goTo(by > 0 ? Math.floor(dial() + 0.01) + 1 : Math.ceil(dial() - 0.01) - 1);
    },
    { signal },
  );

  stage
    .words([{ text: "Photography", font: '154px "Cutive Mono"', x: 5, y: 145 }], 1040, 208)
    .then((picture) => ((title.picture = picture), loaded++));
  stage.load(GRAIN).then((picture) => picture && (stage.keep(picture, "uGrain"), loaded++));
  let onLost = null;
  canvas.addEventListener("webglcontextlost", () => !signal.aborted && onLost?.(), { signal });

  return {
    open,
    close,
    turn,
    focus(index) {
      focused = index;
      if (index >= 0 && opened < 0) scrollTo({ top: scrollFor(index), behavior: "instant" });
      drawn = "";
    },
    onLost: (then) => (onLost = then),
    destroy() {
      controller.abort();
      stage.destroy();
    },
  };
}
