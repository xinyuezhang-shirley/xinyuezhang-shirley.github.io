# Art hall and photography field

Shirley chose the movement (2026-12-29): Codrops' Depth Scroll Effects 10 for art and 03 for photography, with details on click.

- **Art, `/creative/art`:** a walk through five moods: tender, longing, sinking, blood, divine. Scrolling walks forward, and the color of the air changes from one mood into the next. Pieces hang on wires, stand on the ground or stand in glass, at heights that fit the mood: soft ones float, sad ones have sunk to the ground, Zion hangs above you at the end. Clicking a picture walks you up to it, with its label and a line about it underneath. Clicking again goes closer.
- **Photography, `/creative/photography`:** white-bordered prints pass through a lens's sharp band in front of one texture, the wet glass from Shirley's photo "Portal". Only its color changes between series. Opening a print brings it out of the field, then turns it over. The back carries a handwritten note and the date and exposure recorded in the file. The series names slide along a film edge at the bottom; drag it or press a name.

## Files

| File                                                    | What it holds                                                         |
| ------------------------------------------------------- | --------------------------------------------------------------------- |
| `src/work/depth/stage.js`                               | The shared WebGL2 canvas, picture loading, pointer and frame loop     |
| `src/work/art/works.ts`                                 | The moods: colors, light, and each piece's place, size and words      |
| `src/work/art/animateHall.js`, `hall.css`               | The hall                                                              |
| `src/work/photography/collections.ts`                   | Photos by series                                                      |
| `src/work/photography/prints.ts`                        | Series names on the ring and the note on each back                    |
| `src/work/photography/animateField.js`, `field.css`     | The field, the turning print and the ring                             |
| `scripts/creative-pictures.py`, `content/pictures.json` | Web copies in `public/media/creative`, sizes, ground colors, exposure |

## Rules

- After adding or changing a picture, run `python3 scripts/creative-pictures.py`.
- Web copies carry no metadata. Never print a location, and never invent a date or an exposure: a file without them gets none.
- Pictures are never cropped.
- Shirley on art (2026-12-29): group by feeling, not category; pictures at different heights, some from above and some on the ground; varied sizes, none too small; small words; nothing tilted or turned; scrolling down goes forward.
- Shirley on photography (2026-12-29): photo texture behind the prints, but never a different background per photo. One texture, and only its color moves.
- Lettering: Italiana and Bellefair for art, Cutive Mono for photography. Shirley rejected Figtree on these pages.
- Scrolling away from an open picture closes it, so the page never locks.
- Without WebGL both pages become a plain grid. With reduced motion nothing glides or turns by itself.
- Pieces published from the owner studio hang after the listed ones, and published collections follow the last series. Their images must allow cross-origin reads to be drawn.
- "Am I Pretty Now" is out of the hall because its file is a copy of "I Feel My Soul Rotting Away". Put it back in `works.ts` once the right file is in `public/art`.
