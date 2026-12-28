# Bruma

An Android app for people visiting Madeira. It records the roads and paths you travel, lights them
up on a map of the island, and stamps a passport when you reach a place worth going to. At the end
it turns a day, or the whole trip, into a short video you can keep.

**On Google Play since 23 November 2026**, as *Bruma: Madeira Walk Tracker*, in Portuguese, English
and German. The site is [bruma.lol](https://bruma.lol).

The app was called Proa until 25 September 2026 (D-092). The package is still `com.proa.madeira`, and
internal names keep "proa" on purpose: `app/src/brand.ts` says why.

## What it holds to

- **Where you have been comes first.** The lit roads are the product; stamps and the video follow
  from them.
- **The record stays on the phone.** No account and no analytics. The route is never sent to us. Two
  things are sent, only if the person chooses to: a trip's totals (D-116) and a recording to help
  improve the app. The map is Google's, and the privacy policy says what it receives.
- **It works with the phone in a pocket.** Recording is automatic and has to be cheap on battery. No
  battery figure is published until one has been measured properly (D-041).
- **Simple enough for anyone.** One main screen, few words, large targets.
- **Madeira only.** 83 places on the main island, and 9 on Porto Santo in a passport of its own.

It is not a navigation app, a social network or a trip planner.

## Where things are

| Folder | What |
|---|---|
| `app/` | The app: Expo, React Native and TypeScript, with three Kotlin modules in `app/modules/` |
| `content/` | The places, levadas, regions and medals. All knowledge of Madeira lives here, none in `app/` (D-017) |
| `tools/` | Builds, checks, previews and measurements. `tools/out/` is what they produce |
| `tiles/` | The pipeline for the video's own OpenStreetMap map |
| `server/stats-inbox/` | The small server that receives the totals people choose to share |
| `site/`, `store/` | bruma.lol, and the Play listing with its release notes |
| `marketing/` | Its own track: start at [marketing/README.md](marketing/README.md) |
| `docs/` | Reference documents: [docs/README.md](docs/README.md) is the map |

## Where to start

1. [HANDOFF.md](HANDOFF.md): the current state, what is waiting, and the traps.
2. [CONTEXT.md](CONTEXT.md): why things are the way they are.
3. [TASKS.md](TASKS.md) for open work, and [DECISIONS.md](DECISIONS.md) for the index of decisions.
4. [ARCHITECTURE.md](ARCHITECTURE.md) for how it is built. [PROJECT_PLAN.md](PROJECT_PLAN.md) is the
   original plan, kept as history.

## Running the checks

```bash
cd app && npm install
npm test && npx tsc --noEmit
node ../tools/validate-content.mjs
```

Building, signing and the emulator: [docs/dev-build.md](docs/dev-build.md).
