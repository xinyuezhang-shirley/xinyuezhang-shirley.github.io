import { clamp } from "@/work/depth/stage";

type Point = { x: number; y: number };

export function inspect(field: HTMLElement, onScale: (value: number) => void) {
  const image = field.querySelector<HTMLElement>(".familiar-image")!;
  const pointers = new Map<number, Point>();
  const controller = new AbortController();
  const { signal } = controller;
  const offset = { x: 0, y: 0 };
  let scale = 1;
  let tap: Point | undefined;

  function paint() {
    const limit = (size: number, area: number) => Math.max(0, (size * scale - area) / 2);
    const horizontal = limit(image.offsetWidth, field.clientWidth);
    const vertical = limit(image.offsetHeight, field.clientHeight);
    offset.x = clamp(offset.x, -horizontal, horizontal);
    offset.y = clamp(offset.y, -vertical, vertical);
    image.style.transform = `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`;
  }

  function move(dx: number, dy: number) {
    offset.x += dx;
    offset.y += dy;
    paint();
  }

  function change(factor: number, anchor?: Point) {
    const next = clamp(scale * factor, 1, 8);
    const ratio = next / scale;
    const box = field.getBoundingClientRect();
    const point = anchor ?? { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const left = point.x - box.left - box.width / 2;
    const top = point.y - box.top - box.height / 2;
    scale = next;
    offset.x = left + (offset.x - left) * ratio;
    offset.y = top + (offset.y - top) * ratio;
    onScale(scale);
    paint();
  }

  const reset = () => change(0);
  const point = (event: PointerEvent | WheelEvent) => ({ x: event.clientX, y: event.clientY });
  const distance = (first: Point, second: Point) =>
    Math.hypot(first.x - second.x, first.y - second.y);
  function gesture() {
    const [first, second] = pointers.values();
    if (!second) return { center: first, span: 1 };
    return {
      center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
      span: Math.max(distance(first, second), 1),
    };
  }

  field.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || pointers.size === 2) return;
      field.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, point(event));
      tap = pointers.size === 1 && image.contains(event.target as Node) ? point(event) : undefined;
    },
    { signal },
  );
  field.addEventListener(
    "pointermove",
    (event) => {
      if (!pointers.has(event.pointerId)) return;
      const before = gesture();
      pointers.set(event.pointerId, point(event));
      const after = gesture();
      if (tap && distance(tap, after.center) > 5) tap = undefined;
      if (pointers.size === 2) change(after.span / before.span, before.center);
      move(after.center.x - before.center.x, after.center.y - before.center.y);
    },
    { signal },
  );
  field.addEventListener(
    "pointerup",
    (event) => {
      if (!pointers.delete(event.pointerId)) return;
      if (tap) change(scale > 1 ? 0 : 2.5, tap);
      tap = undefined;
    },
    { signal },
  );
  field.addEventListener(
    "lostpointercapture",
    (event) => {
      if (pointers.delete(event.pointerId)) tap = undefined;
    },
    { signal },
  );
  field.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      change(Math.exp(-event.deltaY * (event.ctrlKey ? 0.012 : 0.002)), point(event));
    },
    { passive: false, signal },
  );
  const resize = new ResizeObserver(paint);
  resize.observe(field);
  reset();
  return {
    reset,
    change,
    move,
    destroy() {
      controller.abort();
      resize.disconnect();
    },
  };
}
