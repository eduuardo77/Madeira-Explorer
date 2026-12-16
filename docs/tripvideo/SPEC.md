# TripVideo: build spec

The look and the words were approved by the project lead on 16 Dec 2026. They answer T-368's open question ("crop, turn, or follow the pen"): **the island turns**.

Read in this order: this file, `reference/approved-frames.jpg`, then the `TripVideo` component in the Bruma design system (README, tokens named `trip-*`, `bruma-trip*` in `bundle.css`). Where they differ, the design system wins on looks and this file wins on engineering.

| File | What it is |
| --- | --- |
| `reference/approved-motion.mp4` | The approved motion, 15 s. Its terrain, roads and in-between km are a mock-up, not data |
| `reference/approved-frames.jpg` | The six scenes |
| `reference/real-terrain-proof.jpg` | The same look drawn by the vendored MapLibre 4.7.1 on this repository's own map packs, with a made-up route on real roads |
| `prototype/` | The page that drew it. Reference, not shipping code |
| `fonts/` | Inter 600 and 800, from the design system (SIL OFL) |

## What already exists: keep it

Do not write a new renderer. `modules/video-export/.../video3d/renderer.js` already draws 3D terrain, previews, encodes and muxes the MP4. Keep the encoder, the range correction, `Gallery.kt`, `pacedFilm.ts`, `exportTrace.ts` and the save flow.

Already in place, so only verify: the place the trip slept is masked within 300 m and the export is refused if it cannot be found (`accommodation.ts`, `videoSource.ts`).

## What changes

| Area | File | Change |
| --- | --- | --- |
| Turn | `videoJob.ts`, `videoCamera.ts` | `frames[i][4]` (bearing) is always 0. Send the orbit. The renderer already applies it |
| Ground | `map/videoPalette.ts` | Dark sea `trip-sea`, satellite ground kept, a new dark look |
| Mist | `renderer.js`, pure module for the timing | New layer, cleared by the road |
| Route | `renderer.js` | Glow on from the first metre, colours `trip-trace`, `trip-trace-core`, `trip-trace-casing` |
| Words | `videoOverlay.ts`, `renderer.js`, `i18n/strings.ts` | New overlay, all three languages |
| Font | `video3d/` | Inter, loaded with `document.fonts.load` **before** the first overlay is painted |
| Dates | `videoOverlay.ts`, `videoFileName` | No dates anywhere, see Privacy |

## The six scenes

Times are the approved 15 s. `bearing` is MapLibre's: the direction the camera faces. The numbers are the prototype's starting points, not law.

| Time | Bearing | Pitch | Zoom | What |
| --- | --- | --- | --- | --- |
| 0 to 2 s | 8 | 50 | 9.55 | Whole trip lit. "20 dias. 354 km. Uma ilha." |
| 2 to 4 s | 35 | 48 | 9.85 | Cut to mist. First roads |
| 4 to 6 s | to 215 | 56 | 10.05 | Seen from the north east. A stamp lands on its place |
| 6 to 10 s | to 160 | 56 | 9.8 | North coast, up to two place names |
| 10 to 13 s | to 98 | 46 | 9.2 | From the west, the island upright in the frame. The percentage |
| 13 to 15 s | 0 | 38 | 8.72 | North up. "Por onde andei" |

One continuous turn in one direction. Unwrap the bearing: never interpolate across 360 the short way by accident.

**The camera follows the person, not this table.** The table is for a trip that goes round the island. Choose the bearing so the stretch being drawn is on the near side, facing in from the sea, as T-367's turned day camera did (`turnedBearings` and `penWindowBounds`: no longer in the code, look in git history and `docs/task-history.md`). Rules:

- A trip that stayed in the south gets a gentle swing, not four seconds of northern mist.
- Never faster than about 60 degrees a second, eased in and out.
- The road being drawn is never behind a ridge for more than half a second.
- Cover and test: one day, a whole trip, a levada only, a trip of a few km, Porto Santo, and a trip with no stamps.

`zoomToHold` and `keep` assume north up. They need the bearing, or they will hold the wrong corners.

