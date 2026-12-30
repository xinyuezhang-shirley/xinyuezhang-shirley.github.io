import type { CSSProperties } from "react";
import type { Paper } from "./jobs";

/**
 * The materials: paper, tape, labels, clips. Every image is a cut-out of a real-looking
 * material from Shirley's own set; one light falls from the upper left.
 * One scale throughout: 63.5px is an inch, so letter paper is 500 x 647.
 */
export const media = (name: string) => `/media/work-folder/${name}.webp`;

const surface: Record<Paper, string> = {
  K: "s-K2",
  G: "s-G2",
  M: "s-M",
  C: "s-C2",
  P: "s-P2",
  L: "s-L",
};
export const sheet: Partial<Record<Paper, string>> = {
  P: "answer-P2",
  C: "loose-C2",
  G: "loose-G",
  M: "loose-M",
};
export const color: Record<Paper, string> = {
  K: "#000",
  G: "#2e2f31",
  M: "#8a8d91",
  C: "#c4c6c8",
  P: "#f1f1ef",
  L: "#d1f06a",
};
export const isDark = (paper: Paper) => paper === "K" || paper === "G";
export const LETTER = [500, 647] as const;

export const at = (left: number, top: number, width?: number, height?: number, turn?: number) =>
  ({
    left,
    top,
    width,
    height,
    ...(turn && { transform: `rotate(${turn}deg)` }),
  }) as CSSProperties;

export const material = (paper: Paper, position = "0 0", size = "1440px auto") =>
  `${color[paper]} url(${media(surface[paper])}) ${position} / ${size}`;
