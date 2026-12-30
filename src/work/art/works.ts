import { artworks } from "@/content/creative";
import pictures from "@/content/pictures.json";
import type { fetchPublishedArtworks } from "@/lib/studioApi";

/** On wires from above, on the ground, or in a sheet of glass */
type How = "hang" | "ground" | "glass";

export interface Work {
  slug: string;
  title: string;
  /** Medium and date */
  facts: string;
  text: string;
  alt: string;
  /** In the hall */
  small: string;
  /** Up close */
  large: string;
  ratio: number;
  /** Which of the moods it belongs to */
  mood: number;
  how: How;
  /** Its height; the view is about 2.8 high where you stop */
  tall: number;
  /** Its middle, left or right of the path */
  x: number;
  /** Its middle, above or below your eye, when it hangs */
  y: number;
  /** How far behind the first piece of its mood */
  back: number;
  /** Drawn without its background, on one thread */
  cutout: boolean;
}

type Place = [slug: string, how: How, tall: number, x: number, y: number, back: number, text?: string];
interface Mood {
  /** The colors you walk through: far away, overhead, the ground, lettering and wires, the light */
  air: { haze: string; sky: string; ground: string; ink: string; beam: string };
  /** x, how far back, width, strength */
  beams: [number, number, number, number][];
  pieces: Place[];
}

/**
 * The walk, grouped by feeling. Heights are part of it: soft pieces float, sad ones have sunk
 * to the ground, holy ones hang above you.
 * Without words here, a piece shows its description from content/creative.ts.
 *
 * "Am I Pretty Now" is left out: its file is a copy of "I Feel My Soul Rotting Away".
 */
export const moods: Mood[] = [
  // Tender
  {
    air: { haze: "#efd3c9", sky: "#d9a8ab", ground: "#c98f8d", ink: "#4a2527", beam: "#fff0dd" },
    beams: [[-1.2, 1.4, 2.6, 0.16], [2.2, 3.4, 3, 0.12]],
    pieces: [
      ["surrender", "glass", 1.6, -0.98, 0, 0],
      ["commission-3", "hang", 1.2, 0.98, 0.62, 0.5],
      ["two-hundred-fifty", "hang", 1.3, -1.5, 0.58, 2.2, "Alfred from Hetalia, drawn for his birthday."],
      ["commission-1", "hang", 1.45, 2.2, 0.0, 1.9],
      ["commission-4", "hang", 1.2, -0.9, 0.35, 3.2],
      ["commission-2", "hang", 1.25, 0.78, 0.8, 3.7],
      ["li-qi", "ground", 1.35, -1.15, 0, 5.2, "A scrapbook collage for Sara."],
    ],
  },
  // Longing
  {
    air: { haze: "#4b1f35", sky: "#14060f", ground: "#1a0812", ink: "#f1d9df", beam: "#e2647f" },
    beams: [[0.9, 1, 3.2, 0.5], [-1.6, 2.6, 2.4, 0.35], [1.8, 4.4, 2.2, 0.3]],
    pieces: [
      ["romemok", "hang", 1.45, -1.1, 0.5, 0, "William and Est on a record, among daisies."],
      ["my-bside", "hang", 1.3, 1.25, 0, 0.6, "Vernon from Seventeen, in two lights."],
      ["love-me-hate-me", "ground", 1.35, -1.25, 0, 4.7],
      ["ocean-eyes", "hang", 1.05, 0.05, 1.22, 2.7, "A study of William's eyes."],
      ["describe-what-you-see", "hang", 1.7, 1.4, 0.1, 3.7],
    ],
  },
  // Sinking
  {
    air: { haze: "#23406f", sky: "#0b1a3b", ground: "#0b1730", ink: "#dbe6fb", beam: "#7fa8ee" },
    beams: [[-0.9, 0.5, 3, 0.42], [-1.9, 6, 1.9, 0.6]],
    pieces: [
      ["soul-rotting", "ground", 1.75, -1.15, 0, 0, "A self-portrait."],
      ["empty-empty-empty", "ground", 1.3, 1.35, 0, 0.7, "A New Year collage, with a page from my notes app."],
      ["mycoto-shapeshift", "ground", 1.3, 1.45, 0, 3.7, "Mycoto, twice."],
      ["mycoto", "ground", 1.95, -1.4, 0, 2.7],
      ["creep", "ground", 1.3, -1.9, 0, 6, "A collage around the lyrics of Radiohead's “Creep”."],
    ],
  },
  // Blood
  {
    air: { haze: "#2c0509", sky: "#070102", ground: "#0b0203", ink: "#e9c5c0", beam: "#c3202a" },
    beams: [[-0.9, 0.5, 3.2, 0.5], [1.4, 1.8, 2.2, 0.3]],
    pieces: [
      ["ivan", "ground", 2.3, -1.1, 0, 0],
      ["zheng-bei-x-jiang-xiaohai", "hang", 1.75, 1.2, 0.35, 1],
      ["age-younger", "hang", 1.45, -0.95, 0.1, 3.3, "A portrait in purple light."],
    ],
  },
  // Divine
  {
    air: { haze: "#4a3a20", sky: "#0c0a08", ground: "#0f0c08", ink: "#f2e5c6", beam: "#f1cf86" },
    beams: [[0, 6.4, 5.6, 0.75], [0, 6.5, 3, 0.45]],
    pieces: [
      ["fear-me", "hang", 1.5, -1.2, 0.6, 0],
      ["journey-towards-death", "hang", 1.45, 1.35, 0.4, 0.9, "A knight in a crown, with an orbit around her."],
      ["oc-emblems", "glass", 1.05, -1.15, 0, 2.3, "Name marks for my characters Jiyoung, Zion, Mycoto and Kyren."],
      ["ioakun-mycoto-marks", "glass", 0.95, 1.5, 0, 3.2, "Wordmarks for Ioakun and Mycoto."],
      ["zion-again", "ground", 1.0, 1.35, 0, 6.3, "Zion, in white static."],
      ["zion-introduction", "hang", 2.2, 0, 0.9, 6.6],
    ],
  },
];

const sizes = pictures.art as Record<string, { width: number; height: number }>;
const file = (slug: string, end = "") => `/media/creative/art/${slug}${end}.webp`;

const laid = moods.flatMap(({ pieces }, mood) =>
  pieces.map(([slug, how, tall, x, y, back, text]): Work => {
    const art = artworks.find((item) => item.slug === slug)!;
    const { width, height } = sizes[slug];
    return {
      slug,
      title: art.title,
      facts: `${art.medium}, ${art.date}`,
      text: text ?? art.description,
      alt: `${art.title}. ${text ?? art.description}`,
      small: file(slug, "-s"),
      large: file(slug),
      ratio: width / height,
      mood,
      how,
      tall,
      x,
      y,
      back,
      cutout: slug === "romemok",
    };
  }),
);
export const works = laid.slice(0, -1);
/** Zion ends the walk. */
export const finale = laid[laid.length - 1];

type Published = Awaited<ReturnType<typeof fetchPublishedArtworks>>["items"];

/** Pieces published from the owner studio. They hang along the Tender walk, behind its last piece. */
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
        large: item.image_url!,
        ratio: item.width && item.height ? item.width / item.height : 3 / 4,
        mood: 0,
        how: "hang",
        tall: 1.3,
        x: index % 2 ? 1 : -1,
        y: 0.3,
        back: 6.3 + index * 1.3,
        cutout: false,
      };
    });
