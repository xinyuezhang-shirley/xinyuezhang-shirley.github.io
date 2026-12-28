import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import type { HomeRoom } from "@/content/home";

export type MirrorRoom = HomeRoom & { image: string };

/** Which part of the portrait each mirror catches before it turns. */
const PORTRAIT_FRAGMENTS = ["40% 42%", "62% 8%", "44% 62%", "78% 22%"];

const TURN = { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const };

interface MirrorFieldProps {
  rooms: MirrorRoom[];
  /** While true, every mirror still reflects the portrait. */
  facingPortrait: boolean;
  portraitSrc: string;
  onLook: (room: MirrorRoom, mirror: HTMLElement) => void;
  onLookAway: () => void;
}

export function MirrorField({
  rooms,
  facingPortrait,
  portraitSrc,
  onLook,
  onLookAway,
}: MirrorFieldProps) {
  return (
    <ul className="home-mirrors">
      {rooms.map((room, i) => (
        <li key={i} className="home-mirror" data-slot={i}>
          <Link
            to={room.to}
            className="home-mirror__link"
            aria-label={`${room.title}: ${room.line}`}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") onLook(room, e.currentTarget);
            }}
            onPointerLeave={onLookAway}
            onFocus={(e) => {
              if (e.currentTarget.matches(":focus-visible")) onLook(room, e.currentTarget);
            }}
            onBlur={onLookAway}
          >
            <span className="home-mirror__glass">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={facingPortrait ? "portrait" : room.to}
                  className="home-mirror__face"
                  initial={{ rotateY: -90, opacity: 0.4 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  exit={{ rotateY: 90, opacity: 0.4 }}
                  transition={{ ...TURN, delay: i * 0.07 }}
                >
                  {facingPortrait ? (
                    <span
                      className="home-mirror__portrait"
                      style={{
                        backgroundImage: `url(${portraitSrc})`,
                        backgroundPosition: PORTRAIT_FRAGMENTS[i],
                      }}
                    />
                  ) : (
                    <img src={room.image} alt="" className="home-mirror__image" />
                  )}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="home-mirror__label">{room.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
