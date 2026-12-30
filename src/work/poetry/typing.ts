/*
 * Types or decodes lines of a poem in place. The words are always in the page, so they
 * can be read by a screen reader, searched and copied; only while a line is arriving are
 * its letters swapped, and the originals go back when it is done.
 */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const LETTERS = "abcdefghijklmnopqrstuvwxyzmnrstw";
const STRANGE = "ßðþæøłđœñçåžšůűőğăęħŋıĺŕ¿¡";

export type Manner = "type" | "scramble" | "strange";

const playing = new WeakMap<Element, () => void>();

/** Finish a line at once, whether or not it was arriving. */
export function finishLine(line: Element) {
  playing.get(line)?.();
  line.classList.remove("is-waiting");
}

export function playLine(line: HTMLElement, manner: Manner, perSecond: number): Promise<void> {
  finishLine(line);
  if (calm()) return Promise.resolve();

  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  const parts: { node: Text; text: string; rest: HTMLElement; from: number }[] = [];
  let length = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    parts.push({ node, text: node.data, rest: document.createElement("span"), from: length });
    length += node.data.length;
  }
  if (!length) return Promise.resolve();
  line.style.minHeight = `${line.offsetHeight}px`;
  for (const { node, rest } of parts) {
    rest.className = "zine-unwritten";
    node.after(rest);
  }

  const alphabet = manner === "strange" ? STRANGE : LETTERS;
  const settle = Float32Array.from({ length }, () => Math.random());
  const seconds = manner === "type" ? length / perSecond : Math.max(0.5, length / perSecond);
  const swap = (letter: string) =>
    /[\p{L}\p{N}]/u.test(letter) ? alphabet[(Math.random() * alphabet.length) | 0] : letter;

  return new Promise((resolve) => {
    let frame = 0;
    let began = 0;
    let drawn = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      for (const { node, text, rest } of parts) {
        node.data = text;
        rest.remove();
      }
      line.style.minHeight = "";
      line.classList.remove("is-typing");
      playing.delete(line);
      resolve();
    };
    const draw = (now: number) => {
      began ||= now;
      const done = (now - began) / 1000 / seconds;
      if (done >= 1) return stop();
      frame = requestAnimationFrame(draw);
      // Letters that change on every frame are a blur; twenty times a second can be seen
      if (drawn && now - drawn < 48) return;
      drawn = now;
      const reached = Math.ceil(done * length);
      for (const { node, text, rest, from } of parts) {
        let shown = "";
        if (manner === "type") {
          const count = Math.max(0, Math.min(text.length, reached - from));
          shown = text.slice(0, count);
          // The two newest letters are still making up their minds
          if (count && from + count === reached)
            shown = shown.slice(0, -2) + [...shown.slice(-2)].map(swap).join("");
          rest.textContent = text.slice(count);
        } else {
          for (let i = 0; i < text.length; i++) {
            const at = 0.35 * ((from + i) / length) + 0.6 * settle[from + i];
            shown += done > at ? text[i] : swap(text[i]);
          }
        }
        node.data = shown;
      }
    };
    playing.set(line, stop);
    line.classList.add("is-typing");
    line.classList.remove("is-waiting");
    frame = requestAnimationFrame(draw);
  });
}

/** Lines arrive in order as they scroll into view. `restless` leaves uneven gaps. */
export function writeOnScroll(root: HTMLElement, manner: Manner, restless = false) {
  const lines = [...root.querySelectorAll<HTMLElement>(".zine-line")];
  if (calm()) return () => {};
  lines.forEach((line) => line.classList.add("is-waiting"));

  const queue: HTMLElement[] = [];
  let busy = false;
  let over = false;
  const size = (line: HTMLElement) => line.textContent?.length ?? 0;
  const write = async () => {
    busy = true;
    let speed = 90;
    while (queue.length && !over) {
      const line = queue.shift()!;
      if (!line.classList.contains("is-waiting")) continue;
      if (line.getBoundingClientRect().bottom < 0) {
        finishLine(line);
        continue;
      }
      // Whatever is on screen is written within about three seconds
      const waiting = queue.reduce((sum, next) => sum + size(next), size(line));
      speed = Math.max(speed, waiting / 2.4);
      const played = playLine(line, manner, speed);
      if (manner === "type") await played;
      else await new Promise((next) => setTimeout(next, 110));
      if (restless) await new Promise((next) => setTimeout(next, Math.random() ** 3 * 520));
    }
    busy = false;
  };

  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        queue.push(target as HTMLElement);
      }
      if (!busy) void write();
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  lines.forEach((line) => seen.observe(line));
  return () => {
    over = true;
    seen.disconnect();
    lines.forEach(finishLine);
  };
}

/** Every letter drops to the foot of `ground`, lies there, then climbs back. */
export async function dropLetters(root: HTMLElement, ground: HTMLElement) {
  const lines = [...root.querySelectorAll<HTMLElement>(".zine-line")];
  lines.forEach(finishLine);
  if (calm()) return;
  root.classList.add("is-falling");
  const floor = ground.getBoundingClientRect().bottom;
  const undo: (() => void)[] = [];
  const letters: HTMLElement[] = [];
  for (const line of lines) {
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      const text = node.data;
      const holder = document.createElement("span");
      for (const word of text.split(/(\s+)/)) {
        if (!word.trim()) {
          holder.append(word);
          continue;
        }
        const whole = document.createElement("span");
        whole.className = "zine-word";
        for (const letter of word) {
          const one = document.createElement("span");
          one.textContent = letter;
          whole.append(one);
          letters.push(one);
        }
        holder.append(whole);
      }
      node.replaceWith(holder);
      undo.push(() => holder.replaceWith(node));
    }
  }
  const drops = letters.map((letter) => {
    const fall = floor - letter.getBoundingClientRect().bottom - 8 - Math.random() ** 2 * 46;
    const drift = (Math.random() - 0.5) * 120;
    const turn = (Math.random() - 0.5) * 500;
    const down = `translate(${drift}px, ${fall}px) rotate(${turn}deg)`;
    return letter.animate(
      [
        { transform: "none", easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: down, offset: 0.36 },
        { transform: down, offset: 0.66, easing: "cubic-bezier(.3,0,.1,1)" },
        { transform: "none" },
      ],
      { duration: 4200, delay: Math.random() * 700, fill: "backwards" },
    ).finished;
  });
  await Promise.allSettled(drops);
  undo.forEach((restore) => restore());
  root.classList.remove("is-falling");
}
