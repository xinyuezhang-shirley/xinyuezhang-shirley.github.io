/*
 * Everything that breaks into squares on the poetry page. Each square is one pixel of a
 * tiny canvas that CSS stretches over a photo or a poem, so a frame costs almost nothing.
 */
import { calm } from "./typing";

/** One square is the same size everywhere on the page. */
export const square = () => Math.max(17, Math.min(34, innerWidth / 48));

type Rgb = [number, number, number];

const readColor = (element: Element, property: string): Rgb => {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  probe.fillStyle = getComputedStyle(element).getPropertyValue(property).trim() || "#fff";
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
};

class Grid {
  columns = 1;
  rows = 1;
  chance = new Float32Array(1);
  context: CanvasRenderingContext2D;
  image!: ImageData;
  constructor(public canvas: HTMLCanvasElement) {
    this.context = canvas.getContext("2d")!;
    this.fit();
  }
  /** Returns whether the number of squares changed. */
  fit() {
    const { offsetWidth: width, offsetHeight: height } = this.canvas;
    const columns = Math.max(1, Math.round(width / square()));
    const rows = Math.max(1, Math.round((columns * height) / (width || 1)));
    if (this.image && columns === this.columns && rows === this.rows) return false;
    this.columns = this.canvas.width = columns;
    this.rows = this.canvas.height = rows;
    this.chance = Float32Array.from({ length: columns * rows }, () => Math.random());
    this.image = this.context.createImageData(columns, rows);
    return true;
  }
  paint(at: number, [r, g, b]: Rgb, opacity = 255) {
    this.image.data.set([r, g, b, opacity], at * 4);
  }
  clear(at: number) {
    this.image.data[at * 4 + 3] = 0;
  }
  show() {
    this.context.putImageData(this.image, 0, 0);
  }
  /** Pointer position in squares */
  locate(event: { clientX: number; clientY: number }) {
    const box = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * this.columns,
      y: ((event.clientY - box.top) / box.height) * this.rows,
    };
  }
  around(x: number, y: number, radius: number, visit: (at: number, near: number) => void) {
    for (let row = Math.floor(y - radius); row <= y + radius; row++)
      for (let column = Math.floor(x - radius); column <= x + radius; column++) {
        if (row < 0 || column < 0 || row >= this.rows || column >= this.columns) continue;
        const near = 1 - Math.hypot(column + 0.5 - x, row + 0.5 - y) / radius;
        if (near > 0) visit(row * this.columns + column, near);
      }
  }
}

/** The photo shrunk to one color per square, cropped the way `object-fit: cover` crops it. */
function mosaic(photo: HTMLImageElement, grid: Grid) {
  const small = document.createElement("canvas");
  small.width = grid.columns;
  small.height = grid.rows;
  const context = small.getContext("2d", { willReadFrequently: true })!;
  const { naturalWidth: w, naturalHeight: h } = photo;
  const scale = Math.max(grid.columns / w, grid.rows / h);
  const [cutW, cutH] = [grid.columns / scale, grid.rows / scale];
  const [px, py] = getComputedStyle(photo)
    .objectPosition.split(" ")
    .map((part) => parseFloat(part) / 100);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    photo,
    (w - cutW) * px,
    (h - cutH) * py,
    cutW,
    cutH,
    0,
    0,
    grid.columns,
    grid.rows,
  );
  return context.getImageData(0, 0, grid.columns, grid.rows).data;
}

export interface Photo {
  stop(): void;
  /** Second photo only: how much of it shows, 0 to 1 */
  mix(amount: number): void;
  /** Second photo only: deal the squares again */
  shatter(): void;
  /** `gaze` only: the whole photo clears for a moment */
  open(): void;
}

/**
 * A photo arrives from black squares, top to bottom, and goes back to squares where it is
 * touched. `gaze` keeps it in squares except where you look. With a `second` photo the
 * squares can swap between the two.
 */
