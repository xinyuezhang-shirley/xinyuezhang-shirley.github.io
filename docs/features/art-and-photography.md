# Art hall and photography field

Shirley chose the movement (2026-12-29): Codrops' Depth Scroll Effects 10 for art and 03 for photography, with details on click.

- **Art, `/creative/art`:** a four-room walk through The Familiar, The Fascination, The Self and The Divine. The previous five-room hall is available through Archive in the index (`?view=archive`).
- **Photography, `/creative/photography`:** white-edged photos, shown as they are, pass through a lens's sharp band in front of plain color, which shifts between series. Opening a print brings it out of the field, then turns it over. The back carries a handwritten note and the date and exposure recorded in the file. The series names slide along a film edge at the bottom; drag it or press a name.

## Four-room exhibition

The optional `room` query on `/creative/art` enters a continuous 26-work exhibition at any of four stops. Unknown room names open The Familiar.

- `?room=familiar` — The Familiar, seven portraits. Surrender hangs from two ceiling wires. Two Hundred Fifty and Commission 4 hang low on opposite walls.
- `?room=fascination` — The Fascination, eight works. A suspended record leads into an offset grouping of album covers, drawings and portraits. Am I Pretty Now remains excluded because its file duplicates I Feel My Soul Rotting Away.
- `?room=self` — The Self, seven works. A blue room turns through a narrow opening from self-portrait and collage into character and identity studies.
- `?room=divine` — The Divine, four works. A tall recessed wall holds Zion — Introduction; the walk ends on the smaller Zion, Again.

`src/work/art/familiar/scene.ts` defines placements, architecture and wide and narrow routes at a fixed eye height. The shared stage lights the architecture, frames and prints together. The index lets visitors change rooms. Selecting any work opens an unlit original.

Scroll or use the arrows to explore. The walk limits turn speed, takes short steps along shared walls and fades across large scroll jumps instead of replaying every turn. Select a print, then tap, pinch, use the wheel or press +/− to inspect. Drag or use arrows to pan; 0 resets. Escape returns to the same spot. The index is the default with reduced motion or without WebGL.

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
- Shirley on art, later that evening: it must feel like walking in a museum, and every piece must be seen whole at some point. `familiar/scene.ts` spaces pieces for that; keep left and right in turn, and check laptop and phone shapes after changes. On a phone, the pieces beside a door come one by one instead.
- Shirley on photography (2026-12-30): the photos must be easy to see. No grain, shine, fading or other texture on them, no big title over them, and no texture behind them.
- Lettering: Italiana and Bellefair for art, Cutive Mono for photography. Shirley rejected Figtree on these pages.
- The original viewer keeps the walk in place until Step back or Escape. In the archive, scrolling away closes a picture.
- Without WebGL both pages become a plain grid. With reduced motion nothing glides or turns by itself.
- Pieces published from the owner studio appear in The Familiar’s index and viewer and hang in the archive’s first room, and published collections follow the last series. Their images must allow cross-origin reads to be drawn.
- "Am I Pretty Now" is out of the hall because its file is a copy of "I Feel My Soul Rotting Away". Put it back in `works.ts` once the right file is in `public/art`.
