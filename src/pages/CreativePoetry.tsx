import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { useNextPageFromTop } from "@/hooks/useNextPageFromTop";
import { getPoem } from "@/work/poetry/getPoem";
import { pages } from "@/work/poetry/issue";
import { PixelPhoto, PoemText, Sheet } from "@/work/poetry/parts";
import { animateStone, type Photo } from "@/work/poetry/pixels";
import { portraits } from "@/work/poetry/portraits";
import { calm, dropLetters, finishLine, playLine, writeOnScroll } from "@/work/poetry/typing";
import "@/work/poetry/zine.css";

const linesIn = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".zine-lines .zine-line"),
];
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

function Cover() {
  const title = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => writeOnScroll(title.current!, "type"), []);
  return (
    <section className="zine-cover" aria-label="Cover">
      <PixelPhoto photo={portraits.coverReach} className="zine-photo--fill" eager />
      <Nav theme="zine" />
      <div ref={title} className="zine-cover__title">
        <h1>
          <span className="zine-line">Poetry</span>
        </h1>
        <p className="zine-line">2020–2024</p>
      </div>
    </section>
  );
}

function Contents() {
  const [shown, setShown] = useState(pages[0]);
  return (
    <section id="contents" className="zine-contents" aria-label="Contents">
      <div className="zine-contents__list">
        <ol>
          {pages.map((page) => (
            <li key={page.slug}>
              <a
                href={`#${page.slug}`}
                onPointerEnter={() => setShown(page)}
                onFocus={() => setShown(page)}
              >
                {page.title}
              </a>
            </li>
          ))}
        </ol>
        <p>
          <span className="zine-live">Underlined words</span> in the poems do what they say.
        </p>
      </div>
      <div className="zine-contents__photo" aria-hidden>
        {shown.photo ? (
          <PixelPhoto key={shown.slug} photo={shown.photo} quick />
        ) : (
          <span lang="zh-Hans">只身山水</span>
        )}
      </div>
    </section>
  );
}

