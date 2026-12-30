/*
 * Where everything in the museum stands, for a view of a given shape. No drawing here.
 *
 * Units: a unit is about 1.2 m, your eye is at y = 0, and you walk towards -z through one room
 * per mood. A room ends in a wall with a doorway in the middle; pictures hang on that wall on
 * both sides of the door, and others hang from the ceiling or stand in the room in front of it,
 * left and right in turn, so that each is seen whole before you pass it.
 */
export const FLOOR = -1.3;
export const FOOT = 0.09; // the plinth under a standing picture
export const MARGIN = 0.11; // of glass around a picture
export const THICK = 0.22; // of a wall

const GAP = 0.34; // between two pictures on a wall
const SHY = 0.24; // between a picture and the door or the corner

export function layOut(rooms, works, aspect) {
  const narrow = aspect < 0.9;
  const lens = narrow ? 0.62 : 0.5;
  const half = narrow ? 1.62 : 3.75; // from the middle to a side wall
  const door = narrow ? 0.42 : 0.72; // half its width
  const lintel = narrow ? 0.72 : 0.78; // the top of the door
  const ceiling = narrow ? 2.7 : 2.3;
  const reach = lens * aspect; // half the width of the view, one unit away
  // How far away something must be for all of it to fit in the view
  const fits = ({ x, y, w, h }) =>
    Math.max((Math.abs(x) + w / 2) / (reach * 0.95), (Math.abs(y) + h / 2) / (lens * 0.86));

  const start = narrow ? 2.95 : 3;
  const pieces = [];
  const built = [];
  let z = 0; // of the first piece in the room
  rooms.forEach((room, r) => {
    const mine = works.filter((work) => work.room === r);
    // A phone's view is too slim for pictures beside a door, so there they come one by one
    const free = mine.filter((work) => work.how !== "wall" || (narrow && work.side));
    const step = narrow ? 2.4 : 1.95;
    const stood = free.map((work, k) => {
      const h = narrow ? Math.min(work.tall * 0.8, 0.96 / work.ratio) : work.tall;
      const w = h * work.ratio;
      const how = work.how === "wall" ? (work.low ? "ground" : "hang") : work.how;
      const y =
        how === "hang"
          ? work.y
          : FLOOR + h / 2 + (how === "glass" ? 0.2 + MARGIN + (narrow ? 0.4 : 0.16) : FOOT);
      const x = work.side * (narrow ? 0.12 + w * 0.2 : 0.52 + w / 2);
      return { work, how, x, y, w, h, z: -k * step, room: r };
    });
    // Through the door, there is room to see the first one whole
    if (r && stood.length) z -= fits(stood[0]) + 0.15;
    for (const piece of stood) {
      piece.z += z;
      piece.stop = Math.max(start, fits(piece));
      pieces.push(piece);
    }
    const last = z - Math.max(0, free.length - 1) * step;

    // The wall: pictures side by side in the middle of each half
    const hung = [];
    for (const side of [-1, 0, 1]) {
      const row = mine.filter((work) => !free.includes(work) && work.side === side);
      if (!row.length) continue;
      const wide = (side ? half - door : half * 2) - 2 * SHY;
      const all = row.reduce((sum, work) => sum + work.tall * work.ratio + GAP, -GAP);
      const scale = Math.min(1, wide / all);
      let left = (side * (door + half)) / 2 - (all * scale) / 2;
      for (const work of row) {
        const h = work.tall * scale;
        const w = h * work.ratio;
        hung.push({ work, how: "wall", w, h, x: left + w / 2, y: work.low ? FLOOR + h / 2 + 0.02 : work.y });
        left += w + GAP * scale;
      }
    }
    // Far enough behind the last piece in the room that the whole wall is seen once you are past it
    const need = Math.max(3, ...hung.map(fits));
    const wall = last + (free.length ? 1.1 : start) - need - 0.9;
    for (const piece of hung) {
      piece.z = wall + 0.04;
      piece.room = r;
      piece.stop = Math.max(need, fits(piece));
      pieces.push(piece);
    }
    built.push({ from: r ? built[r - 1].to - THICK : 40, to: wall, door: room.door });
    z = wall - THICK;
  });

  const order = new Map(works.map((work, index) => [work, index]));
  pieces.sort((a, b) => order.get(a.work) - order.get(b.work));
  const end = built[built.length - 1].to;
  const leave = pieces[pieces.length - 1].stop;
  return { narrow, lens, half, door, lintel, ceiling, start, pieces, rooms: built, length: start - end - leave };
}
