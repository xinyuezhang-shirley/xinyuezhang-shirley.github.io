import { artworks } from "@/content/creative";
import pictures from "@/content/pictures.json";
import type { fetchPublishedArtworks } from "@/lib/studioApi";

/** On wires from the ceiling, on a plinth, in a sheet of glass, or on the wall at the end of the room */
type How = "hang" | "ground" | "glass" | "wall";

export interface Work {
  slug: string;
  title: string;
  /** Medium and date */
  facts: string;
  text: string;
  alt: string;
  /** In the hall */
  small: string;
  original: string;
  /** Up close */
  large: string;
  ratio: number;
  /** Which room it is in */
  room: number;
  how: How;
  /** -1 left of the path, 1 right, 0 in the middle */
  side: number;
  /** Its height; the view is about 3 high where you stop */
  tall: number;
  /** Its middle, above or below your eye, when it hangs */
  y: number;
  /** Stands on the floor against the wall */
  low: boolean;
  /** Drawn without its background, on one thread */
  cutout: boolean;
}

type Place = [slug: string, how: How, side: number, tall: number, y: number | "low", text?: string];
interface Room {
  /** Its paint, floor, ceiling and light */
  tones: { wall: string; floor: string; ceiling: string; light: string };
  /** How bright the ceiling light is, 0 to 1 */
  bright: number;
  /** Whether a doorway leads on */
  door: boolean;
  pieces: Place[];
}

/**
 * The museum: a room for each mood. Pieces in the room come first, left and right in turn, then
 * the ones on its end wall. Heights are part of the mood: soft pieces float, sad ones have sunk
 * to the floor, holy ones hang above you.
 * Without words here, a piece shows its description from content/creative.ts.
 *
 * "Am I Pretty Now" is left out: its file is a copy of "I Feel My Soul Rotting Away".
 */
export const rooms: Room[] = [
  // Tender
  {
    tones: { wall: "#dcaaa6", floor: "#b98a80", ceiling: "#f3e4dc", light: "#fff1e0" },
    bright: 1,
    door: true,
    pieces: [
      ["surrender", "glass", -1, 1.6, 0],
      ["two-hundred-fifty", "hang", 1, 1.4, 0.42, "Alfred from Hetalia, drawn for his birthday."],
      ["li-qi", "ground", -1, 1.45, 0, "A scrapbook collage for Sara."],
      ["commission-3", "hang", 1, 1.35, 0.3],
      ["commission-2", "hang", -1, 1.35, 0.55],
      ["commission-1", "wall", -1, 1.75, 0.2],
      ["commission-4", "wall", 1, 1.75, 0.2],
    ],
  },
  // Longing
  {
    tones: { wall: "#6b2947", floor: "#3a1b29", ceiling: "#3b1a2a", light: "#ffb9c6" },
    bright: 0.75,
    door: true,
    pieces: [
      ["romemok", "hang", -1, 1.35, 0.45, "William and Est on a record, among daisies."],
      ["love-me-hate-me", "ground", 1, 1.45, 0],
      ["ocean-eyes", "hang", -1, 1.1, 0.6, "A study of William's eyes."],
      ["my-bside", "wall", -1, 1.6, 0.15, "Vernon from Seventeen, in two lights."],
      ["describe-what-you-see", "wall", 1, 1.85, 0.15],
    ],
  },
  // Sinking
  {
    tones: { wall: "#27508c", floor: "#15294d", ceiling: "#142a50", light: "#b9d3ff" },
    bright: 0.7,
    door: true,
    pieces: [
      ["soul-rotting", "ground", -1, 1.75, 0, "A self-portrait."],
      ["empty-empty-empty", "ground", 1, 1.45, 0, "A New Year collage, with a page from my notes app."],
      ["creep", "ground", -1, 1.35, 0, "A collage around the lyrics of Radiohead's “Creep”."],
      ["mycoto", "wall", -1, 2, "low"],
      ["mycoto-shapeshift", "wall", 1, 1.6, "low", "Mycoto, twice."],
    ],
  },
  // Blood
  {
    tones: { wall: "#5d0c12", floor: "#1f0709", ceiling: "#1a0506", light: "#ff8f7a" },
    bright: 0.5,
    door: true,
    pieces: [
      ["age-younger", "hang", 1, 1.6, 0.3, "A portrait in purple light."],
      ["ivan", "wall", -1, 2.5, "low"],
      ["zheng-bei-x-jiang-xiaohai", "wall", 1, 2, 0.5],
    ],
  },
  // Divine
  {
    tones: { wall: "#7a5c26", floor: "#2b2110", ceiling: "#1d160b", light: "#ffe2a0" },
    bright: 0.65,
    door: false,
    pieces: [
      ["fear-me", "hang", -1, 1.55, 0.5],
      ["journey-towards-death", "hang", 1, 1.45, 0.4, "A knight in a crown, with an orbit around her."],
      ["oc-emblems", "glass", -1, 1.2, 0, "Name marks for my characters Jiyoung, Zion, Mycoto and Kyren."],
      ["ioakun-mycoto-marks", "glass", 1, 1.15, 0, "Wordmarks for Ioakun and Mycoto."],
      ["zion-again", "ground", -1, 1.4, 0, "Zion, in white static."],
      ["zion-introduction", "wall", 0, 2.35, 0.55],
    ],
  },
];

const sizes = pictures.art as Record<string, { width: number; height: number }>;
const file = (slug: string, end = "") => `/media/creative/art/${slug}${end}.webp`;

export const works = rooms.flatMap(({ pieces }, room) =>
  pieces.map(([slug, how, side, tall, y, text]): Work => {
    const art = artworks.find((item) => item.slug === slug)!;
    const { width, height } = sizes[slug];
    return {
      slug,
      title: art.title,
      facts: `${art.medium}, ${art.date}`,
      text: text ?? art.description,
      alt: `${art.title}. ${text ?? art.description}`,
      small: file(slug, "-s"),
      original: art.image,
      large: file(slug),
      ratio: width / height,
      room,
      how,
      side,
      tall,
      y: typeof y === "number" ? y : 0,
      low: y === "low",
      cutout: slug === "romemok",
    };
  }),
);

/** The works in walking order, with newly published ones among the free pieces of the first room. */
export function withPublished(more: Work[]): Work[] {
  const at = works.findIndex(({ how }) => how === "wall");
  return [...works.slice(0, at), ...more, ...works.slice(at)];
}

type Published = Awaited<ReturnType<typeof fetchPublishedArtworks>>["items"];

/** Pieces published from the owner studio. They hang in the first room. */
export const publishedWorks = (items: Published): Work[] =>
  items
    .filter((item) => item.slug && item.image_url && !artworks.some((a) => a.slug === item.slug))
    .map((item, index) => {
      const year = item.year ?? (item.published_at && new Date(item.published_at).getFullYear());
      return {
        slug: item.slug,
        title: item.title || "Untitled",
        facts: [item.medium || "Digital Art", year].filter(Boolean).join(", "),
        text: item.description || "",
        alt: item.title || "Untitled",
        small: item.image_url!,
        original: item.image_url!,
        large: item.image_url!,
        ratio: item.width && item.height ? item.width / item.height : 3 / 4,
        room: 0,
        how: "hang",
        side: index % 2 ? -1 : 1,
        tall: 1.4,
        y: 0.35,
        low: false,
        cutout: false,
      };
    });