export function animatePhoto(
  frame: HTMLElement,
  { gaze = false, quick = false }: { gaze?: boolean; quick?: boolean } = {},
): Photo {
  const photo = frame.querySelector("img")!;
  const second = frame.querySelector<HTMLImageElement>("img + img");
  const layer = frame.querySelector<HTMLCanvasElement>(".zine-photo__second");
  const grid = new Grid(frame.querySelector<HTMLCanvasElement>(".zine-photo__squares")!);
  const controller = new AbortController();
  const { signal } = controller;
  const still = calm();
  const paper = readColor(frame, "--paper");
  const LENGTH = quick ? 620 : 1500;

  let colors: Uint8ClampedArray | null = null;
  let heat = new Float32Array(grid.chance.length);
  let arrived = still ? 1 : 0;
  let seen = false;
  let before = 0;
  let request = 0;
  let onScreen = false;
  let amount = 0;
  let isSecond = new Uint8Array(grid.chance.length);
  const look = { x: 0, y: 0, radius: 0, held: 0, opened: 0 };

  const drawSecond = (at: number) => {
    if (!layer || !second) return;
    const context = layer.getContext("2d")!;
    const [w, h] = [layer.width / grid.columns, layer.height / grid.rows];
    const [x, y] = [(at % grid.columns) * w, Math.floor(at / grid.columns) * h];
    context.clearRect(x, y, w, h);
    if (isSecond[at]) context.drawImage(second, x, y, w, h, x, y, w, h);
  };
  const setSquare = (at: number, on: boolean) => {
    if (!!isSecond[at] === on) return;
    isSecond[at] = on ? 1 : 0;
    drawSecond(at);
    if (!still) heat[at] = Math.max(heat[at], 1.15);
  };
  const applyMix = () => {
    if (!second) return;
    for (let at = 0; at < grid.chance.length; at++) setSquare(at, grid.chance[at] < amount);
    wake();
  };

  const draw = (now: number) => {
    request = 0;
    if (!colors) return;
    const step = Math.min(60, now - (before || now));
    before = now;
    if (seen && arrived < 1) arrived = Math.min(1, arrived + step / LENGTH);
    let moving = arrived < 1 && seen;

    if (gaze && !still) {
      moving = true;
      // Left alone, the clear patch wanders like an eye
      if (now - look.held > 2600) {
        const [cx, cy] = [grid.columns * 0.66, grid.rows * 0.42];
        look.x += (cx + Math.sin(now / 1900) * grid.columns * 0.2 - look.x) * 0.03;
        look.y += (cy + Math.cos(now / 1400) * grid.rows * 0.24 - look.y) * 0.03;
      }
      const goal = now < look.opened ? grid.columns * 1.3 : 4.6;
      look.radius += (goal - look.radius) * 0.06;
    }

    for (let at = 0; at < heat.length; at++) {
      const chance = grid.chance[at];
      const color: Rgb = [colors[at * 4], colors[at * 4 + 1], colors[at * 4 + 2]];
      if (heat[at] > 0) {
        heat[at] = Math.max(0, heat[at] - step / 620);
        moving = true;
      }
      const row = Math.floor(at / grid.columns) / grid.rows;
      const age = arrived * 1.45 - row * 0.8 - chance * 0.3;
      if (arrived < 1 && age < 0) {
        // Square by square the paper gives way to black
        if (age < -0.12) grid.paint(at, paper);
        else grid.paint(at, chance > 0.7 ? color : [0, 0, 0]);
      } else if (arrived < 1 && age < 0.12) grid.paint(at, [0, 0, 0]);
      else if (arrived < 1 && age < 0.24) grid.paint(at, color);
      else if (heat[at] > 1) grid.paint(at, [0, 0, 0]);
      else if (heat[at] > chance * 0.7) grid.paint(at, color);
      else if (gaze && !still) {
        const away = Math.hypot(
          (at % grid.columns) + 0.5 - look.x,
          Math.floor(at / grid.columns) + 0.5 - look.y,
        );
        if (away > look.radius * (0.75 + chance * 0.4)) grid.paint(at, color);
        else grid.clear(at);
      } else grid.clear(at);
    }
    grid.show();
    if (moving && onScreen) wake();
    else before = 0;
  };
  const wake = () => {
    if (!request) request = requestAnimationFrame(draw);
  };

  const ready = () => {
    if (signal.aborted || !photo.naturalWidth) return;
    colors = mosaic(photo, grid);
    if (layer && second?.naturalWidth) {
      layer.width = second.naturalWidth;
      layer.height = second.naturalHeight;
      isSecond.forEach((_, at) => drawSecond(at));
    }
    frame.classList.add("is-ready");
    wake();
  };
  const load = (image: HTMLImageElement) =>
    image.complete ? ready() : image.addEventListener("load", ready, { once: true, signal });
  load(photo);
  if (second) load(second);

  const watcher = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (entry.intersectionRatio > 0.12) seen = true;
      if (onScreen) wake();
    },
    { threshold: [0, 0.13] },
  );
  watcher.observe(frame);

  const sizes = new ResizeObserver(() => {
    if (!grid.fit()) return;
    heat = new Float32Array(grid.chance.length);
    isSecond = new Uint8Array(grid.chance.length);
    if (second) grid.chance.forEach((chance, at) => (isSecond[at] = chance < amount ? 1 : 0));
    ready();
  });
  sizes.observe(frame);

  const touch = (event: PointerEvent) => {
    const { x, y } = grid.locate(event);
    if (gaze) {
      look.x += (x - look.x) * 0.35;
      look.y += (y - look.y) * 0.35;
      look.held = performance.now();
    } else
      grid.around(x, y, 2.6, (at, near) => {
        if (near * 1.5 > grid.chance[at]) heat[at] = Math.max(heat[at], 0.55 + near * 0.45);
      });
    wake();
  };
  if (!still) {
    // You can look into `gaze` from anywhere on its sheet. A tap on a phone never moves.
    const area: HTMLElement = (gaze && frame.closest("section")) || frame;
    area.addEventListener("pointermove", touch, { signal, passive: true });
    area.addEventListener("pointerdown", touch, { signal, passive: true });
  }

  return {
    stop() {
      controller.abort();
      watcher.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(request);
    },
    mix(next) {
      if (Math.abs(next - amount) < 0.004) return;
      amount = next;
      applyMix();
    },
    shatter() {
      grid.chance = grid.chance.map(() => Math.random());
      amount = 0.35 + Math.random() * 0.3;
      applyMix();
    },
    open() {
      look.opened = performance.now() + 2800;
      wake();
    },
  };
}

