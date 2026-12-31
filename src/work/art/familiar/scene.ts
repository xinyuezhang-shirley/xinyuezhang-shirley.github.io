import { works } from "../works";
import { clamp, mix, smooth } from "@/work/depth/stage";

export const number = (index: number) => String(index + 1).padStart(2, "0");

export const width = 7.6;
export const depth = 9.4;
export const ceiling = 3.6;
export const partition = { x: 5.02, z: 6.31, height: 2.62, thickness: 0.18 };
export const entrance = { x: 2.01, z: 2.82, thickness: 0.15 };
const left = -Math.PI / 2;
const right = Math.PI / 2;

type Installation = {
  x: number;
  z: number;
  height: number;
  base: number;
  facing: number;
  distance: number;
};

const familiar: Record<string, Installation> = {
  surrender: { x: 2, z: 2.26, height: 1.7, base: 0.63, facing: 0, distance: 2.12 },
  "two-hundred-fifty": {
    x: 0.058,
    z: 4.42,
    height: 2.27,
    base: 0.34,
    facing: left,
    distance: 3.06,
  },
  "li-qi": { x: 0.058, z: 6.73, height: 0.88, base: 0.91, facing: left, distance: 1.23 },
  "commission-3": { x: 1.5, z: depth - 0.058, height: 1.58, base: 0.73, facing: 0, distance: 2.12 },
  "commission-2": { x: 3.62, z: depth - 0.058, height: 1.1, base: 0.8, facing: 0, distance: 1.52 },
  "commission-1": {
    x: 6.08,
    z: partition.z - 0.058,
    height: 1.19,
    base: 0.955,
    facing: 0,
    distance: 1.67,
  },
  "commission-4": {
    x: width - 0.058,
    z: 3.04,
    height: 2.11,
    base: 0.41,
    facing: right,
    distance: 2.88,
  },
};

const fascination = {
  romemok: { x: 3.05, z: 3.05, height: 1.94, base: 0.53, facing: 0, distance: 2.65 },
  "ocean-eyes": { x: 0.058, z: 5.64, height: 0.93, base: 1.04, facing: left, distance: 1.6 },
  "love-me-hate-me": { x: 0.058, z: 7.51, height: 1.29, base: 0.67, facing: left, distance: 1.85 },
  "describe-what-you-see": {
    x: 0.058,
    z: 9.12,
    height: 1.29,
    base: 0.67,
    facing: left,
    distance: 1.85,
  },
  "my-bside": { x: 2.47, z: 10.542, height: 1.94, base: 0.52, facing: 0, distance: 2.9 },
  "age-younger": { x: 5.11, z: 10.542, height: 1.18, base: 0.71, facing: 0, distance: 1.72 },
  ivan: { x: 9.142, z: 8.15, height: 2.54, base: 0.31, facing: right, distance: 3.28 },
  "zheng-bei-x-jiang-xiaohai": {
    x: 9.142,
    z: 5.67,
    height: 1.69,
    base: 0.68,
    facing: right,
    distance: 2.32,
  },
};
const self = {
  "soul-rotting": { x: 2.58, z: 4.142, height: 1.55, base: 0.65, facing: 0, distance: 2.04 },
  "empty-empty-empty": {
    x: 6.242,
    z: 3.79,
    height: 1.06,
    base: 0.93,
    facing: right,
    distance: 1.44,
  },
  creep: { x: 6.242, z: 2.58, height: 1.06, base: 0.93, facing: right, distance: 1.44 },
  mycoto: { x: 0.058, z: 6.0, height: 2.06, base: 0.42, facing: left, distance: 2.84 },
  "mycoto-shapeshift": {
    x: 0.058,
    z: 8.15,
    height: 1.22,
    base: 0.86,
    facing: left,
    distance: 1.95,
  },
  "oc-emblems": { x: 2.32, z: 9.942, height: 0.88, base: 1.03, facing: 0, distance: 1.32 },
  "ioakun-mycoto-marks": { x: 3.48, z: 9.942, height: 0.88, base: 1.03, facing: 0, distance: 1.32 },
};
const divine = {
  "fear-me": { x: 3.16, z: 4.742, height: 2.04, base: 0.57, facing: 0, distance: 2.76 },
  "journey-towards-death": {
    x: 0.058,
    z: 8.36,
    height: 2.44,
    base: 0.47,
    facing: left,
    distance: 3.24,
  },
  "zion-introduction": { x: 6, z: 13.942, height: 3.15, base: 0.51, facing: 0, distance: 4.66 },
  "zion-again": { x: 11.942, z: 9.15, height: 1.27, base: 0.75, facing: right, distance: 1.81 },
};

