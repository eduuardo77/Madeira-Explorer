# Working on Bruma

**The app was renamed from Proa on 2026-09-25 (D-092).** The package stays `com.proa.madeira` and
internal identifiers keep "proa" on purpose; the reasons are in `app/src/brand.ts`.

Loaded automatically every session. **Routing and invariants only** — never content that lives
in another document. If this contradicts a decision, the decision wins and this file is wrong.

## Read this first

**`HANDOFF.md`** — state, what blocks v1, the traps, and the verification commands. Short on
purpose; read it fully.

Then **look things up rather than reading them.** The reference documents are large, and reading
them whole is the main reason a session gets expensive.

```bash
grep -A40 "^## D-032" docs/decisions-full.md   # a decision in full
grep -A30 "^### T-052a" docs/task-notes.md     # why a finished task went the way it did
```

- `DECISIONS.md` — a one-line index of 60 decisions; full text in `docs/decisions-full.md`.
  **Read D-032 before starting anything large**: it defines v1 scope and deletes work you might
  otherwise begin.
- `TASKS.md` — the checklist. Open tasks carry their notes inline; post-mortems on finished ones
  are in `docs/task-notes.md`.
- `CONTEXT.md` — the *why*. **§6 conventions** and **§9 the doc protocol** before writing code;
  the rest on demand.

**Marketing content of any kind** (posts, Reels, captions, the site, the listing): read
`marketing/BRAND.md` first and follow it. It wins over any older marketing file. Then `marketing/STRATEGY.md` (what each post is for; the weekly review in `marketing/metrics/README.md` updates it). Then `marketing/content-audit-2026-12-08.md`:
the quality gate every post must pass (15/20) and, in §12, the work in progress.

**Mode: EXECUTION.** Do not open research threads or propose decisions unless genuinely blocked.

## Keep sessions cheap

The documents cost more to read than the code does. In order of impact:

1. **Grep, do not read.** A whole-file read of `docs/decisions-full.md`, `docs/task-notes.md` or
   `TASKS.md` is almost never justified.
2. **Screenshots are expensive.** Prefer `adb shell uiautomator dump` or a `sqlite3` query. Take
   a screenshot when the question is genuinely visual — artwork, layout, contrast — and then take
   one, not five.
3. **Write less.** A decision earns its length from the alternatives it rejects; a finished task
   does not need an essay. Say what changed and why it was not the obvious thing.
4. **Batch independent tool calls** into one block.
5. **Do not re-measure the checkout's size.** ~12 GB, none of it the app; the breakdown and what
   is safe to delete are in `docs/dev-build.md`.

## The two things that are not yours to do

1. **Getting a physical device.** No Mac, and no Android phone of this project's own.
   ⚠ **CHANGED 2026-08-21, and still true on 2026-10-18: the project lead has an Android**, one
   handset, a Huawei P30 on EMUI 12, which they take out on real trips with an iPhone running
   SensorLogger alongside (`docs/field-test-log.md`). Battery (T-054), background survival and OEM
   killers (T-051/T-053), GPS under canopy (T-076–T-080) and real trips are **answerable**: ask
   for the measurement rather than recording it as impossible. The emulator
   (`bash tools/run-emulator.sh`) is still legitimate for rendering, storage, UI, permissions and
   replayed routes — and **worthless for battery, background survival and GPS realism**
   (CONTEXT §6.6). See `docs/dev-build.md`.
