import { eyeHeight, exhibitions } from "./scene";

const plain = 6;
const paint = 7;
const none = [0, 0, 0, 0];
const mount = (frame) => [
  frame.across ? frame.x : frame.z,
  frame.center,
  frame.width / 2,
  frame.height / 2,
];

export function drawGallery(stage, room, eye, textures, reveal = 1) {
  const {
    frames,
    plan: { width, depth, ceiling, walls },
  } = room;
  const { gl } = stage;
  const aspect = stage.width / stage.height;
  if (reveal < 1) {
    const inset = Math.round((gl.canvas.width * (1 - reveal)) / 2);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(inset, 0, gl.canvas.width - 2 * inset, gl.canvas.height);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  const offset = Math.round(eye.shift * stage.gl.canvas.height);
  const padding = Math.abs(offset);
  gl.viewport(0, -padding - offset, gl.canvas.width, gl.canvas.height + 2 * padding);
  if (reveal === 1) stage.begin([0.92, 0.86, 0.81], {});
  stage.set({
    uRoom: exhibitions.indexOf(room),
    uRoomSize: [width, depth, ceiling],
    uReveal: reveal,
    uScreen: [gl.canvas.width, gl.canvas.height],
    uEye: [eye.x, eyeHeight, -eye.z],
    uTurn: [Math.cos(eye.turn), Math.sin(eye.turn)],
    uLens: [
      2 / (eye.lens * aspect),
      ((2 / eye.lens) * gl.canvas.height) / (gl.canvas.height + 2 * padding),
    ],
  });

  function surface(
    kind,
    center,
    across,
    up,
    first = none,
    second = none,
    tint = [0.76, 0.68, 0.59],
    third = none,
  ) {
    stage.draw(center, across, up, {
      uKind: kind,
      uMount: first,
      uSecond: second,
      uThird: third,
      uTint: tint,
    });
  }

  const along = [0, 0, -depth];
  const upright = [0, ceiling, 0];
  const across = [width, 0, 0];
  surface(0, [width / 2, 0, -depth / 2], across, along);
  surface(4, [width / 2, ceiling, -depth / 2], across, along);
  function panel(kind, center, line, height, prints) {
    const mounts = prints.map(mount);
    surface(kind, center, line, [0, height, 0], mounts[0], mounts[1], undefined, mounts[2]);
  }
  panel(
    1,
    [0, ceiling / 2, -depth / 2],
    along,
    ceiling,
    frames.filter((frame) => frame.along > 0),
  );
  panel(
    2,
    [width / 2, ceiling / 2, -depth],
    across,
    ceiling,
    frames.filter((frame) => frame.across && depth - frame.z < 0.1),
  );
  panel(
    3,
    [width, ceiling / 2, -depth / 2],
    along,
    ceiling,
    frames.filter((frame) => frame.along < 0),
  );
  surface(2, [width / 2, ceiling / 2, 0], across, upright);

  for (const wall of walls) {
    const { x, z, thickness, fromRight, height = ceiling } = wall;
    const length = fromRight ? width - x : x;
    const line = [length, 0, 0];
    const middle = fromRight ? width - length / 2 : length / 2;
    const edge = [0, 0, -thickness];
    const post = [0, height, 0];
    const prints = frames.filter(
      (frame) =>
        frame.across && Math.abs(frame.z - z) < 0.1 && Math.abs(frame.x - middle) < length / 2,
    );
    panel(fromRight ? 5 : 2, [middle, height / 2, -z], line, height, prints);
    surface(2, [middle, height / 2, -z - thickness], line, post);
    surface(plain, [x, height / 2, -z - thickness / 2], edge, post);
    if (height < ceiling) surface(plain, [middle, height, -z - thickness / 2], line, edge);
  }

  frames.forEach((frame, index) => {
    const { x, z, center, base, height, width, across, along } = frame;
    const horizontal = [across * width, 0, -along * width];
    const vertical = [0, height, 0];
    const thickness = 0.043;
    const side = [-along * thickness, 0, -across * thickness];
    const rear = [x + side[0], center, -z + side[2]];
    if (!frame.cutout)
      for (const sign of [-1, 1]) {
        const lateral = x + (sign * horizontal[0]) / 2 + side[0] / 2;
        const forward = -z + (sign * horizontal[2]) / 2 + side[2] / 2;
        surface(
          plain,
          [lateral, center, forward],
          side,
          vertical,
          none,
          none,
          [0.46, 0.345, 0.264],
        );
        surface(
          plain,
          [x + side[0] / 2, center + (sign * height) / 2, -z + side[2] / 2],
          horizontal,
          side,
        );
      }
    if (index === 0 && (room.slug === "familiar" || frame.cutout)) {
      if (!frame.cutout) surface(plain, rear, horizontal, vertical);
      const length = ceiling - base - height + (frame.cutout ? 0.115 * height : 0);
      for (const sign of frame.cutout ? [0] : [-1, 1]) {
        const anchor = x + sign * width * 0.37;
        surface(
          plain,
          [anchor, ceiling - length / 2, -z - 0.02],
          [0.004, 0, 0],
          [0, length, 0],
          none,
          none,
          [0.41, 0.347, 0.301],
        );
        surface(
          plain,
          [anchor, ceiling - length + 0.012, -z - 0.02],
          [0.026, 0, 0],
          [0, 0.026, 0],
          none,
          none,
          [0.33, 0.27, 0.21],
        );
      }
    }
    stage.draw(
      [x, center, -z],
      horizontal,
      vertical,
      { uKind: frame.cutout ? 8 : paint, uExtent: [width, height] },
      textures[index],
    );
  });
  if (reveal < 1) gl.disable(gl.SCISSOR_TEST);
}
