# Art hall and photography field

Shirley chose the movement (2026-12-29): Codrops' Depth Scroll Effects 10 for art and 03 for photography, with details on click.

- **Art, `/creative/art`:** a daylit museum room with framed pictures on glass easels. Scrolling walks you through. They hang in pairs along a clear aisle, in different sizes, all centered on one eye-level line, and Zion hangs alone on the far wall. Each has a small museum label under it. Clicking a picture walks you up to it, with its label and a line about it underneath. Clicking again goes closer.
- **Photography, `/creative/photography`:** prints hang in the dark and pass through a lens's sharp band. Opening one pulls focus to it: it comes out of the field, then turns over. The back carries a handwritten note and the date and exposure recorded in the file. The focus ring at the bottom has the series engraved on it; drag it or press a name.

## Files

| File                                                    | What it holds                                                         |
| ------------------------------------------------------- | --------------------------------------------------------------------- |
| `src/work/depth/stage.js`                               | The shared WebGL2 canvas, picture loading, pointer and frame loop     |
| `src/work/art/works.ts`                                 | Order, height and words of each piece in the hall                     |
| `src/work/art/animateHall.js`, `hall.css`               | The hall                                                              |
| `src/work/photography/collections.ts`                   | Photos by series                                                      |
| `src/work/photography/prints.ts`                        | Series names on the ring and the note on each back                    |
| `src/work/photography/animateField.js`, `field.css`     | The field, the turning print and the ring                             |
| `scripts/creative-pictures.py`, `content/pictures.json` | Web copies in `public/media/creative`, sizes, ground colors, exposure |

## Rules

- After adding or changing a picture, run `python3 scripts/creative-pictures.py`.
- Web copies carry no metadata. Never print a location, and never invent a date or an exposure: a file without them gets none.
- Pictures are never cropped.
- Shirley on the art hall (2026-12-29): pictures vary in size and are centered, and words stay small like in a museum. Keep neighbors different in size (`tall` in `works.ts`), and never letter anything large in the room.
- Scrolling away from an open picture closes it, so the page never locks.
- Without WebGL both pages become a plain grid. With reduced motion nothing glides or turns by itself.
- Pieces published from the owner studio hang after the listed ones, and published collections follow the last series. Their images must allow cross-origin reads to be drawn.
- "Am I Pretty Now" is out of the hall because its file is a copy of "I Feel My Soul Rotting Away". Put it back in `works.ts` once the right file is in `public/art`.
