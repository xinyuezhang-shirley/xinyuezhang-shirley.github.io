import pictures from "@/content/pictures.json";
import { photoCollections, printKind, type PhotoCollectionData } from "./collections";

export interface Print {
  id: string;
  /** In the field */
  small: string;
  /** In your hand */
  large: string;
  video?: string;
  alt: string;
  /** Written on the back */
  note: string;
  series: string;
  /** The color behind the series */
  tint: string;
  /** Its place in the series, "2/6" */
  count: string;
  /** Date and exposure, from the file itself; missing when the file has none */
  lab: string[];
  width: number;
  height: number;
}

/** The color of the wet glass behind each series. Neighbors stay close, so the change is slow. */
const tints: Record<string, string> = {
  "through-glass": "#a3abb0",
  "salt-light": "#c79c84",
  "one-roll": "#b98a8c",
  "shore-light": "#7596b8",
  "close-looking": "#8d9e8a",
  "lantern-night": "#b0704f",
  raye: "#9d5f8c",
  "bodies-keep-time": "#8a8a96",
  suspended: "#5f94b5",
  "city-lines": "#a98c62",
  stanford: "#c08f58",
  facing: "#a37f86",
};

/** Names on the film edge, by collection id. */
const seriesNames: Record<string, string> = {
  "through-glass": "Glass",
  "salt-light": "Beach",
  "one-roll": "One roll",
  "shore-light": "Lake",
  "close-looking": "Food",
  "lantern-night": "Festival",
  raye: "Raye",
  "bodies-keep-time": "Dance",
  suspended: "Motion",
  "city-lines": "City",
  stanford: "Stanford",
  facing: "Portraits",
};

const notes: Record<string, string> = {
  portal: "A hand on fogged glass",
  hello: "A mirror held up to the sky",
  "coca-cola": "Coca-Cola, through the windows",
  "michelle-beach": "Michelle at the beach",
  "shiny-beach": "The same beach, without Michelle",
  "film-day-06": "Just keep on dancing queen",
  "film-day-05": "To be my dancing queen",
  "film-day-04": "I'm living in your dream",
  "film-day-03": "Drunk in love, and now I'm free-falling",
  "film-day-video-01": "Sing my song, it's just you and me",
  "film-day-video-02": "Ashley",
  "film-day-02": "Julia and Grace",
  "film-day-01": "Christine and Bonsai",
  "film-water-01": "Birds on the lake",
  "film-water-02": "One white duck",
  "film-water-03": "The hills behind the lake",
  "film-dusk-01": "Gertie's ice cream, at dusk",
  cabbage: "Cabbage",
  pepper: "The stem of a pepper",
  "bok-choy": "Bok choy",
  cupcake: "Frosting and sprinkles",
  characters: "Lanterns and paper signs",
  "dragon-boat": "The dragon float",
  "raye-02": "Raye, in purple light",
  "raye-06": "Raye, arms up",
  "raye-01": "Raye, one spotlight",
  "raye-03": "Raye, in red light",
  "raye-04": "Raye, and all the hands",
  "raye-05": "Raye, from the crowd",
  "red-dancers": "Three dancers in red",
  "dance-again": "The whole company, arms out",
  "dance-cluster": "The whole company, reaching",
  "dance-leap": "A leap, blurred",
  "dance-trail": "Long exposure, with a light",
  "dance-arc": "Long exposure, one arc of light",
  "pool-jump": "Off the blocks",
  butterfly: "Butterfly",
  "car-blur": "The solar car, panning",
  "blurry-petals": "Throwing petals",
  train: "The L, from below",
  texture: "Red steel, yellow paint",
  anna: "Anna",
  "stanford-11": "Through the arch, Main Quad",
  "stanford-01": "Arches and one palm",
  "stanford-10": "Looking up at the roof",
  "stanford-13": "Two roofs and the ivy",
  "stanford-04": "A sharp corner",
  "stanford-06": "The red staircase, behind glass",
  "stanford-12": "Memorial Church",
  "stanford-02": "A roofline",
  "stanford-03": "Under the eaves",
  "stanford-05": "Concrete and green glass",
  "stanford-07": "Morning on the windows",
  "stanford-08": "Balconies",
  "stanford-09": "One corner, all sky",
  molly: "Molly",
  "we-the-people": "We the People",
  "portrait-shutter": "Behind the keys",
  deer: "Moving, in magenta",
  "hero-portrait": "Hands in hair",
};

type Facts = {
  width: number;
  height: number;
  taken?: string;
  camera?: string;
  f?: number;
  shutter?: string;
  mm?: number;
  iso?: number;
};
const facts = pictures.photo as Record<string, Facts>;

function lab({ taken, camera, mm, f, shutter, iso }: Facts): string[] {
  if (!taken) return [];
  const day = new Date(`${taken}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return [`${day}  ${camera}`, `${mm}mm  f/${f}  ${shutter}${iso ? `  ISO ${iso}` : ""}`];
}

export function printsFrom(collections: PhotoCollectionData[]): Print[] {
  return collections.flatMap((collection) =>
    collection.prints.map((print, index) => {
      const known = facts[print.id];
      return {
        id: print.id,
        small: known ? `/media/creative/photo/${print.id}-s.webp` : print.src,
        large: known ? `/media/creative/photo/${print.id}.webp` : print.src,
        video: printKind(print) === "video" ? print.src : undefined,
        alt: print.alt,
        note: notes[print.id] ?? print.caption ?? "",
        series: seriesNames[collection.id] ?? collection.title,
        tint: tints[collection.id] ?? "#a3abb0",
        count: `${index + 1}/${collection.prints.length}`,
        lab: known ? lab(known) : [],
        width: known?.width ?? 1500,
        height: known?.height ?? 1200,
      };
    }),
  );
}

export const prints = printsFrom(photoCollections);
