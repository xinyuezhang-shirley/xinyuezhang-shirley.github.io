# Work page folder

`/work` is a gray folder on a black desk. Scrolling turns it sideways, opens it, and flips one spread per job while a badge slides down the spine and changes title. Narrow screens (the site's usual phone rule) get the same binders stacked upright, scrolling normally.

## Files (`src/work/folder`)

| File                                 | What it holds                                                      |
| ------------------------------------ | ------------------------------------------------------------------ |
| `jobs.ts`                            | Every word on the page, dates, links, the query and sample papers  |
| `spreads.tsx`                        | Left page (company, role, months, work) and one right page per job |
| `parts.tsx`, `materials.ts`          | Paper, labels, tape, sticky note, badge                            |
| `Folder.tsx`, `animateFolder.js`     | Wide screens: stage, scroll, page turn, badge physics, keys        |
| `FolderPhone.tsx`, `animatePhone.js` | Narrow screens                                                     |
| `animateObjects.js`, `query.js`      | Draggable papers, SQL reader, PwC questions, brake disc            |

## Rules

- React renders the folder once; the `animate*` files own every style that moves.
- A page is a picture while it turns. **After changing any page, rerun `scripts/work-page-turns.mjs`** (steps are at the top of the file) or the turn will show old words.
- One scale: 63.5px is an inch. Small pieces are never plain paper (sticky note, index card, label).
- Lime marks only the lanyard, the current tab and the key object on each spread.
- The lanyard starts at the top of the window, not the top of the stage, so it never bends in tall windows.
- `/work#pwc` (any job `id`) opens at that job. Project links leave that hash behind so Back returns to it.
- The contract and PwC documents are invented and labelled as samples. The query runs in the browser over the job list only.

## Adding the Software Engineer II work

Fill in `dates`, `started`, `lead`, `detail` and `link` on the first job in `jobs.ts`; the TBD note goes away once `lead` exists. `BlankContract` in `spreads.tsx` is its right page.
