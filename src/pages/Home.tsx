import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { philosophy } from "@/content/about";
import { homeMirrorImages, homeSides, type HomeSide, type SideId } from "@/content/home";
import { MirrorField, type MirrorRoom } from "@/work/home/MirrorField";
import "@/work/home/home.css";

const PORTRAIT_SRC = "/photography/Zhang_hero-portrait.jpg";
/** How long the mirrors hold the portrait before they first turn. */
const PORTRAIT_HOLD_MS = 900;

/** Splits the About statement around each side's phrase, keeping the words as written. */
function splitStatement(text: string, sides: HomeSide[]) {
  const parts: { text: string; side?: SideId }[] = [];
  let rest = text;
  for (const side of sides) {
    const at = rest.indexOf(side.phrase);
    if (at === -1) continue;
    parts.push({ text: rest.slice(0, at) }, { text: side.phrase, side: side.id });
    rest = rest.slice(at + side.phrase.length);
  }
  parts.push({ text: rest });
  return parts;
}

const statementParts = splitStatement(philosophy.statement, homeSides);

export default function Home() {
  const reduceMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const [sideId, setSideId] = useState<SideId>("engineer");
  const [held, setHeld] = useState(true);
  const [look, setLook] = useState<{ room: MirrorRoom; originY: number } | null>(null);

  const side = homeSides.find((s) => s.id === sideId) ?? homeSides[0];
  const mirrorRooms = useMemo(
    () => side.rooms.filter((room): room is MirrorRoom => Boolean(room.image)),
    [side],
  );

  useEffect(() => {
    const turn = window.setTimeout(() => setHeld(false), PORTRAIT_HOLD_MS);
    // Warm the other sides so a turn never reveals an empty mirror.
    const warm = window.setTimeout(() => {
      homeMirrorImages.forEach((src) => {
        new Image().src = src;
      });
    }, PORTRAIT_HOLD_MS * 2);
    return () => {
      window.clearTimeout(turn);
      window.clearTimeout(warm);
    };
  }, []);

  const choose = (id: SideId) => {
    setHeld(false);
    setLook(null);
    setSideId(id);
  };

  const lookInto = (room: MirrorRoom, mirror: HTMLElement) => {
    const portrait = portraitRef.current?.getBoundingClientRect();
    if (!portrait) return;
    const rect = mirror.getBoundingClientRect();
    setHeld(false);
    setLook({ room, originY: Math.round(rect.top + rect.height / 2 - portrait.top) });
  };

  /** Reflections slide against the pointer, the way a real mirror does. */
  const tilt = (e: PointerEvent<HTMLElement>) => {
    const hero = heroRef.current;
    if (!hero || e.pointerType !== "mouse") return;
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty("--tilt-x", String((e.clientX - rect.left) / rect.width - 0.5));
    hero.style.setProperty("--tilt-y", String((e.clientY - rect.top) / rect.height - 0.5));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="home">
        <section ref={heroRef} className="home-hero" onPointerMove={tilt}>
          <div ref={portraitRef} className="home-portrait">
            <img src={PORTRAIT_SRC} alt="Shirley Zhang" className="home-portrait__photo" />
            <AnimatePresence>
              {look && (
                <motion.div
                  key={look.room.to}
                  className="home-look"
                  data-testid="home-look"
                  aria-hidden="true"
                  initial={
                    reduceMotion
                      ? { opacity: 0 }
                      : { clipPath: `circle(0% at 0% ${look.originY}px)` }
                  }
                  animate={
                    reduceMotion
                      ? { opacity: 1 }
                      : { clipPath: `circle(150% at 0% ${look.originY}px)` }
                  }
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { clipPath: `circle(0% at 0% ${look.originY}px)` }
                  }
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <img src={look.room.image} alt="" className="home-look__image" />
                  <p className="home-look__line">{look.room.line}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="home-hero__body container">
            <h1 className="sr-only">Shirley (Xinyue) Zhang</h1>
            <div className="home-name">
              <span className="home-name__line" aria-hidden="true">
                Shirley
              </span>

              <div className="home-sides" role="group" aria-label="Choose what the mirrors show">
                {homeSides.map((s, i) => (
                  <span key={s.id}>
                    <button
                      type="button"
                      className="home-sides__button"
                      aria-pressed={s.id === sideId}
                      onClick={() => choose(s.id)}
                    >
                      {s.label}
                      {s.id === sideId && (
                        <motion.span layoutId="home-side-mark" className="home-sides__mark" />
                      )}
                    </button>
                    {i < homeSides.length - 1 && <span aria-hidden="true">,</span>}
                  </span>
                ))}
              </div>

              <span className="home-name__line home-name__line--last" aria-hidden="true">
                Zhang
                <span className="home-name__given">(Xinyue)</span>
              </span>
            </div>

            <MirrorField
              rooms={mirrorRooms}
              facingPortrait={held && !reduceMotion}
              portraitSrc={PORTRAIT_SRC}
              onLook={lookInto}
              onLookAway={() => setLook(null)}
            />

            <p className="home-hero__now">M.S. Computer Science, Stanford University</p>
          </div>
        </section>

        <section className="home-index container" aria-label="Everything on this site">
          <p className="home-statement">
            {statementParts.map((part) =>
              part.side ? (
                <button
                  key={part.text}
                  type="button"
                  className="home-statement__phrase"
                  aria-pressed={part.side === sideId}
                  onClick={() => choose(part.side as SideId)}
                >
                  {part.text}
                </button>
              ) : (
                <span key={part.text}>{part.text}</span>
              ),
            )}
          </p>

          <motion.ul
            key={side.id}
            className="home-rooms"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
          >
            {side.rooms.map((room) => (
              <li key={room.to}>
                <Link to={room.to} className="home-room">
                  <span className="home-room__title">{room.title}</span>
                  <span className="home-room__line">{room.line}</span>
                  {room.when && <span className="home-room__when">{room.when}</span>}
                </Link>
              </li>
            ))}
          </motion.ul>
        </section>
      </div>
    </MotionConfig>
  );
}