2. ~~**Curating `content/pois.json`.**~~ **CHANGED 2026-08-16 — the arrangement is now
   *draft-and-veto* (D-064).** Selection was deliberately theirs (T-066) and the project lead has
   now overridden that twice; on 2026-08-16 they set the standing method: **you produce a
   defended draft — one line per place saying why it earns a stamp, unsure ones flagged — and
   they veto down it.** The final say is still theirs and the judgement calls are still to be
   surfaced, not buried.
   ⚠ **The selection principle, LOOSENED 2026-08-19 (D-078).** It read *"greatest hits, no
   filler — fixed"*. The project lead: *"podes mudar o D-002, eu estava a jogar demasiado seguro
   para ter um MVP."* **The canvas may grow, and levadas especially** — eleven of sixty is thin
   for what the island is. What has **not** changed: a place still has to be worth going to.
   Adding a mediocre one to round a number out is still the failure D-002 exists to prevent.
   ⚠ **CURATED 2026-08-16 (T-066a): 60 places**, drafted and vetoed by that method; **80 since
   2026-09-22 (T-066b/c), 81 since 2026-10-17** (Miradouro da Ribeira da Janela), **84 since 2026-11-23** (T-322: the two PR8 beaches out, five real beaches in), **83 since 2026-12-09** (T-322: Forte de São João Baptista out) — 20 viewpoints · 18 levadas · 19 villages · 11 beaches · 15 landmarks.
   **Plus 9 on Porto Santo since 2026-10-26**, its own passport (D-109): 4 viewpoints, 2 beaches,
   1 village, 2 landmarks. It is no longer scaffolding. Before editing
   it, run `node tools/validate-content.mjs`; after editing it, run that plus
   `build-regions.mjs --assign` and `build-levadas.mjs`.

## Honesty rules, each of which cost something here

- **Be precise about which half you mean.** Recording, battery and background survival have been
  measured on **one phone**, the lead's P30 (EMUI 12), against an iPhone's SensorLogger track; every
  other Android and every iPhone is unverified, and no emulator can answer for them. Two carried
  days are the whole battery evidence (16 and 17 Oct 2026). Unit tests (1,257) and a browser workbench are
  the rest of the verification.
- **Never state a measured-sounding number that was not measured.** The battery figure is `null`
  on purpose and a test keeps it that way (D-041). A plausible guess is a promise the app has not
  earned.
- **Check that a measurement actually ran.** If a result does not move when the input changes,
  suspect the probe before believing it.
- **Check hardware and environment before advising on them.** Advice given without looking was
  once wrong in the direction that costs money.

## Commit messages

Commit freely and push to `origin main`. Subject: task IDs, then what it does in plain words —
`git log --grep=T-071` has to find it later. Body: the *why* — the non-obvious constraint, the
alternative rejected, and **anything found or broken along the way**. Be honest in the subject
when a commit is partly a bug: *"settings, and a broken erase-all"*.

End every message with `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`.

⚠ **Write the message to a file and use `git commit -F <file>`.** PowerShell 5.1 word-splits
multi-line `-m` arguments containing double quotes. Use the scratchpad directory.

## Conventions that are not obvious

- **Pure logic in its own module, impure wrapper beside it** — `stampRules`/`stampAwards`,
  `geofenceSelection`/`geofenceManager`, `movementPolicy`/`samplingGate`. Only the pure half is
  testable without a device, which is why the split exists.
- **User-facing strings live in `app/src/i18n/strings.ts`, in all three languages.** ⚠ **Pure
  modules may not import `i18n/index.ts`** — it reaches `expo-localization` and breaks every Node
  test. They take a `Language` parameter, the way they already take `nowMs`. The app's own name
  lives in `src/brand.ts`; `brand.test.ts` and `i18n.test.ts` fail the build if either rule slips.
- **A module under unit test imports with an explicit `.ts` extension.** Node's resolver will not
  guess it; Metro does not mind. Everything else stays extensionless.
- **No Madeira knowledge in `app/`** (D-017, absolute). Coordinates, names and bounds come from
  `content/` or the shipped style's metadata.
- **Artwork and cartography are judged by eye, and this project has none.** Put the design in a
  pure module and give it a **second renderer** that draws what ships
  (`tools/preview-stamps.mjs`). Measure the output too — but a mark that passed every geometry
  test still rendered as a crosshair, so look at it as well.
- **Keep the docs current in the same piece of work** (CONTEXT §9): tier 1 just do it, tier 2
  record as **Provisional**, tier 3 ask first.
- **No dash (— or –) in anything a user reads**, in any language, and none in replies to the
  project lead: it reads as AI-written to them. Use a comma, a colon or a full stop.
  `i18n.test.ts` and `privacyPolicy.test.ts` enforce it for the app's text.
