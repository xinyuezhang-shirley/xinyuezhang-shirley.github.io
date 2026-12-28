/**
 * Home — three ways of looking at the same person.
 * `line` copy is written for someone who has never seen the rest of the site.
 */

export type SideId = "engineer" | "researcher" | "daydreamer";

export interface HomeRoom {
  to: string;
  title: string;
  line: string;
  when?: string;
  /** Square crop in /media/home. Rooms with one are eligible for a mirror. */
  image?: string;
}

export interface HomeSide {
  id: SideId;
  label: string;
  /** Exact phrase inside `philosophy.statement` that belongs to this side. */
  phrase: string;
  rooms: HomeRoom[];
}

export const homeSides: HomeSide[] = [
  {
    id: "engineer",
    label: "Engineer",
    phrase: "an AI agent",
    rooms: [
      {
        to: "/work/ironclad",
        title: "Ironclad",
        line: "Turning chat requests into contracts you can trace back to a source",
        when: "2026",
      },
      {
        to: "/work/nommi",
        title: "Nommi",
        line: "Campus food tips that outlive the group chat",
        when: "2026",
        image: "/media/home/nommi.webp",
      },
      {
        to: "/work/muselab",
        title: "MuseLab",
        line: "A workshop that reads your poem closely and never rewrites it",
        when: "2025–26",
        image: "/media/home/muselab.webp",
      },
      {
        to: "/work/echo",
        title: "Echo",
        line: "Paste in your words and watch them drift, orbit and settle",
        when: "2024–25",
        image: "/media/home/echo.webp",
      },
      {
        to: "/work/pwc",
        title: "PwC",
        line: "A team of agents that finds answers and cites where they came from",
        when: "2025",
      },
      {
        to: "/work/tesla",
        title: "Tesla",
        line: "Spotting failing brakes before the warning light does",
        when: "2025",
      },
      {
        to: "/work/systems-signals",
        title: "NU Solar",
        line: "Live signals from a solar race car, for its driver and its crew",
        when: "2023–25",
        image: "/media/home/nu-solar.webp",
      },
    ],
  },
  {
    id: "researcher",
    label: "Researcher",
    phrase: "a research pipeline",
    rooms: [
      {
        to: "/research/differ",
        title: "Differ",
        line: "Seeing where one experience means different things to different people",
        when: "2023–25",
        image: "/media/home/differ.webp",
      },
      {
        to: "/research/airbnb-rating-calibration",
        title: "The Illusion of 5 Stars",
        line: "Why 4.8 stars in Hong Kong isn’t 4.8 stars in Chicago",
        when: "2026",
        image: "/media/home/airbnb.webp",
      },
      {
        to: "/research/poem-to-song",
        title: "The Sound of a Sonnet",
        line: "Teaching a model to find the song that belongs with a poem",
        when: "2026",
        image: "/media/home/poem-to-song.webp",
      },
      {
        to: "/research/pomdp-aid-allocation",
        title: "Aid Allocation",
        line: "Planning food and housing help when the budget can’t reach everyone",
        when: "2026",
        image: "/media/home/pomdp.webp",
      },
    ],
  },
  {
    id: "daydreamer",
    label: "Daydreamer",
    phrase: "a poem",
    rooms: [
      {
        to: "/creative/art",
        title: "Art",
        line: "Digital paintings and the characters who live in them",
        image: "/media/home/art.webp",
      },
      {
        to: "/creative/photography",
        title: "Photography",
        line: "Glass, coast, film, stage, stone and faces",
        image: "/media/home/photography.webp",
      },
      {
        to: "/creative/poetry",
        title: "Poetry",
        line: "Poems in English and Chinese",
        image: "/media/home/poetry.webp",
      },
      {
        to: "/creative/dreams",
        title: "Dreams",
        line: "A map of what keeps coming back at night",
        image: "/media/home/dreams.webp",
      },
      {
        to: "/thoughts",
        title: "Thoughts",
        line: "Short notes left on a desk, where you can leave one too",
      },
    ],
  },
];

export const homeMirrorImages = homeSides.flatMap((side) =>
  side.rooms.flatMap((room) => (room.image ? [room.image] : [])),
);
