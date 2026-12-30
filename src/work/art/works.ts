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
  /** What it is painted on; the hall takes this color as you pass */
  ground: string;
}

/**
 * The order of the hall, entrance first, and the words on each glass.
 * Without words here, a piece shows its description from content/creative.ts.
 *
 * "Am I Pretty Now" is left out: its file is a copy of "I Feel My Soul Rotting Away".
 */
const hall: [slug: string, text?: string][] = [
  ["surrender"],
  ["commission-3"],
  ["commission-1"],
  ["two-hundred-fifty", "Alfred from Hetalia, drawn for his birthday."],
  ["commission-4"],
  ["commission-2"],
  ["love-me-hate-me"],
  ["li-qi", "A scrapbook collage for Sara."],
  ["romemok", "William and Est on a record, among daisies."],
  ["describe-what-you-see"],
  ["ocean-eyes", "A study of William's eyes."],
  ["empty-empty-empty", "A New Year collage, with a page from my notes app."],
  ["mycoto"],
  ["soul-rotting", "A self-portrait."],
  ["creep", "A collage around the lyrics of Radiohead's “Creep”."],
  ["mycoto-shapeshift", "Mycoto, twice."],
  ["my-bside", "Vernon from Seventeen, in two lights."],
  ["oc-emblems", "Name marks for my characters Jiyoung, Zion, Mycoto and Kyren."],
  ["ioakun-mycoto-marks", "Wordmarks for Ioakun and Mycoto."],
  ["zheng-bei-x-jiang-xiaohai"],
  ["age-younger", "A portrait in purple light."],
  ["ivan"],
  ["journey-towards-death", "A knight in a crown, with an orbit around her."],
  ["zion-again", "Zion, in white static."],
  ["fear-me"],
];
/** Alone on the far wall, in sight the whole way. */
const farWall = "zion-introduction";

const sizes = pictures.art as Record<string, { width: number; height: number; ground: string }>;
const file = (slug: string, end = "") => `/media/creative/art/${slug}${end}.webp`;

function work(slug: string, text?: string): Work {
  const art = artworks.find((item) => item.slug === slug)!;
  const { width, height, ground } = sizes[slug];
  return {
    slug,
    title: art.title,
    facts: `${art.medium}, ${art.date}`,
    text: text ?? art.description,
    alt: `${art.title}. ${text ?? art.description}`,
    small: file(slug, "-s"),
    large: file(slug),
    ratio: width / height,
    ground,
  };
}

export const works = hall.map(([slug, text]) => work(slug, text));
export const finale: Work = { ...work(farWall), ground: "#4d3e2f" };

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
        ground: "#8a8a8a",
      };
    });
