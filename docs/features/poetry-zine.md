# Poetry zine

`/creative/poetry` is a cover, a contents page, eleven poems and a back cover. Each poem has its own paper color. Photos arrive in black squares, poems are typed or decoded as they scroll into view, and one underlined phrase in each poem does what it says.

## What each underlined phrase does

| Poem                               | Phrase                    | Effect                                                                   |
| ---------------------------------- | ------------------------- | ------------------------------------------------------------------------ |
| Poetry                             | break you and change you  | The letters break and settle again. The photo gains color as you read.   |
| That Flowers Fall                  | flowers fall as well      | Every letter falls to the foot of the page, then climbs back.            |
| Alone in the Landscape             | English / Pinyin          | The lines decode into the other. Pointing at a line finds its Chinese.   |
| Love is the Language of Strangers  | the language of strangers | The poem turns into letters you don't know, then slowly becomes legible. |
| Romantic Death, Linguistic Tragedy | willingly close           | The screen closes like eyelids and opens again.                          |
| Happy Birthday                     | primes                    | Its lines are numbered 1 to 20. Only the prime ones stay.                |
| Ode to Life                        | certainly forever         | The match goes out and only the word "forever" stays lit.                |
| Sleepless                          | lock the whispers away    | The lines vanish, then escape one at a time in no order.                 |
| The Silent Thief                   | shattered myself          | The portrait breaks into squares of a second portrait.                   |
| Fear                               | gazes back                | The poem leaves and the photo, blurred until then, clears.               |
| The Renaissance Man                | frees it                  | The poem is set in stone again and chips free.                           |

## Files (`src/work/poetry`)

| File                           | What it holds                                                 |
| ------------------------------ | ------------------------------------------------------------- |
| `issue.ts`                     | Running order, each poem's photo and its underlined phrase    |
| `portraits.ts`                 | The photos, their sizes and descriptions                      |
| `typing.ts`                    | Typing, decoding, falling letters                             |
| `pixels.ts`                    | Photo squares, ragged paper edges, stone                      |
| `parts.tsx`, `zine.css`        | Shared pieces, papers and layouts                             |
| `landscape-characters.woff2`   | Noto Serif SC, cut down to the characters of the Chinese poem |
| `src/pages/CreativePoetry.tsx` | One component per page of the zine                            |

## Rules

- The words come from `src/content/creative.ts` and are always in the page; the animation only swaps letters while a line arrives. An underlined phrase must match the poem's text exactly.
- With reduced motion everything is simply there: no typing, squares, stone or eyelids.
- Changing the Chinese poem means making `landscape-characters.woff2` again with the new characters.
- No paper texture or grain: Shirley does not want imitation textures.