## The mist

`prototype/orbit.html` shows it working: a canvas draped over the terrain, erased along the road. Findings, each of which cost time:

1. **An image or canvas source is draped on one map tile only** (4.7.1). Madeira straddles longitude -16.875, a tile edge at every zoom from 5 up, so the mist was cut in a straight line. Split each canvas there into two sources. Derive the edge from the bounds, do not hard-code a Madeira coordinate in `app/` (D-017).
2. **`animate: true` keeps the map busy forever**, so `settled()` would wait out its timeout on every exported frame. Use `animate: false`; on change call `play()`, render once, `pause()`.
3. **Redrape after each change**, as `redrapeRoads` does (T-337), or the old texture stays.
4. Peaks stand above the mist from about 1,080 m, fading over 420 m. Dark and grey until a road reaches them.
5. Bake the mist texture at build time rather than making noise on the phone. Erase only what the road added since the last frame.

Other islands on the map are painted with the sea colour unless they are the trip's island.

## Words

| Scene | Portuguese | Note |
| --- | --- | --- |
| Opening | `{days} dias.` `{km} km.` *Uma ilha.* | Singulars: `1 dia.` |
| Drawing | `{stamps} carimbos`, big `{km}` with *km* | No "of 84" |
| Percentage | `{pct}%` *da ilha fora da bruma* | See decision 1 |
| Keepsake | Por onde andei, `{km} km · {days} dias · {stamps} carimbos`, Feito com {app} | No store line |

Write English and German drafts in `strings.ts` and list them for the lead. All three keep T-329's rule of no dashes. Long words must fit: German at 360 points wide is the hard case.

Everything readable stays inside the Reels safe area: 270 px from the top, 670 from the bottom, 86 left, 120 right, at 1080 x 1920. The renderer works in points of 360 x 640, so divide by 3.

Stamps are drawn by `passport/stampArt.ts`. Put the ones the job needs in the job as images (`renderer.js` `image()` already does this for the icon). Never redraw one.

## Privacy

- No dates in the overlay, the file name or the caption. Today the title block, the day label and `videoFileName` all show them.
- A day's video is a trip on one day: no date there either.
- Keep the mask and the refusal exactly as they are. Add a test that no exported point lies inside it, in both the line **and the mist**: a hole in the mist with no road would point at the hotel.
- Let the person leave a stamp out before saving. Can come after the first version.

## Decisions only the lead can make

Ask these before the phase that needs them. Do not choose silently.

1. **What the percentage measures.** From `content/roads.json` (Porto Santo included), roads for cars are about 2,820 km (classes `m`, `p`, `r`), so 354 km would be about 13%. With tracks, footpaths and levadas the total is about 6,580 km, so about 5%. Both are small next to a whole island on screen. Options: roads for cars on the trip's island, or leave the scene out. Never round up.
2. **Free and paid.** D-112 gives the free version a large mark and a Google Play end card, and D-089 sells the small mark. The approved video has neither, for anyone. Either everybody gets the approved video, or the free one keeps something extra.
3. **The old choices.** *Informação* and *Câmara* no longer mean much. Suggested: remove both.
4. **Relief licence.** D-118 still stands: field builds only until DROTe answers.

## Credits

The satellite ground is CC BY 4.0 and OpenStreetMap needs its credit too. The approved frames show credits on the last scene only and **leave EOX out: that is a mistake in the mock-up**. Show all three makers, read from the style's metadata as today. D-112 put them in every frame: keep that until the lead says otherwise, small, inside the safe area.

## Done means

- `npm test`, `tsc --noEmit` clean. New pure modules tested.
- A contact sheet of the six scenes from a real trip, next to `approved-frames.jpg`, looked at and not just measured.
- `tools/video-motion-check.mjs` extended to report degrees a second and jolts in bearing.
- On the P30: preview smooth, export time and APK size measured and written down, nothing promised before that. 79 s for 20 s of video was the first measurement in D-112.
- The design system still matches what ships. If it changed, say so.
