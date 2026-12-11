# Network+ Study

A single, self-contained HTML file for CompTIA Network+ (N10-009) study: a timed exam simulator, a practice mode with explanations, flashcards, and an interactive enterprise network map. No server, no login, no install. Open the file in a browser and it works, offline too.

**The file to share:** [`dist/NetPlus-Study.html`](dist/NetPlus-Study.html)

## What's inside

| Mode | What it does |
| --- | --- |
| Simulated exam | 90 questions / 90 minutes by default (also 45 and 20), drawn by official domain weighting. Timer always visible, flag and jump around, no feedback until you submit. Results show the score, a linear scaled-score estimate, a per-domain breakdown and a review of every question. |
| Practice | Pick domains and a focus (mixed, weakest first, new only, missed). Instant right/wrong plus the full explanation. |
| Flashcards | 214 terms taken from the question bank, in three tiers (Foundations, Core, Advanced). Each card lists the earlier terms it builds on and shows the term in a real question. A term counts as known after two "Got it" ratings in a row; terms don't count toward exam readiness. |
| Labs | A map of an enterprise network by layer (Cloud & WAN, Edge, Core, Distribution, Access, Services, Data center, Physical, and what spans every layer). Each of the 18 modules opens on animated walk-throughs with play, scrub and step controls plus the exam points, then hands-on activities (41 in all). **Take the tour** follows one request across the whole network. |

**Exam readiness** in the right rail is your mastery in each domain weighted by that domain's share of the real exam, so a weak Troubleshooting score (24% of the exam) counts for more than a weak Security score (14%). Home turns your data into a study plan: your weakest domain first, then questions you missed, then ones you haven't seen.

During an exam, practice set or deck, the nav bar is replaced by a focus bar (timer, progress, Submit/Finish), and the side panel shows a live bubble grid with one square per question. Otherwise the side panel shows mastery by domain. Click a domain there to practice it.

## Saving progress

Nothing is saved automatically. Open **Progress** (top right) to download a small `.json` file and import it next time, on any device. On phones or inside Slack, where downloads can fail, use **Copy as text** and **Paste text instead**.

The file only holds recent results per question (for example `"ex1-q01": "011"`, oldest first) plus a summary of domain percentages. It doesn't store individual exam attempts.

How mastery is calculated: each item scores *correct answers in its last 3 attempts ÷ max(2, attempts)*. Getting a question right twice in a row masters it, and a recent miss pulls it back down. A domain's percentage is the average across all of its questions (unseen questions count as 0).

As a safety net, the app also keeps a copy in the browser's local storage and offers to restore it if you reopen the page without importing. Don't rely on that copy: private windows and in-app browsers often clear it.

## Sharing

- **Desktop:** send `NetPlus-Study.html` as a Slack or email attachment. Recipients download it and double-click to open.
- **Phones:** open https://gcarson1.github.io/e8-Network-/ (use the browser's *Add to Home Screen* for a one-tap icon). Every push to `main` is tested, built and published there by [`.github/workflows/pages.yml`](.github/workflows/pages.yml). The page needs a connection to load, and progress doesn't sync between devices.

## Updating the question bank

Questions are baked into the HTML at build time from `network_plus_question_bank.csv`.

```bash
npm install
npm run build        # writes dist/NetPlus-Study.html
npm run dev          # live-reload dev server at http://localhost:5173
npm test             # scene data, layout and playback checks
```

The CSV importer is flexible about format (see `src/lib/bank.js`):

- **Question:** `question`, `prompt` or `stem`
- **Options:** `option_a` … `option_g`, `a` … `h`, `choice_1` …, or a single `options` column split on `|`
- **Correct answer:** letters (`B`, `D|E`, `A, C`), 1-based numbers, or the exact option text
- **Category:** `category`, `domain` or `topic`. Names are matched loosely onto the five N10-009 domains, so "Network Implementation" and "2.0 Network Implementations" both work.
- **Optional:** `id`, `explanation`, `source`, `question_type`

Keep `id` values stable when you edit the CSV, because progress files are keyed by them.

## Project layout

```
network_plus_question_bank.csv   source questions
src/lib/          CSV parsing, bank normalization, mastery math, progress file, IP math
src/modes/        Home, Exam, Practice, Flashcards, Labs screens
src/labs/         lab activities (+ kit.jsx: drills, ordering, sequence animator, case runner)
src/labs/scenes.js network map: bands, modules, animated scenes (data only)
src/labs/ScenePlayer.jsx  plays a scene; playback.js holds its timing and geometry
src/labs/index.js hands-on activities per module
src/data/terms.js tiered flashcard glossary (tests/glossary.test.mjs checks every acronym in the bank has a card)
src/styles.css    design system: rem tokens on a fluid root (16px laptop → 26px 4K), monochrome, red/green only for right/wrong
src/fonts/        Inter and JetBrains Mono (Latin, variable), embedded in the HTML; both SIL Open Font License 1.1
```