/** The next sheet of paper eats into the one above it, square by square, as you scroll. */
export function animateEdge(canvas: HTMLCanvasElement) {
  const grid = new Grid(canvas);
  const paper = readColor(canvas, "--paper");
  let last = -1;
  const draw = () => {
    const resized = grid.fit();
    const { bottom } = canvas.getBoundingClientRect();
    const risen = calm() ? 1 : Math.max(0, Math.min(1, (innerHeight * 1.12 - bottom) / innerHeight));
    const step = Math.round(risen * 60);
    if (step === last && !resized) return;
    last = step;
    for (let at = 0; at < grid.chance.length; at++) {
      const height = 1 - (Math.floor(at / grid.columns) + 1) / (grid.rows + 1);
      if (grid.chance[at] < risen * 1.25 - height * 1.15) grid.paint(at, paper);
      else grid.clear(at);
    }
    grid.show();
  };
  draw();
  addEventListener("scroll", draw, { passive: true });
  addEventListener("resize", draw);
  return () => {
    removeEventListener("scroll", draw);
    removeEventListener("resize", draw);
  };
}

/** A block of stone over a poem. Scrolling chips it away, and so does the pointer. */
export function animateStone(canvas: HTMLCanvasElement, block: HTMLElement) {
  if (calm()) return { stop() {}, free() {} };
  const grid = new Grid(canvas);
  const [r, g, b] = readColor(canvas, "--stone");
  let left = new Uint8Array(grid.chance.length).fill(1);
  const shades = Float32Array.from({ length: 997 }, () => 0.82 + Math.random() * 0.22);
  let freed = 0;
  let request = 0;
  const controller = new AbortController();
  const { signal } = controller;
  const draw = () => {
    request = 0;
    if (grid.fit()) left = new Uint8Array(grid.chance.length).fill(1);
    const box = canvas.getBoundingClientRect();
    const line = ((innerHeight * 0.64 - box.top) / box.height) * grid.rows;
    if (freed) freed += 0.9;
    for (let at = 0; at < left.length; at++) {
      const row = Math.floor(at / grid.columns);
      if (freed ? row + grid.chance[at] * 6 < freed : row + grid.chance[at] * 4 < line)
        left[at] = 0;
      const light = shades[at % shades.length];
      if (left[at]) grid.paint(at, [r * light, g * light, b * light]);
      else grid.clear(at);
    }
    grid.show();
    if (freed && freed < grid.rows + 7) wake();
  };
  const wake = () => {
    if (!request) request = requestAnimationFrame(draw);
  };
  draw();
  addEventListener("scroll", wake, { passive: true, signal });
  addEventListener("resize", wake, { signal });
  const chip = (event: PointerEvent) => {
    const { x, y } = grid.locate(event);
    grid.around(x, y, 2.4, (at, near) => {
      if (near * 1.6 > grid.chance[at]) left[at] = 0;
    });
    wake();
  };
  // A tap on a phone never moves
  block.addEventListener("pointermove", chip, { signal, passive: true });
  block.addEventListener("pointerdown", chip, { signal, passive: true });
  return {
    stop() {
      controller.abort();
      cancelAnimationFrame(request);
    },
    /** Set the stone again, then let all of it go. */
    free() {
      left.fill(1);
      const start = canvas.getBoundingClientRect();
      freed = Math.max(0.01, (-start.top / start.height) * grid.rows);
      wake();
    },
  };
}
