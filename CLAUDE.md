# Working on Bruma

**The app was renamed from Proa on 2026-09-25 (D-092).** The package stays `com.proa.madeira` and
internal identifiers keep "proa" on purpose; the reasons are in `app/src/brand.ts`.

Loaded automatically every session. **Routing and invariants only** — never content that lives
in another document. If this contradicts a decision, the decision wins and this file is wrong.

## Read this first

**`HANDOFF.md`**: current state, what waits on the lead, the traps, and the verification commands.
Short on purpose; read it fully, and keep it short (replace stale lines, do not stack dated
sections; the old log is `docs/handoff-history.md`, grep only).

Then **look things up rather than reading them.** The reference documents are large, and reading
them whole is the main reason a session gets expensive.

```bash
grep -A40 "^## D-032" docs/decisions-full.md   # a decision in full
grep -A30 "^### T-052a" docs/task-notes.md     # why a finished task went the way it did
sed -n '/^### T-158$/,/^### /p' docs/task-history.md   # an open task's full notes
```

- `DECISIONS.md` — a one-line index of the decisions; full text in `docs/decisions-full.md`.
  **Read D-032 before starting anything large**: it defines v1 scope and deletes work you might
  otherwise begin.
- `TASKS.md` — the open tasks, each in about three lines. **Read a task's
  full notes before working on it**: they are in `docs/task-history.md`; finished tasks in `docs/tasks-done.md`;
  post-mortems in `docs/task-notes.md`. All three: grep only.
- `docs/README.md` — the map of `docs/`. `docs/archive/` is finished work: history, not instructions.
- `CONTEXT.md` — the *why*. **§6 conventions** and **§9 the doc protocol** before writing code;
  the rest on demand.

**Marketing content of any kind** (posts, Reels, captions, the site, the listing): start at
`marketing/README.md` (the map and current state). `marketing/BRAND.md` (identity, voice, claims) wins
over every other marketing file; then `STRATEGY.md` (what each post is for), `PRODUCTION.md` (how
videos are made, the gates and QC) and `SHOOTING.md` (what to film). `marketing/archive/` is history.

**Any visual design** (posts, covers, store images, the site, app screens): before drawing, read
`project/README.md` and `project/tokens.json` of the **Bruma design system**,
https://claude.ai/artifact/FQUeNxawnYxQeNKzGyoChF, and start from a template in its
`project/components`. If it cannot be opened, say so and follow `marketing/BRAND.md` §7. Do not take
the look from older pieces in this repository: several looks are retired (§7 lists them).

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
5. **Do not re-measure the checkout's size.** Tens of GB, none of it the app; the breakdown and what
   is safe to delete are in `docs/dev-build.md`.

## The two things that are not yours to do

1. **Getting a physical device.** No Mac, and no Android phone of this project's own. The lead
   has one Android, a Huawei P30 (EMUI 12), which they take on real trips with an iPhone running
   SensorLogger alongside (`docs/field-test-log.md`). Battery, background survival, GPS under
   canopy and real trips are **answerable: ask for the measurement**. The emulator is for
   rendering, storage, UI, permissions and replayed routes, and **worthless for battery,
   background survival and GPS realism** (CONTEXT §6.6).
2. **The final say on `content/pois.json`.** The method is *draft and veto* (D-064): you write a
   defended draft, one line per place saying why it earns a stamp, unsure ones flagged, and the
   lead vetoes down it. The canvas may grow, levadas especially (D-078), but a place still has to
   be worth going to: never add a mediocre one to round a number out (D-002). Counts are in
   `content/`; Porto Santo has its own passport (D-109). Before editing, run
   `node tools/validate-content.mjs`; after, that plus `build-regions.mjs --assign` and
   `build-levadas.mjs`.

## Honesty rules, each of which cost something here

- **Be precise about which half you mean.** Recording, battery and background survival have been
  measured on **one phone**, the lead's P30 (EMUI 12), against an iPhone's SensorLogger track; every
  other Android and every iPhone is unverified, and no emulator can answer for them. Two carried
  days are the whole battery evidence (16 and 17 Oct 2026). Unit tests and a browser workbench are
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
