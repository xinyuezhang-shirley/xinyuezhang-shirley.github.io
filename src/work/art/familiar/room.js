import { approach, clamp, createStage, run, smooth } from "@/work/depth/stage";
import { exhibitions, starts, roomAt, project, route } from "./scene";
import { material } from "./material";
import { drawGallery } from "./gallery";

export function walk(root, start, onChange, fallback) {
  const view = root.querySelector(".familiar-view");
  const shell = root.closest(".familiar");
  const canvas = view.querySelector("canvas");
  const stage = createStage(canvas, material);
  if (!stage) return null;
  const controller = new AbortController();
  const { signal } = controller;
  const buttons = [...view.querySelectorAll(".familiar-print")];
  const last = buttons.length - 1;
  let camera;
  const textures = new Map();
  let roomId = -1;
  function prepare(index) {
    if (!exhibitions[index] || textures.has(index)) return;
    textures.set(index, null);
    Promise.all(exhibitions[index].pieces.map((piece) => stage.load(piece.small))).then(
      (loaded) => {
        if (signal.aborted) return;
        if (loaded.some((texture) => !texture)) return fallback();
        textures.set(index, loaded);
        previous = null;
        draw();
      },
    );
  }
  let stride;
  let progress;
  let active = -1;
  let speed = 0;
  let skipTarget;
  let quietTime = 0;
  let overlay;
  let previous;
  const goal = () => clamp(-root.getBoundingClientRect().top / stride, 0, last);

  function resize() {
    stage.resize(1.6);
    const aspect = stage.width / stage.height;
    camera = exhibitions.map((room) => route(room, aspect, aspect <= 1.26 || stage.width <= 740));
    stride = Math.round(clamp(stage.height * 1.26, 650, 1170));
    root.style.height = `${stage.height + last * stride}px`;
    go(progress ?? start);
    progress = goal();
    speed = 0;
    skipTarget = undefined;
    overlay?.remove();
    previous = null;
    draw();
  }

  function draw() {
    if (previous === progress) return;
    const current = Math.round(progress);
    const index = roomAt(current);
    const first = starts[index];
    const room = exhibitions[index];
    const entering = starts.includes(Math.ceil(progress)) && progress % 1 !== 0;
    const from = entering ? roomAt(Math.floor(progress)) : index;
    const to = entering ? from + 1 : from;
    prepare(from);
    prepare(to);
    if (!textures.get(from) || !textures.get(to)) return;
    previous = progress;
    if (roomId !== index) {
      roomId = index;
      for (const [key, loaded] of textures) {
        if (loaded && Math.abs(key - index) > 1) {
          loaded.forEach((texture) => stage.gl.deleteTexture(texture));
          textures.delete(key);
        }
      }
    }
    if (current === first && index > 0) prepare(index - 1);
    if (current === first + room.pieces.length - 1) prepare(index + 1);
    if (active !== current) {
      active = current;
      onChange(current);
    }
    const cross = entering ? smooth(0.08, 0.92, progress % 1) : 0;
    const eye = camera[from](
      Math.min(progress - starts[from], exhibitions[from].pieces.length - 1),
    );
    if (entering) eye.lens *= 1 + cross * 0.12;
    if (cross < 1) drawGallery(stage, exhibitions[from], eye, textures.get(from));
    let viewpoint = eye;
    if (cross > 0) {
      const next = camera[to](0);
      const entry = exhibitions[to].frames[0];
      const arrival = smooth(0.24, 1, cross);
      next.x = entry.x + (next.x - entry.x) * arrival;
      next.lens *= 1 + (1 - arrival) * 0.35;
      drawGallery(stage, exhibitions[to], next, textures.get(to), cross);
      if (index === to) viewpoint = next;
    }
    const intro = entering ? smooth(0.68, 1, cross) : 1 - smooth(0.015, 0.19, progress - first);
    view.style.setProperty("--intro", String(intro));
    view.style.setProperty("--caption", String(smooth(0.01, 0.36, Math.abs(cross - 0.5))));
    for (const [position, element] of buttons.entries()) {
      const frame = room.frames[position - first];
      const box =
        frame &&
        (!entering || cross === 0 || cross === 1) &&
        project(frame, room.plan.walls, viewpoint, stage.width / stage.height);
      element.hidden = !box;
      if (!box) continue;
      element.style.zIndex = String(Math.round(1000 - box.distance * 20));
      element.style.width = box.width * 100 + "%";
      element.style.height = box.height * 100 + "%";
      element.style.left = box.left * 100 + "%";
      element.style.top = box.top * 100 + "%";
      element.style.clipPath = box.clip;
    }
  }

  function skip(target, delta) {
    speed = 0;
    quietTime =
      skipTarget !== undefined && Math.abs(target - skipTarget) < 0.04 ? quietTime + delta : 0;
    skipTarget = target;
    const from = roomAt(Math.floor(target));
    const to = roomAt(Math.ceil(target));
    prepare(from);
    prepare(to);
    if (quietTime < 0.08 || !textures.get(from) || !textures.get(to)) return;
    skipTarget = undefined;
    overlay?.remove();
    const still = document.createElement("canvas");
    still.width = canvas.width;
    still.height = canvas.height;
    still.setAttribute("aria-hidden", "true");
    still.className = "familiar-dissolve";
    previous = null;
    draw();
    still.getContext("2d")?.drawImage(canvas, 0, 0);
    canvas.after(still);
    overlay = still;
    progress = target;
    draw();
    const dissolve = still.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 340,
      easing: "ease-in-out",
    });
    dissolve.onfinish = () => {
      still.remove();
      if (overlay === still) overlay = undefined;
    };
  }

  function frame(delta) {
    if (!camera || delta <= 0 || shell.querySelector("dialog[open]")) return;
    const target = goal();
    const gap = target - progress;
    if (Math.abs(gap) > 1.6) return skip(target, delta);
    skipTarget = undefined;
    if (Math.abs(gap) < 0.0002) {
      speed = 0;
      progress = target;
    } else {
      const desired = clamp(gap * 6, -1.32, 1.32);
      speed = approach(speed, desired, 15, delta);
      const step = clamp(speed * delta, Math.min(0, gap), Math.max(0, gap));
      const index = roomAt(Math.floor(progress));
      const position = progress - starts[index];
      const end = exhibitions[index].pieces.length - 1;
      const before = camera[index](clamp(position, 0, end));
      const after = camera[index](clamp(position + step, 0, end));
      const turn = Math.abs(after.turn - before.turn);
      const travel = Math.hypot(after.x - before.x, after.z - before.z);
      progress += step / Math.max(1, turn / (2.25 * delta), travel / (8.5 * delta));
    }
    draw();
  }

  canvas.addEventListener("webglcontextlost", fallback, { signal });
  resize();
  run(view, { signal, resize, frame });
  function go(index) {
    const top = root.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + clamp(index, 0, last) * stride, behavior: "instant" });
  }
  return {
    go,
    destroy() {
      overlay?.remove();
      controller.abort();
      stage.destroy();
    },
  };
}
