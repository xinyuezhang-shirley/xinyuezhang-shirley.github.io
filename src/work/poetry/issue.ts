import type { Portrait } from "./portraits";
import { portraits } from "./portraits";

/**
 * The running order. `live` is the phrase in each poem that is underlined and does what
 * it says when pressed; it must match the poem's own text in content/creative.ts exactly.
 */
export interface Page {
  slug: string;
  title: string;
  live?: string;
  photo?: Portrait;
}

export const pages: Page[] = [
  {
    slug: "poetry",
    title: "Poetry",
    live: "break you and change you",
    photo: portraits.crownHands,
  },
  {
    slug: "that-flowers-fall",
    title: "That Flowers Fall",
    live: "flowers fall as well",
    photo: portraits.crownSepiaSeat,
  },
  { slug: "alone-in-the-landscape", title: "Alone in the Landscape" },
  {
    slug: "love-is-the-language-of-strangers",
    title: "Love is the Language of Strangers",
    live: "the language of strangers",
    photo: portraits.ruffleLean,
  },
  {
    slug: "romantic-death-linguistic-tragedy",
    title: "Romantic Death — Linguistic Tragedy",
    live: "willingly close",
    photo: portraits.candleClose,
  },
  { slug: "happy-birthday", title: "Happy Birthday", live: "primes", photo: portraits.crownCake },
  {
    slug: "ode-to-life",
    title: "Ode to Life",
    live: "certainly forever",
    photo: portraits.flameTeeth,
  },
  {
    slug: "sleepless",
    title: "Sleepless",
    live: "lock the whispers away",
    photo: portraits.motionBlur,
  },
  {
    slug: "the-silent-thief",
    title: "The Silent Thief",
    live: "shattered myself",
    photo: portraits.handsFrame,
  },
  { slug: "fear", title: "Fear", live: "gazes back", photo: portraits.handReach },
  {
    slug: "the-renaissance-man",
    title: "The Renaissance Man",
    live: "frees it",
    photo: portraits.crownGlance,
  },
];

export const pageFor = (slug: string) => pages.find((page) => page.slug === slug)!;
