import { artworks } from "@/content/creative";
import pictures from "@/content/pictures.json";
import type { fetchPublishedArtworks } from "@/lib/studioApi";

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
  /** Its height in the hall; 1 is about 1.2 m */
  tall: number;
}

/**
 * The order of the hall, entrance first: how tall each piece hangs, and its words. They hang
 * in pairs, so keep neighbors different in size.
 * Without words here, a piece shows its description from content/creative.ts.
 *
 * "Am I Pretty Now" is left out: its file is a copy of "I Feel My Soul Rotting Away".
 */
const hall: [slug: string, tall: number, text?: string][] = [
  ["surrender", 1.3],
  ["commission-3", 0.75],
  ["commission-1", 1.05],
  ["two-hundred-fifty", 0.85, "Alfred from Hetalia, drawn for his birthday."],
  ["commission-4", 0.62],
  ["commission-2", 0.9],
  ["love-me-hate-me", 1.35],
  ["li-qi", 0.62, "A scrapbook collage for Sara."],
  ["romemok", 0.95, "William and Est on a record, among daisies."],
  ["describe-what-you-see", 1.45],
  ["ocean-eyes", 0.5, "A study of William's eyes."],
  ["empty-empty-empty", 0.9, "A New Year collage, with a page from my notes app."],
  ["mycoto", 1.4],
  ["soul-rotting", 0.7, "A self-portrait."],
  ["creep", 1.05, "A collage around the lyrics of Radiohead's “Creep”."],
  ["mycoto-shapeshift", 0.95, "Mycoto, twice."],
  ["my-bside", 0.62, "Vernon from Seventeen, in two lights."],
  ["oc-emblems", 0.6, "Name marks for my characters Jiyoung, Zion, Mycoto and Kyren."],
  ["ioakun-mycoto-marks", 0.5, "Wordmarks for Ioakun and Mycoto."],
  ["zheng-bei-x-jiang-xiaohai", 1.5],
  ["age-younger", 0.75, "A portrait in purple light."],
  ["ivan", 0.95],
  ["journey-towards-death", 1.35, "A knight in a crown, with an orbit around her."],
  ["zion-again", 0.8, "Zion, in white static."],
  ["fear-me", 1.2],
];
/** Alone on the far wall, in sight the whole way. */
const farWall = "zion-introduction";

const sizes = pictures.art as Record<string, { width: number; height: number }>;
const file = (slug: string, end = "") => `/media/creative/art/${slug}${end}.webp`;

function work(slug: string, tall: number, text?: string): Work {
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
    tall,
  };
}

export const works = hall.map(([slug, tall, text]) => work(slug, tall, text));
export const finale: Work = work(farWall, 2.3);

type Published = Awaited<ReturnType<typeof fetchPublishedArtworks>>["items"];

/** Pieces published from the owner studio, which hang after the ones above. */
export const publishedWorks = (items: Published): Work[] =>
  items
    .filter((item) => item.slug && item.image_url && !artworks.some((a) => a.slug === item.slug))
    .map((item) => {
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
        tall: 1,
      };
    });
