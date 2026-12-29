# LilQuill

[A personal writing journal](https://d0min80r74.github.io/LilQuill/) that grows a wild rose as you work. Keep your manuscript in your preferred editor. LilQuill stores your goals, reported progress, optional notes and finished books in this browser.

[Research and design decisions](WRITER-RESEARCH.md) explain the changes to session feedback.

## Using the journal

- Select **Current manuscript** to add a project or switch between drafts. Use the pencil to rename the draft or change its goal.
- **Log session** records 1–100,000 new words or 1–1,440 minutes of editing, planning or research. Choose today or a past date, and optionally leave yourself a note.
- For editing, planning or research today, leave minutes blank and choose **Start timer**. Use the timer above the current manuscript to pause or resume. The clock uses elapsed wall time across browser restarts. Return to that manuscript to see its timer. **Review session** pauses it and suggests the nearest whole minute for sessions of 1 minute through 24 hours. Outside that range, enter the minutes yourself. Check the date and save once. Discarding a timer requires confirmation and earns nothing.
- Each saved session adds a flower. Writing earns a wild rose, editing a cornflower, planning a calendula and research a violet. Open a weekday on Home or a date in **Journal** to read the full list with notes. Each date previews up to four flowers, showing every activity first. Earlier work counts too.
- In **Garden**, open an activity to see earned milestones and the next one. The three timed activities start at 15 minutes each and count across manuscripts. Milestone dates reflect the chronological session history, including backdated entries. Select a date to revisit that day's work.
- The green bar measures words written against the current manuscript’s word goal. With 17,000 of 50,000 words it reads **34%**, however much time you spend editing, planning or researching. You decide when to finish the manuscript.
- Tap the percentage or the activity totals to see **Manuscript progress**. Each activity shows its own time and session count, including past sessions. Choose **Edit goals** to set an optional target in hours and minutes for any activity on this manuscript. For example, an editing target of 40 hours gives 33 hours of editing its own amber bar showing **33h of 40h**. Clear both fields to remove a target and keep the logged time.
- The week runs Monday to Sunday in local time. Each day with any activity counts once across all manuscripts. Change the target in Settings or next to This week. Taking time off has no penalty.
- **Journal** lists every session, including work on completed books. Choose all time, this month, today or this project for statistics. The current draft's pace is the mean words per day on which you wrote for that draft.
- **Garden** shows each wild rose stage. The rose starts with a blossom. It grows at 1,000, 5,000 and 25,000 growth points across all projects. The rose earns one point per word and ten per minute of editing, planning or research. These points only affect the rose. Ranks and manuscript totals only use written words. Collect lavender for 30 minutes of editing, planning or research, forget-me-nots at 10,000 written words and a California poppy for your first book.
- **Thesaurus** searches English words and short phrases. Choose a part of speech or expand more meanings. Select a suggestion to explore it, use the copy icon to paste it into your editor, or bookmark a word for later. The writer’s guide adds notes on tone for selected everyday words.
- **Finish manuscript** binds a book after at least one session, even below the original goal. Choose a cloth colour, author and dedication. Only the selected draft's sessions are archived. The other manuscripts remain active.
- Settings includes an evening theme and an optional chime. Motion respects the system preference for reduced motion.

## Data and recovery

Data stays in localStorage on the current origin, under `lq2`. There is no account, cloud sync or analytics. A preview, a different browser and the published site each have independent storage. Clearing site data can remove progress. Use **Settings → Export backup** regularly and keep the JSON private. **Restore backup** validates the file and asks before replacing the entire journal. It does not merge two journals.

The original single-project format is migrated in memory when opened. The first successful write stores the original string at `lq2.before-journal`. Version 3 retains the old fields, purchases and rewards, adding project links, local calendar dates for new sessions and book metadata. Sessions are linked to old books in insertion order when archived counts agree. If they don't, unassigned archived sessions stay in history. Very early entries with only a locale-specific date are kept verbatim. They count towards lifetime totals but can be missing from calendar summaries where a date cannot be matched reliably.

The original leaf balance starts at 30, adds the recorded rewards and 100 per book, then deducts historical purchases. New sessions earn one leaf per 20 words or two minutes, rounded down with a minimum of one. Nothing can be spent in the journal.

Backups include saved words, research sessions, optional time goals and any active or paused timer per manuscript. A running timer includes time since the backup. Review its minutes before saving. Calendar dates use local time. Milestones omit dates when old entries make the order uncertain. Earlier saves may include a project’s conversion rate. LilQuill ignores that field and recalculates progress directly from the original sessions. Recent searches are kept only in memory. Dictionary lookups fetch a static file by first letter from the same site, with no external search service. The first lookup of a section needs a connection unless the browser has cached it.

An unreadable save is left in place and can be downloaded from the recovery screen. A restore keeps the preceding raw value at `lq2.before-restore` when present. If storage is full or another tab has changed the save, the app reports the failure instead of displaying unsaved results. Local recovery copies are on the same device and can be lost with the rest of the browser data.

## Development

No build step or runtime package installation is needed. Serve this folder over HTTP with `python3 -m http.server 3000` and open http://localhost:3000/. GitHub Pages serves the root of `main` at `/LilQuill/`. All runtime paths are relative.

- `model.js` contains validation, persistence, migration, goals and rewards.
- `activity.js` and `activity.css` draw the calendar, dated milestones and feedback. `stopwatch.js` displays the saved session timer.
- `views.js`, `icons.js` and `journal.css` render the pages. `app.js` contains events and dialogs.
- `thesaurus.js` handles dictionary searches and bookmarking. `word-guide.js` contains LilQuill’s original usage notes.
- Run the regression suite with Node 22 or newer.

```sh
npm ci
npx playwright install --with-deps chromium
npm test
```

Set `CHROMIUM_PATH` to test with an existing Chromium executable. The suite starts a temporary loopback server under the Pages path. It exercises migration, storage failures, projects, independent word and time goals, calendars, timer recovery, session types, achievements, book completion and backup round-trips. Playwright checks 320–1280 px layouts, reduced motion, console errors and automated WCAG A/AA rules with axe-core. Inspect `screenshots/` or the browser-screenshots Actions artifact for the visual review. Automated checks only cover a subset of accessibility requirements.

Before publishing, test the proposed commit on a branch. Check the workflow for the final SHA and match the Pages build's commit to that SHA, then compare the live files with the build. Browser regression and Pages deployment are separate jobs.

## Artwork and licences

The four activity stamps are original SVG illustrations drawn for LilQuill. Run `node tools/flowers.mjs` to regenerate them.

The English dictionary is derived from [WordNet 3.1](https://wordnetcode.princeton.edu/wn3.1.dict.tar.gz), Copyright 2011 by Princeton University. All rights reserved. The [licence and disclaimer](assets/words/LICENSE.txt) are also included in every dictionary file. To reproduce the 26 sections, extract the linked dictionary archive and run `python3 tools/wordnet.py /path/to/dict`. The conversion keeps 78,633 English headwords and phrases with alternatives, groups them by sense, and separates synonyms, similar or more specific words and opposites.

The wild rose studies, pressed flowers and open notebook were generated specifically for LilQuill with OpenAI image generation and exported as WebP. The quill, interface icons, ornament and paper texture are drawn in SVG in this repository. Book covers use CSS and the poppy illustration.

The self-hosted Latin variable fonts are Newsreader (Fontsource 6.0.1) and DM Sans (Fontsource 6.0.0). Both permit commercial use under the SIL Open Font License 1.1. See [Newsreader licence](assets/fonts/newsreader-LICENSE.txt) and [DM Sans licence](assets/fonts/dm-sans-LICENSE.txt). Playwright and axe-core are test-only dependencies.