function Poetry() {
  const sheet = useRef<HTMLElement>(null);
  const poem = useRef<HTMLDivElement>(null);
  const photo = useRef<Photo>(null);
  // The photo gains its color as the poem is read
  useEffect(() => {
    const read = () => {
      const { top, height } = sheet.current!.getBoundingClientRect();
      const done = (innerHeight * 0.35 - top) / (height - innerHeight * 0.4);
      photo.current?.mix(Math.max(0, Math.min(1, done * 1.25 - 0.15)));
    };
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, []);
  return (
    <Sheet slug="poetry" handle={sheet} className="zine-poetry">
      <PoemText
        slug="poetry"
        handle={poem}
        onLive={() => linesIn(poem.current!).forEach((line) => void playLine(line, "scramble", 26))}
      />
      <div className="zine-follow">
        <PixelPhoto
          handle={photo}
          photo={portraits.crownHands}
          second={portraits.crownHandsColor}
        />
      </div>
    </Sheet>
  );
}

function Flowers() {
  const sheet = useRef<HTMLElement>(null);
  const poem = useRef<HTMLDivElement>(null);
  const falling = useRef(false);
  const fall = async () => {
    if (falling.current) return;
    falling.current = true;
    await dropLetters(poem.current!, sheet.current!);
    falling.current = false;
  };
  return (
    <Sheet slug="that-flowers-fall" handle={sheet} className="zine-flowers">
      <PixelPhoto photo={portraits.crownSepiaSeat} />
      <PoemText slug="that-flowers-fall" handle={poem} onLive={fall} />
    </Sheet>
  );
}

const CHINESE = ["雨落江岸没人履", "欲掩一朝杏花清", "墨晕山水湿人意", "篱下饮酒问己心"];

function Landscape() {
  const { content, date } = getPoem("alone-in-the-landscape");
  const [original, translation] = content.split("\n\nTranslation:\n");
  const words = {
    English: translation.split("\n"),
    Pinyin: original.split("\n").filter((_, i) => i % 2 === 0),
  };
  const [language, setLanguage] = useState<keyof typeof words>("English");
  const [near, setNear] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return writeOnScroll(root.current!, "scramble");
    }
    linesIn(root.current!).forEach((line) => void playLine(line, "scramble", 60));
  }, [language]);

  return (
    <Sheet slug="alone-in-the-landscape" className="zine-landscape">
      <div lang="zh-Hans" className="zine-landscape__poem">
        <h3>只身山水</h3>
        {CHINESE.map((line, index) => (
          <p
            key={line}
            className={near === null || near === index ? "" : "is-far"}
            onPointerEnter={() => setNear(index)}
            onPointerLeave={() => setNear(null)}
          >
            {line}
          </p>
        ))}
      </div>
      <div ref={root} className="zine-poem">
        <h2 className="zine-title">
          <span className="zine-line">Alone in the Landscape</span>
        </h2>
        <p className="zine-date">{date}</p>
        <div className="zine-lines" lang={language === "Pinyin" ? "zh-Latn" : "en"}>
          {words[language].map((line, index) => (
            <p
              key={`${language}${index}`}
              className={`zine-line${near === null || near === index ? "" : " is-far"}`}
              onPointerEnter={() => setNear(index)}
              onPointerLeave={() => setNear(null)}
            >
              {line}
            </p>
          ))}
        </div>
        <div className="zine-languages">
          {(["English", "Pinyin"] as const).map((name) => (
            <button
              key={name}
              type="button"
              className="zine-live"
              aria-pressed={language === name}
              onClick={() => setLanguage(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

function Love() {
  const poem = useRef<HTMLDivElement>(null);
  return (
    <Sheet slug="love-is-the-language-of-strangers" className="zine-love">
      <PoemText
        slug="love-is-the-language-of-strangers"
        handle={poem}
        manner="strange"
        onLive={() => linesIn(poem.current!).forEach((line) => void playLine(line, "strange", 14))}
      />
      <div className="zine-follow">
        <PixelPhoto photo={portraits.ruffleLean} />
      </div>
    </Sheet>
  );
}

function Romantic() {
  const [closing, setClosing] = useState(false);
  return (
    <Sheet slug="romantic-death-linguistic-tragedy" className="zine-romantic">
      <PixelPhoto photo={portraits.candleClose} />
      <PoemText slug="romantic-death-linguistic-tragedy" onLive={() => setClosing(true)} />
      {closing &&
        createPortal(
          <div className="zine-eyelids" aria-hidden onAnimationEnd={() => setClosing(false)}>
            <i />
            <i />
          </div>,
          document.body,
        )}
    </Sheet>
  );
}

function Birthday() {
  const [primes, setPrimes] = useState(false);
  return (
    <Sheet slug="happy-birthday" className={`zine-birthday${primes ? " only-primes" : ""}`}>
      <div className="zine-follow">
        <PixelPhoto photo={portraits.crownCake} />
      </div>
      <PoemText slug="happy-birthday" onLive={() => setPrimes(!primes)} />
    </Sheet>
  );
}

function Ode() {
  const sheet = useRef<HTMLElement>(null);
  const [out, setOut] = useState(false);
  const [epigraph, body] = getPoem("ode-to-life").content.split("\n\nOde to Life\n");
  const [quote, author] = epigraph.replace("Epigraph:\n", "").split(/- (?=Viv)/);
  // The match lights the words nearest the pointer, or the middle of the screen without one
  useEffect(() => {
    const poem = sheet.current!.querySelector<HTMLElement>(".zine-poem")!;
    let held: { x: number; y: number } | null = null;
    const light = () => {
      const box = poem.getBoundingClientRect();
      const { x, y } = held ?? { x: box.left + box.width * 0.4, y: innerHeight * 0.5 };
      poem.style.setProperty("--x", `${x - box.left}px`);
      poem.style.setProperty("--y", `${y - box.top}px`);
    };
    const move = (event: PointerEvent) => {
      held = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
      light();
    };
    light();
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", light, { passive: true });
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("scroll", light);
    };
  }, []);
  useEffect(() => {
    if (!out) return;
    const relight = setTimeout(() => setOut(false), 3200);
    return () => clearTimeout(relight);
  }, [out]);
  return (
    <Sheet slug="ode-to-life" handle={sheet} className={`zine-ode${out ? " is-out" : ""}`}>
      <PixelPhoto photo={portraits.flameTeeth} />
      <PoemText slug="ode-to-life" text={body} mark={/(forever)/i} onLive={() => setOut(true)}>
        <blockquote>
          {quote.trim()} <cite>{author}</cite>
        </blockquote>
      </PoemText>
    </Sheet>
  );
}

function Sleepless() {
  const poem = useRef<HTMLDivElement>(null);
  const locked = useRef(false);
  const lock = async () => {
    if (locked.current || calm()) return;
    locked.current = true;
    const lines = linesIn(poem.current!);
    lines.forEach(finishLine);
    const others = lines
      .filter((line) => !line.querySelector("button"))
      .sort(() => Math.random() - 0.5);
    for (const line of others) {
      line.classList.add("is-waiting");
      await wait(22);
    }
    await wait(1500);
    // They get out one at a time, in no order
    for (const line of others) {
      void playLine(line, "type", 90);
      await wait(60 + Math.random() ** 3 * 520);
    }
    locked.current = false;
  };
  return (
    <Sheet slug="sleepless" className="zine-sleepless">
      <PoemText slug="sleepless" handle={poem} restless onLive={lock} />
      <div className="zine-follow">
        <PixelPhoto photo={portraits.motionBlur} />
      </div>
    </Sheet>
  );
}

function Thief() {
  const photo = useRef<Photo>(null);
  return (
    <Sheet slug="the-silent-thief" className="zine-thief">
      <div className="zine-follow">
        <PixelPhoto handle={photo} photo={portraits.handsFrame} second={portraits.ruffleReach} />
      </div>
      <PoemText slug="the-silent-thief" onLive={() => photo.current?.shatter()} />
    </Sheet>
  );
}

function Fear() {
  const photo = useRef<Photo>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    photo.current?.open();
    const close = setTimeout(() => setOpen(false), 2800);
    return () => clearTimeout(close);
  }, [open]);
  return (
    <Sheet slug="fear" className={`zine-fear${open ? " is-open" : ""}`}>
      <PixelPhoto handle={photo} photo={portraits.handReach} className="zine-photo--fill" gaze />
      <PoemText slug="fear" onLive={() => setOpen(true)} />
    </Sheet>
  );
}

function Renaissance() {
  const poem = useRef<HTMLDivElement>(null);
  const block = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stone = useRef<ReturnType<typeof animateStone>>(null);
  useLayoutEffect(() => {
    stone.current = animateStone(canvas.current!, block.current!);
    return () => stone.current?.stop();
  }, []);
  return (
    <Sheet slug="the-renaissance-man" className="zine-renaissance">
      <div ref={block} className="zine-stone">
        <PoemText
          slug="the-renaissance-man"
          handle={poem}
          silent
          onLive={() => stone.current?.free()}
        />
        <canvas ref={canvas} aria-hidden />
      </div>
      <div className="zine-follow">
        <PixelPhoto photo={portraits.crownGlance} />
      </div>
    </Sheet>
  );
}

function BackCover() {
  return (
    <section className="zine-back" aria-label="Back cover">
      <PixelPhoto photo={portraits.crownHeld} />
      <nav aria-label="Poetry">
        <a href="#contents">Contents</a>
        <Link to="/creative">Creative</Link>
      </nav>
    </section>
  );
}

export default function CreativePoetry() {
  return (
    <div className="poetry-zine" onClick={useNextPageFromTop()}>
      <Cover />
      <Contents />
      <Poetry />
      <Flowers />
      <Landscape />
      <Love />
      <Romantic />
      <Birthday />
      <Ode />
      <Sleepless />
      <Thief />
      <Fear />
      <Renaissance />
      <BackCover />
      <Footer theme="zine" />
    </div>
  );
}
