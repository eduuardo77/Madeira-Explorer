# Bruma studio: videos as code

Remotion 4 (pinned at 4.0.549: free for teams of three or fewer; reread the licence before any
upgrade to 5). How videos are made, the gates and the thresholds: `../PRODUCTION.md`.

## Make a video

1. Footage is catalogued first: `python tools/media/ingest.py` (or the `footage-logger` agent).
   Clips are referred to by catalogue id (`iph-7514`, `stk-garajau`), never by file name.
   Map footage comes from the app's own video renderer, on trips nobody made: `node tools/render-trip-reel.mjs
   <scene>` (add `--sheet` for a quick look), then `trip:<scene>` as the clip. A 10 s scene takes about a minute.
2. Write the brief in `briefs/<slug>.md`; the lead approves it (gate 1).
3. Write the edit list `edits/<slug>.json` (schema: `src/lib/edit.ts`).
4. `npm run render -- <slug> --draft` for the rough cut (half size, gate 2).
5. `npm run render -- <slug>`: full render, sound mastered to -14 LUFS, then `tools/media/qc.py`.
   It exits non-zero when a check fails. Output in `out/` (not committed).
6. The `qc-reviewer` agent watches it cold; then the lead watches it on the phone (gate 3).

`npm run studio` opens Remotion's preview in the browser. `npm test` runs the pure tests,
`npm run typecheck` the types.

## The edit list, briefly

- `shots`: `clip`, `in`, `out` (seconds in the source), optional `speed` (0.5 = slow motion),
  `focusX`/`focusY` (where the vertical crop sits), `move` (a gentle scale, real footage only),
  `transitionIn` (`cut` or `dissolve`, dissolve only for time passing), `gainDb` (the clip's own
  sound, -60 mutes it), `jcut` (seconds its sound starts before its picture, default 0.5).
- `text`: `at`, `dur`, `text` (`\n` forces a line), `slot` (`hook`, `center`, `caption`),
  `style` (`hook`: Inter 800 by `BRAND.md` §7; `caption`: Inter 600). Size is fitted to the slot with the
  real font; a text that does not fit at the minimum size fails the render: shorten it.
- `beds`: ambient sound under everything; `sfx`: single sounds at a time.
- `endCard`: 1.2 s, the call to action in words (say what is free).

## Layout

- `src/lib/`: pure, tested under Node: the frame and safe zone, the schema, the timeline.
- `src/components/`: text, end card, fonts. `src/templates/`: one file per template.
- `scripts/render.mjs`: catalogue lookup, render, loudness, QC.
- Footage and sound are served from `../media/` (Remotion's public folder).

Measured on this machine (14 Dec, 12 cores, ingest running at the same time): a 5.3 s test took
257 s to render including the first Chrome download. Measure again before quoting a speed.

The template `Phone` plays the app's own trip video (`trip:app-<type>`, `tools/render-trip-reel.mjs`) in a phone under the
hook, and goes into the screen at `phone.open` and back out at `phone.close`. Never put another map in that phone: it would
be a screen the app does not have.

`phone.backdrops` plays several clips behind the phone, cut one after the other. `phone.demoNote` writes *Demo trip.* on the
phone's screen for as long as the map is there: use it instead of a `sea` text, which lands on cloud when the island turns.

Text that starts at 0 is on screen, whole, from the first frame. `"shade": "strong"` darkens the shade behind a line
of white text that falls on white mist.
