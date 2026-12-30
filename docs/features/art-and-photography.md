# Art hall and photography field

Shirley chose the movement (2026-12-29): Codrops' Depth Scroll Effects 10 for art and 03 for photography, with details on click.

- **Art, `/creative/art`:** a museum with five rooms, one per mood: tender, longing, sinking, blood, divine. Scrolling walks forward through the doorways, and each room has its own paint and light. Pieces hang from the ceiling, stand on plinths or in glass, or hang on the wall at the end of the room, at heights that fit the mood. Small cards give title, medium and date. Clicking a picture walks you up to it, with a line about it underneath. Clicking again goes closer.
- **Photography, `/creative/photography`:** photos made to look printed (film grain, white edge, softened blacks, light sliding over the surface) pass through a lens's sharp band in front of plain color, which shifts between series. Opening a print brings it out of the field, then turns it over. The back carries a handwritten note and the date and exposure recorded in the file. The series names slide along a film edge at the bottom; drag it or press a name.

## Files

| File                                                    | What it holds                                                         |
| ------------------------------------------------------- | --------------------------------------------------------------------- |
| `src/work/depth/stage.js`                               | The shared WebGL2 canvas, picture loading, pointer and frame loop     |
| `src/work/art/works.ts`                                 | The rooms: paint, light, and each piece's place, size and words       |
| `src/work/art/layout.js`                                | Where walls, doors and pieces stand for a window's shape              |
| `src/work/art/animateHall.js`, `hall.css`               | The hall                                                              |
| `src/work/photography/collections.ts`                   | Photos by series                                                      |
| `src/work/photography/prints.ts`                        | Series names on the ring and the note on each back                    |
| `src/work/photography/animateField.js`, `field.css`     | The field, the turning print and the ring                             |
| `scripts/creative-pictures.py`, `content/pictures.json` | Web copies in `public/media/creative`, sizes, ground colors, exposure |

## Rules

- After adding or changing a picture, run `python3 scripts/creative-pictures.py`.
- Before adding a photo to `public/photography`, run `python3 scripts/strip-photo-location.py`. It takes the location out of the file and changes nothing else.
- Web copies carry no metadata. Never print a location, and never invent a date or an exposure: a file without them gets none.
- Pictures are never cropped.
- Shirley on art (2026-12-29): group by feeling, not category; pictures at different heights, some from above and some on the ground; varied sizes, none too small; small words; nothing tilted or turned; scrolling down goes forward.
- Shirley on art, later that evening: it must feel like walking in a museum, and every piece must be seen whole at some point. `layout.js` spaces pieces for that; keep left and right in turn, and check laptop and phone shapes after changes. On a phone, the pieces beside a door come one by one instead.
- Shirley on photography (2026-12-29): the texture belongs on the photos, so they feel like real photographs. No texture behind them. The grain is real, taken from Shirley's "Dance again" by `creative-pictures.py`.
- Lettering: Italiana and Bellefair for art, Cutive Mono for photography. Shirley rejected Figtree on these pages.
- Scrolling away from an open picture closes it, so the page never locks.
- Without WebGL both pages become a plain grid. With reduced motion nothing glides or turns by itself.
- Pieces published from the owner studio hang in the first room, and published collections follow the last series. Their images must allow cross-origin reads to be drawn.
- "Am I Pretty Now" is out of the hall because its file is a copy of "I Feel My Soul Rotting Away". Put it back in `works.ts` once the right file is in `public/art`.
