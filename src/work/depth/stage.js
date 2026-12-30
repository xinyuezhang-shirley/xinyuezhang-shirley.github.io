/*
 * What the art hall and the photography field share: one WebGL2 canvas that draws flat
 * rectangles in space, picture loading, the scroll, the pointer and the frame loop.
 * No 3D library: everything on both pages is a rectangle.
 *
 * The movement on both pages follows Codrops' Depth Scroll Effects 10 and 03,
 * https://github.com/codrops/DepthScrollEffects (MIT, Copyright (c) 2009-2026 Codrops).
 */
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from, to, amount) => from + (to - from) * amount;
export const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const approach = (value, goal, rate, dt) =>
  Math.abs(goal - value) < 0.0002 ? goal : mix(value, goal, 1 - Math.exp(-rate * dt));

// A corner of the rectangle: center + across + up, seen from uEye turned uTurn, by uLens.
const VERTEX = `#version 300 es
in vec2 corner;
uniform vec3 uCenter, uAcross, uUp, uEye;
uniform vec2 uTurn, uLens;
out vec2 at;
out vec3 place;
void main() {
  at = corner + .5;
  place = uCenter + uAcross * corner.x + uUp * corner.y;
  vec3 p = place - uEye;
  p = vec3(uTurn.x * p.x + uTurn.y * p.z, p.y, uTurn.x * p.z - uTurn.y * p.x);
  gl_Position = vec4(p.xy * uLens, -p.z - .1, -p.z);
}`;

export function createStage(canvas, fragment) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\n${fragment}`],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "corner");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const sharper = gl.getExtension("EXT_texture_filter_anisotropic");

  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name, type } = gl.getActiveUniform(program, i);
    uniforms[name] = { where: gl.getUniformLocation(program, name), type };
  }
  const set = (values) => {
    for (const name in values) {
      const uniform = uniforms[name];
      if (!uniform) continue;
      const value = values[name];
      if (uniform.type === gl.FLOAT) gl.uniform1f(uniform.where, value);
      else if (uniform.type === gl.INT || uniform.type === gl.SAMPLER_2D)
        gl.uniform1i(uniform.where, value);
      else if (uniform.type === gl.FLOAT_VEC2) gl.uniform2fv(uniform.where, value);
      else if (uniform.type === gl.FLOAT_VEC3) gl.uniform3fv(uniform.where, value);
      else if (uniform.type === gl.FLOAT_VEC4) gl.uniform4fv(uniform.where, value);
    }
  };

  const stage = {
    gl,
    width: 1,
    height: 1,
    set,
    /** Match the canvas to its size on the page. */
    resize(maxRatio = 2) {
      const ratio = Math.min(devicePixelRatio || 1, maxRatio);
      stage.width = canvas.clientWidth;
      stage.height = canvas.clientHeight;
      canvas.width = Math.round(stage.width * ratio);
      canvas.height = Math.round(stage.height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    begin(color, view) {
      gl.clearColor(...color, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      set(view);
    },
    draw(center, across, up, values, texture) {
      set({ uCenter: center, uAcross: across, uUp: up });
      set(values);
      if (texture) gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    texture(source) {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharper) gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return texture;
    },
    /** Keep a repeating texture at hand for every drawing, as the sampler `name`. */
    keep(texture, name) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.activeTexture(gl.TEXTURE0);
      set({ [name]: 1 });
    },
    /** A texture from an address, or null if it can't be read. */
    async load(src) {
      try {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.src = src;
        await image.decode();
        return gl.isContextLost() ? null : stage.texture(image);
      } catch {
        return null;
      }
    },
    /** White words on a clear rectangle. `lines`: [{ text, font, scale, x, y }] in a box of width x height. */
    async words(lines, width, height) {
      await Promise.all(lines.map(({ font, text }) => document.fonts.load(font, text))).catch(
        () => {},
      );
      const paper = document.createElement("canvas");
      paper.width = width;
      paper.height = height;
      const pen = paper.getContext("2d");
      pen.fillStyle = "#fff";
      for (const { text, font, scale = 1, x = 0, y } of lines) {
        pen.setTransform(scale, 0, 0, scale, x, y);
        pen.font = font;
        pen.fillText(text, 0, 0);
      }
      return stage.texture(paper);
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
  return stage;
}

/** Runs frame(dt) while the element is on screen; watches the pointer (-1…1 from the middle). */
export function run(element, { signal, frame, resize }) {
  const pointer = { x: 0, y: 0, px: -1, py: -1, inside: false };
  let id = 0;
  let last = 0;
  const tick = (now) => {
    id = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    last = now;
    frame(dt);
  };
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(id);
    if (entry.isIntersecting) id = requestAnimationFrame(tick);
  });
  seen.observe(element);
  const sized = new ResizeObserver(resize);
  sized.observe(element);
  element.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      const box = element.getBoundingClientRect();
      pointer.px = event.clientX - box.left;
      pointer.py = event.clientY - box.top;
      pointer.x = (pointer.px / box.width) * 2 - 1;
      pointer.y = (pointer.py / box.height) * 2 - 1;
      pointer.inside = true;
    },
    { signal },
  );
  // Focus outlines are for the keyboard, not for what a click opened
  element.addEventListener("pointerdown", () => (element.dataset.pointer = ""), { signal });
  addEventListener("keydown", () => delete element.dataset.pointer, { signal });
  element.addEventListener("pointerleave", () => (pointer.inside = false), { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(id);
    seen.disconnect();
    sized.disconnect();
  });
  return pointer;
}