type Wing = { x: number; z: number; thickness: number; height?: number; fromRight?: boolean };
type Plan = { width: number; depth: number; ceiling: number; walls: Wing[] };
function exhibition(
  slug: string,
  name: string,
  numeral: string,
  count: string,
  plan: Plan,
  placements: Record<string, Installation>,
) {
  const pieces = Object.keys(placements).map((slug) => works.find((piece) => piece.slug === slug)!);
  const frames = pieces.map((piece) => {
    const frame = placements[piece.slug];
    return {
      ...frame,
      center: frame.base + frame.height / 2,
      width: frame.height * piece.ratio,
      across: frame.facing === 0 ? 1 : 0,
      along: -Math.sin(frame.facing),
      cutout: piece.cutout,
    };
  });
  return { slug, name, numeral, count, plan, frames, pieces };
}

export const exhibitions = [
  exhibition(
    "familiar",
    "Familiar",
    "I",
    "Seven",
    { width, depth, ceiling, walls: [entrance, { ...partition, fromRight: true }] },
    familiar,
  ),
  exhibition(
    "fascination",
    "Fascination",
    "II",
    "Eight",
    {
      width: 9.2,
      depth: 10.6,
      ceiling: 4.25,
      walls: [
        { x: 3.81, z: 3.85, thickness: 0.22 },
        { x: 7.21, z: 3.85, thickness: 0.22, fromRight: true, height: 3.05 },
      ],
    },
    fascination,
  ),
  exhibition(
    "self",
    "Self",
    "III",
    "Seven",
    { width: 6.3, depth: 10, ceiling: 3.04, walls: [{ x: 3.96, z: 4.2, thickness: 0.25 }] },
    self,
  ),
  exhibition(
    "divine",
    "Divine",
    "IV",
    "Four",
    {
      width: 12,
      depth: 14,
      ceiling: 7.4,
      walls: [
        { x: 4.7, z: 4.8, thickness: 0.33 },
        { x: 3.21, z: 12.53, thickness: 1.46 },
        { x: 8.79, z: 12.53, thickness: 1.46, fromRight: true },
      ],
    },
    divine,
  ),
];
export type Exhibition = (typeof exhibitions)[number];
export const collection = exhibitions.flatMap((room) => room.pieces);
export const starts = exhibitions.map((room) => collection.indexOf(room.pieces[0]));
export const roomAt = (index: number) => starts.filter((start) => start <= index).length - 1;
export const eyeHeight = 1.48;
type View = { x: number; focus: number; z: number; turn: number; lens: number };

export function route(room: Exhibition, aspect: number, narrow: boolean) {
  const { frames } = room;
  const stops = frames.map((frame, index) => {
    const entry = index === 0;
    const fill = frame.cutout ? 0.68 : entry ? (narrow ? 0.47 : 0.63) : narrow ? 0.61 : 0.66;
    const available = frame.cutout ? (narrow ? 1.31 : 0.581) : entry && !narrow ? 0.478 : 0.88;
    const lens = Math.max(frame.height / fill, frame.width / (aspect * available)) / frame.distance;
    const shift =
      entry && !narrow
        ? Math.min(
            frame.x - 0.4,
            (room.slug === "familiar" ? 0.16 : 0.21) * aspect * lens * frame.distance,
          )
        : 0;
    return {
      x: frame.x + frame.along * frame.distance - shift,
      z: frame.z - frame.across * frame.distance,
      focus:
        entry && narrow
          ? frame.center + 0.047 * lens * frame.distance
          : frame.center - (narrow ? 0.065 : 0.04) * lens * frame.distance,
      turn: frame.facing,
      lens,
    };
  });
  const horizon = Math.max(1.11, 0.82 / aspect);
  const turn = (x: number, z: number, angle: number, focus = 1.33, lens = horizon): View => ({
    x,
    z,
    turn: angle,
    focus,
    lens,
  });
  const turns: View[][] = [
    [
      { x: 3.71, focus: 1.36, z: 2.53, turn: narrow ? -1.05 : -0.65, lens: horizon },
      turn(narrow ? 3.12 : 2.6, narrow ? 5.14 : 5.43, left, 1.38),
      { x: 2.06, focus: 1.34, z: 6.28, turn: narrow ? -0.43 : -0.72, lens: horizon },
      { x: 2.49, focus: 1.32, z: narrow ? 6.78 : 7.29, turn: 0, lens: horizon },
      turn(4.7, 4.67, narrow ? 0.68 : 0.39, 1.37),
      { x: 4.63, focus: 1.37, z: 3.43, turn: narrow ? 0.62 : 0.85, lens: horizon },
    ],
    [
      turn(4.71, 3.82, narrow ? -1.04 : -0.83),
      turn(narrow ? 2.68 : 2.03, 6.73, left, 1.31),
      turn(narrow ? 2.64 : 2.09, 8.31, left),
      turn(2.82, 7.55, narrow ? -0.42 : -0.79),
      turn(3.68, narrow ? 6.73 : 7.56, 0),
      turn(5.38, 7.06, narrow ? 1.02 : 0.68),
      turn(narrow ? 5.44 : 5.98, 6.87, right, 1.39),
    ],
    [
      turn(3.41, 2.09, narrow ? 1.03 : 0.87),
      turn(narrow ? 4.28 : 4.62, 3.18, right),
      turn(4.81, 4.86, narrow ? -1.2 : -0.89),
      turn(narrow ? 3.32 : 2.82, 7.05, left, 1.36),
      turn(2.94, 7.36, narrow ? -0.52 : -0.81),
      turn(2.9, narrow ? 7.93 : 8.39, 0),
    ],
    [
      turn(5.62, 4.86, narrow ? -0.93 : -0.75, 1.64),
      turn(4.99, 7.39, -0.14, 1.94, narrow ? 2.05 : 1.25),
      turn(7.63, 8.73, narrow ? 0.14 : 0.2, 1.72),
    ],
  ];
  const waypoints = turns[exhibitions.indexOf(room)];
  return (progress: number) => {
    const index = Math.min(stops.length - 2, Math.floor(progress));
    const fraction = smooth(0.025, 0.975, progress - index);
    const start = stops[index];
    const end = stops[index + 1];
    const middle = waypoints[index];
    function value(key: keyof View) {
      const linear = mix(start[key], end[key], fraction);
      const midpoint = (start[key] + end[key]) / 2;
      let bend = middle[key] - midpoint;
      if (key === "lens") bend = clamp(bend, -midpoint * 0.08, midpoint * 0.07);
      if (key === "turn" && start.turn !== end.turn) {
        const pivot = clamp((middle.turn - start.turn) / (end.turn - start.turn), 0.09, 0.91);
        const sweep =
          pivot > 0.5 ? 1 - (1 - fraction) ** -Math.log2(1 - pivot) : fraction ** -Math.log2(pivot);
        return mix(start.turn, end.turn, sweep);
      }
      return linear + 4 * fraction * (1 - fraction) * bend;
    }
    const distance = mix(frames[index].distance, frames[index + 1].distance, fraction);
    const shift = (value("focus") - eyeHeight) / (distance * value("lens"));
    return {
      shift,
      x: value("x"),
      focus: value("focus"),
      z: value("z"),
      turn: value("turn"),
      lens: value("lens"),
    };
  };
}

