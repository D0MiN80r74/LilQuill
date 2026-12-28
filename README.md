# LilQuill

[A personal writing journal](https://d0min80r74.github.io/LilQuill/) that grows a wild rose as you work. Keep your manuscript in your preferred editor. LilQuill stores your goals, reported progress, optional notes and finished books in this browser.

## Using the journal

- Select **Current manuscript** to add a project or switch between drafts. Use the pencil to rename the draft or change its goal.
- **Log session** records 1–100,000 new words or 1–1,440 minutes of editing or planning. Choose today or a past date, and optionally leave yourself a note.
- The week runs Monday to Sunday in local time. Each day with any activity counts once across all manuscripts. Change the target in Settings or next to This week. Taking time off has no penalty.
- **Journal** lists every session, including work on completed books. Choose all time, this month, today or this project for statistics. The current draft's pace is the mean words per day on which you wrote for that draft.
- **Garden** shows each wild rose stage. The rose starts with a blossom. It grows at 1,000, 5,000 and 25,000 lifetime words, with each minute editing or planning worth ten words for growth alone. Ranks and manuscript totals only use written words. Collect lavender for 30 minutes of editing or planning, forget-me-nots at 10,000 written words and a California poppy for your first book.
- **Finish manuscript** binds a book after at least one session, even below the original goal. Choose a cloth colour, author and dedication. Only the selected draft's sessions are archived. The other manuscripts remain active.
- Settings includes an evening theme and an optional chime. Motion respects the system preference for reduced motion.

## Data and recovery

Data stays in localStorage on the current origin, under `lq2`. There is no account, cloud sync or analytics. A preview, a different browser and the published site each have independent storage. Clearing site data can remove progress. Use **Settings → Export backup** regularly and keep the JSON private. **Restore backup** validates the file and asks before replacing the entire journal. It does not merge two journals.

The original single-project format is migrated in memory when opened. The first successful write stores the original string at `lq2.before-journal`. Version 3 retains the old fields, purchases and rewards, adding project links, local calendar dates for new sessions and book metadata. Sessions are linked to old books in insertion order when archived counts agree. If they don't, unassigned archived sessions stay in history. Very early entries with only a locale-specific date are kept verbatim. They count towards lifetime totals but can be missing from calendar summaries where a date cannot be matched reliably.

The original leaf balance starts at 30, adds the recorded rewards and 100 per book, then deducts historical purchases. New sessions earn one leaf per 20 words or two minutes, rounded down with a minimum of one. Nothing can be spent in the journal.

An unreadable save is left in place and can be downloaded from the recovery screen. A restore keeps the preceding raw value at `lq2.before-restore` when present. If storage is full or another tab has changed the save, the app reports the failure instead of displaying unsaved results. Local recovery copies are on the same device and can be lost with the rest of the browser data.

## Development

No build step or runtime package installation is needed. Serve this folder over HTTP with `python3 -m http.server 3000` and open http://localhost:3000/. GitHub Pages serves the root of `main` at `/LilQuill/`. All runtime paths are relative.

- `model.js` contains validation, persistence, migration, goals and rewards.
- `views.js`, `icons.js` and `journal.css` render the pages. `app.js` contains events and dialogs.
- Run the regression suite with Node 22 or newer.

```sh
npm ci
npx playwright install --with-deps chromium
npm test
```

Set `CHROMIUM_PATH` to test with an existing Chromium executable. The suite starts a temporary loopback server under the Pages path. It exercises migration, storage failures, projects, session types, achievements, book completion and backup round-trips. Playwright checks 320–1280 px layouts, reduced motion, console errors and automated WCAG A/AA rules with axe-core. Inspect `screenshots/` or the browser-screenshots Actions artifact for the visual review. Automated checks only cover a subset of accessibility requirements.

Before publishing, test the proposed commit on a branch. Check the workflow for the final SHA and match the Pages build's commit to that SHA, then compare the live files with the build. Browser regression and Pages deployment are separate jobs.

## Artwork and licences

The wild rose studies, pressed flowers and open notebook were generated specifically for LilQuill with OpenAI image generation and exported as WebP. The quill, interface icons, ornament and paper texture are drawn in SVG in this repository. Book covers use CSS and the poppy illustration.

The self-hosted Latin variable fonts are Newsreader (Fontsource 6.0.1) and DM Sans (Fontsource 6.0.0). Both permit commercial use under the SIL Open Font License 1.1. See [Newsreader licence](assets/fonts/newsreader-LICENSE.txt) and [DM Sans licence](assets/fonts/dm-sans-LICENSE.txt). Playwright and axe-core are test-only dependencies.
