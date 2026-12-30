export interface ProjectEntry {
  name: string;
  /** What it is, in one plain line. */
  what: string;
  where?: string;
  dates?: string;
  people?: string[];
  to: string;
}

/** The Projects page, in reading order. Each room's own page lives in src/pages. */
export const projects: ProjectEntry[] = [
  {
    name: "MuseLab",
    what: "Multi-agent literary intelligence platform",
    dates: "March – June 2026",
    to: "/projects/muselab",
  },
  {
    name: "Echo",
    what: "Poetry visualization",
    where: "CS146J, Stanford University",
    dates: "2024 – 2025",
    people: ["Clare Lei", "Rita Xiang"],
    to: "/projects/echo",
  },
  {
    name: "Nommi",
    what: "Social food recommender",
    where: "CS278, Stanford University",
    dates: "Spring 2026",
    people: ["Aditya Garg", "Alexis Young"],
    to: "/projects/nommi",
  },
  { name: "Restie", what: "Digital hobby companion", to: "https://restie.vercel.app" },
  { name: "Rooted", what: "Decision tracker for PMs", to: "/projects/rooted" },
];

export const research: ProjectEntry[] = [
  {
    name: "Differ",
    what: "A platform for experiential computing",
    where: "Delta Lab, Northwestern University",
    dates: "December 2023 – September 2025",
    people: ["Jiachen He", "Prof. Haoqi Zhang"],
    to: "/projects/differ",
  },
  {
    name: "The Illusion of 5 Stars",
    what: "Cross-city rating calibration and visibility disparities on Airbnb",
    where: "CS 281, Stanford University",
    dates: "Spring 2026",
    to: "/projects/airbnb-rating-calibration",
  },
  {
    name: "The Sound of a Sonnet",
    what: "Poem-to-song recommendation with pseudo-supervision",
    where: "CS 229, Stanford University",
    dates: "Spring 2026",
    people: ["Cheney Sang", "Amelia Sarah Bloom"],
    to: "/projects/poem-to-song",
  },
  {
    name: "Aid Allocation as a POMDP",
    what: "Planning food and housing assistance under a shared budget",
    where: "Decision Making Under Uncertainty, Stanford University",
    dates: "Spring 2026",
    people: ["Abi Lopez"],
    to: "/projects/pomdp-aid-allocation",
  },
];