export function project(
  frame: Exhibition["frames"][number],
  walls: Wing[],
  eye: View & { shift: number },
  aspect: number,
) {
  const cos = Math.cos(eye.turn);
  const sin = Math.sin(eye.turn);
  const side = frame.x - eye.x;
  const forward = frame.z - eye.z;
  if (forward * frame.across - side * frame.along <= 0) return null;
  const corners = [-0.5, 0.5].map((direction) => {
    const lateral = side + direction * frame.width * frame.across;
    const ahead = forward + direction * frame.width * frame.along;
    const distance = ahead * cos + lateral * sin;
    const unit = 1 / (Math.max(distance, 0.05) * eye.lens);
    return {
      distance,
      x: 0.5 + ((lateral * cos - ahead * sin) * unit) / aspect,
      top: 0.5 + eye.shift + (eyeHeight - frame.base - frame.height) * unit,
      bottom: 0.5 + eye.shift + (eyeHeight - frame.base) * unit,
    };
  });
  const [first, last] = corners;
  if (first.x >= 1 || last.x <= 0 || Math.max(first.distance, last.distance) < 0.05) return null;
  let minX = clamp(first.x);
  let maxX = clamp(last.x);
  for (const wall of walls) {
    if (eye.z >= wall.z || frame.z <= wall.z) continue;
    const side = wall.x - eye.x;
    const forward = wall.z - eye.z + ((wall.fromRight ? side < 0 : side > 0) ? 0 : wall.thickness);
    const range = forward * cos + side * sin;
    if (range <= 0) continue;
    const limit = 0.5 + (side * cos - forward * sin) / (range * eye.lens * aspect);
    if (!wall.fromRight) minX = Math.max(minX, limit);
    else maxX = Math.min(maxX, limit);
  }
  if (frame.cutout) {
    minX = Math.max(minX, mix(first.x, last.x, 0.177));
    maxX = Math.min(maxX, mix(first.x, last.x, 0.82));
  }
  if (maxX - minX < 0.001) return null;
  const edges = [minX, maxX].map((edge) => {
    const amount = (edge - first.x) / (last.x - first.x);
    return {
      top: mix(first.top, last.top, amount),
      bottom: mix(first.bottom, last.bottom, amount),
    };
  });
  const top = clamp(Math.min(edges[0].top, edges[1].top));
  const bottom = clamp(Math.max(edges[0].bottom, edges[1].bottom));
  if (bottom - top < 0.001) return null;
  const ordinate = (point: number) => ((point - top) / (bottom - top)) * 100 + "%";
  return {
    left: minX,
    top,
    width: maxX - minX,
    height: bottom - top,
    clip: `polygon(0 ${ordinate(edges[0].top)},100% ${ordinate(edges[1].top)},100% ${ordinate(edges[1].bottom)},0 ${ordinate(edges[0].bottom)})`,
    distance: (first.distance + last.distance) / 2,
  };
}
