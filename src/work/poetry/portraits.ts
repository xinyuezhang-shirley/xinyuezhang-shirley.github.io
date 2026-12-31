/** Shirley's self-portraits used in the poetry zine, with their real sizes. */
export interface Portrait {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const portrait = (file: string, width: number, height: number, alt: string): Portrait => ({
  src: `/poetry/portraits/${file}`,
  width,
  height,
  alt,
});

export const portraits = {
  coverReach: portrait(
    "n13-2903.png",
    1024,
    682,
    "Self-portrait with a hand reaching toward the lens and a geometric paper crown",
  ),
  crownHands: portrait(
    "n08-2910.png",
    1024,
    682,
    "Black-and-white self-portrait in a paper crown, hands framing the face",
  ),
  crownHandsColor: portrait(
    "n09-2908.png",
    1024,
    682,
    "The same self-portrait in color, in a dark blue room",
  ),
  crownSepiaSeat: portrait(
    "n22-2951.png",
    576,
    1024,
    "Sepia self-portrait with a paper crown, seated",
  ),
  ruffleLean: portrait("n32-0806.png", 682, 1024, "Self-portrait in a white ruffled blouse"),
  candleClose: portrait("n31-candle-clean.jpg", 948, 568, "Self-portrait lit by a thin candle"),
  crownCake: portrait(
    "n10-2901.png",
    682,
    1024,
    "Self-portrait with paper crown and birthday cake",
  ),
  flameTeeth: portrait(
    "n06-2947-clean.jpg",
    916,
    576,
    "Self-portrait with a lit match held between the teeth",
  ),
  motionBlur: portrait("n15-2571.png", 1024, 682, "Motion-blurred self-portrait"),
  handsFrame: portrait("n25-0813.png", 682, 1024, "Self-portrait with both hands in the hair"),
  ruffleReach: portrait(
    "n27-0814.png",
    682,
    1024,
    "Self-portrait in the same shirt, reaching toward the lens",
  ),
  handReach: portrait(
    "hand-reach.png",
    768,
    1024,
    "Self-portrait half in shadow behind a blurred hand",
  ),
  crownGlance: portrait(
    "n14-2904.png",
    682,
    1024,
    "Overexposed black-and-white self-portrait with a paper crown, glancing over the shoulder",
  ),
  crownHeld: portrait(
    "n03-2918.png",
    576,
    1024,
    "Self-portrait looking straight through a paper crown",
  ),
} satisfies Record<string, Portrait>;
