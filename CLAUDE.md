# astropath — Claude instructions

## Coding practices
Always read and follow [CODING_PRACTICE.md](./CODING_PRACTICE.md) when writing or reviewing code in this repo. It covers TypeScript config, Vite setup, project structure, performance, testing, and React patterns.

## Refactoring
After every code change, run a refactoring pass: remove duplication, simplify abstractions, improve naming, and ensure consistency with the surrounding code. Use the `simplify` skill when available.

## Dev server
Local dev server runs at http://192.168.1.101:5173/

## Repo conventions
- Data files: `src/assets/<faction>/` (JSON + MD pairs, plus `index.json`).
- When a fetch/lookup fails, append the gap to `TODO.md` at repo root.
- Push to `origin/develop` at end of each session.

## Hot file map
Before reading these files, pick the section from the index below and use `Read offset/limit` (e.g. `Read offset:220 limit:80`). Open the full file only when editing across regions. Update this map in the same commit if line numbers shift materially.

### src/index.css (~675 lines)
Theme tokens + CSS variables. Four themes via `html[data-theme]`: void (default `:root`), archive, cathedral, codex.
Token families: `--bg*`, `--text`, `--accent`, `--sor-glow` (Sororitas ambience), `--mech-*` (Mechanicus).

Section index (line → banner / block):
- `1` — header comment + `:root` token block (void defaults)
- `36` — `html[data-theme="archive"]` tokens
- `63` — `html[data-theme="cathedral"]` tokens
- `90` — `html[data-theme="codex"]` tokens
- `117` — Base (incl. mobile overflow unlocks)
- `147` — Chrome (incl. mobile header media query)
- `205` — View container
- `213` — Galaxy map (incl. responsive header/focus)
- `322` — Lexicon
- `365` — Legion
- `409` — Tweaks
- `439` — Misc (focus-visible, ::selection, reduced-motion)
- `451` — Motion (riseIn, mechSpin, corePulse, dotPulse, staggers)
- `469` — Lore record view
- `556` — Mechanicus Archive
- `601` — Sororitas Archive
- `665` — Forge + Order lexicon portraits

### src/data/astropath.ts (9 lines)
Aggregator. Default export `DATA: AstropathData = { primarchs, legions, chapters, mechanicus, mechCategories, sororitas }`. Re-exports from `./primarchs`, `./legions`, `./mechanicus`, `./sororitas`. `App.tsx` also reads `./sororitasEntries` (every Sororitas panel, not only the Orders).

### src/App.tsx (258 lines)
Root component: nav state, theme switching, view routing. Record layouts live in their archive's folder under `src/components/`.
- State: `nav {view, id}`, `theme` (void|archive|cathedral|codex), `mechTab`.
- LocalStorage keys: `astropath.nav`, `astropath.theme`, `astropath.mechTab`.
- Views → components: `galaxy`→PrimarchsScreen; `primarch`→PrimarchLexicon; `lore`→LoreView; `legion`→LegionView; `legion-lore`→LegionLoreView; `chapter-lore`→ChapterLoreView; `mechanicus`→AdeptusMechanicusScreen; `forge`→ForgeLexicon; `forge-lore`→ForgeLoreView; `mech-entry`→MechEntryLexicon; `mech-lore`→MechEntryLoreView; `sororitas`→AdeptaSororitasScreen; `order`→OrderLexicon or SororitasRecordView; `order-lore`→SororitasRecordView.
- Helpers: `archiveOf(view)` maps view→archive section; `findById` looks a record up.

Section index:
- `1` — imports
- `25` — localStorage keys
- `29` — `HOME`, `loadNav` / `loadTheme` / `loadMechTab`
- `51` — `archiveOf(view)`
- `57` — `NOT_FOUND`, `findById`, `MECH_ENTRIES`
- `65` — `App()`: state, effects (incl. scroll-to-top and focus on nav), record lookups, breadcrumb label
- `117` — view switch, then the page shell
