# The lit roads' look: research, 7 Dec 2026

Asked by the project lead after a P30 screenshot (Calheta, 16:07) where the line "is not well
represented". Research only: **no app code changed.** Sketches are in `tools/out/`
(`trace-line-options-2026-12-07.png`, `trace-line-options-2-2026-12-07.png`,
`trace-calheta-satellite-2026-12-07.png`; not committed, `tools/out/` is scratch).

## 1. What the Calheta screenshot shows

- **Most of the line there is underground.** The road data marks the stretch from the roundabout
  west of Estreito da Calheta as a 1,048 m tunnel (edge 40056, kind `P`), and the hairpin section
  too. Google draws the same tunnels as its pale see-through roads. The two maps place a tunnel up
  to about 50 m apart (nobody can survey a tunnel from the air), so the orange runs beside
  Google's road and reads as wrong.
- **A regression, not a new problem.** The lead raised the same thing on the VR1 on 8 Oct; tunnels
  were then drawn dashed (`679447e`, the lead's choice: *"on the road, not straight lines"*). T-254
  made them one dashed line each, and T-278 (the 60 fps packing) dropped the dashing. Today
  `visitedLines` still returns `faded: true` for tunnels and cable cars, `mapSnapshot` stores it,
  and **no screen reads it**. The expo-maps patch still supports `dashed` (`Dash(30) Gap(22)`).
- Smaller, from matching rather than style: the roundabout drawn as a small knot, and a short spur
  into a side road on the right.

## 2. The whole map, measured (the lead's P30 database, 7 Dec)

The app's own pipeline (`visitedEdges`, `visitedLines`, `simplifyLine`, `packTrace`), run in Node
on a read-only copy:

| | |
|---|---|
| Lit | 392.6 km, 1,110 lines, 7,459 points, packed to **89 polylines** |
| Tunnels and cable cars | **75.5 km (19%)**, 136 lines, every one drawn solid today |
| Free ends | 173; **57 short lines (under 60 m) with a free end**, i.e. spurs (40 under 40 m) |
| Small loops (roundabouts, under 200 m) | 7 |
| Lit length with another lit line 8 to 35 m away | 92.9 km (24%): one-way carriageway pairs and close parallel streets, which read as a double "railway" line at region zoom (seen 17 Oct, Ribeira da Janela) |

Measured from the 7 Dec screenshot (zoom about 15.4): **Google's road band is 20 to 24 px
(7 to 8 dp); the orange is 12 px (4 dp)**, half the road's width. So any offset between OSM and
Google shows: the line sits beside the road instead of filling it.

Contrast of today's `#B33A0A` against Google's colours as the app styles them (sampled from the
screenshot): land 5.16, urban 5.38, sea 3.81, minor road fill 3.84, **slate major road 2.25**.
Most driving is on the slate roads, so the weakest contrast is where the line is most often.
Brighter oranges lose contrast everywhere (`#E8590C`: 3.10 on land, 1.35 on slate).

Seen in five P30 screenshots (19 Oct Caniço, 17 Oct Ribeira da Janela, 21 Nov Ribeiro Frio,
6 Dec Prazeres, 7 Dec Calheta): at town zoom the lit network is an orange mesh of the same weight
as Google's own roads, with many short spurs. At region zoom: twin lines on hairpins, tunnels
cutting straight across valleys. At street zoom: the line beside Google's road.

## 3. What Google's map can draw (Maps SDK for Android, LATEST renderer)

- Already used: round joints and caps, per-span colour (the transparent gaps of T-278), width steps
  by zoom, and the native `dashed` pattern.
- Available, not used: polyline order (draw a wide pale line first as an edge), **stamped textures
  per span** (`StampStyle`/`TextureStyle`), gradients. No blur, so a soft glow is not possible, but
  hard see-through bands are.
- **The old reason for no white edge may be gone.** `NativeMapScreen.tsx` records the edge failing
  on 14 Aug, suspected to be lines bound by position rather than by id. T-278 (`7f1a4a2`) now
  sends lines by id. Not retested.
- Cost model (T-278, P30): 160 polylines or fewer pan at 60 fps, 320 at 53. An edge under every
  line doubles 89 to about 178.
- Tunnels without breaking the packing: mark tunnel segments as gaps in the packed lines (they
  already carry gaps) and draw all tunnels as one dashed line with its own gaps. About 90
  polylines instead of 89. Packing surface and tunnels separately instead gives 213 + 130 = 343
  (measured), too many. ⚠ Hypothesis: a square end at each portal, mostly under the first dash.
- LEGACY renderer phones (T-316) draw each line split at its gaps, so every option costs more
  there. How many phones fall back to LEGACY is unknown.

## 4. Outside

- **Cartography:** an edge (casing) lifts a line off a busy basemap and **hides misalignment**
  between the overlay and the basemap's own roads (Esri). The edge colour should relate to the
  ground (Esri). The US National Park Service found edges alone lost contrast when zoomed out and
  moved to a darker line instead. Overlays should be brighter and a little wider than the
  basemap's features (Esri).
- **Others:** Wandrer draws travelled roads blue and untravelled red, both changeable, and
  untravelled-but-paved as dashes in its overlay. Strava's personal heatmap offers several colour
  ramps. CityStrides draws completed streets purple. WalkNYC lights blocks green. Fog of World
  reveals area rather than lines. None draws a tunnel as a solid surface road. Bruma's honest
  difference: Madeira is 19% tunnel by length on a real user's map.
- **Colour blindness:** orange against Google's blues and slate is the blue/orange pair, the one
  most kinds of colour blindness keep apart. Red, magenta and green were rejected in D-104 for
  that reason. Keep the hue.

## 5. Options, sketched

`tools/out/trace-line-options-2-2026-12-07.png`, Calheta (top) and Caniço at town zoom (bottom):

- **A, today.**
- **B, white edge, tunnels dashed.** Reads as one clear line at every zoom, the edge separates
  it from slate roads (fixes the 2.25 case) and hides small offsets. ~178 polylines.
- **C, as wide as the road (7 to 8 dp).** Covers Google's road, so offsets vanish at street zoom,
  but at town zoom it buries the map. Only as a street-zoom width step (D-104's open step 2).
- **D, halo (two see-through bands under the core).** The most "lit up", closest to the product
  (the lit roads are the product). Three times the polylines (~270), heavy over towns, and whether
  a line's own overlaps darken is not known.

## 6. Recommendation

1. **Dash the tunnels again**, by gaps plus one dashed line, as the lead chose on 8 Oct. This is the
   Calheta problem and 19% of every user's map.
2. **Retest the white edge on the P30** (does it bind correctly now, and what does a pan cost at
   ~178 polylines). If both pass, ship B.
3. **Keep the orange and 4 dp**; consider 5 to 6 dp from zoom 16 only (C at street zoom).
4. Separately, matching rather than style: spurs under 40 m at a free end, roundabout knots, and
   twin carriageways at region zoom are what make the town view look messy.
5. D (halo) is worth a sketch on the dark style later, not now.

Still unmeasured: everything above outdoors in sunlight (T-065), and on any phone but the P30.

## 7. Addendum, same day: performance is part of the answer

The lead, after T-351: the map already lags a little on the P30 because of the number of lines,
so **a look is only an answer if it also holds the map's speed.** Measured with
`tools/measure-map-frames.sh` on plain builds (T-351 has every variant): today's map pans at 57.2 fps
at the island view and 58.8 at street zoom; dashes and edge together took the island view to 19.2.

What this changes in section 6:
- **Every option is judged with its fps beside it**, island view and street zoom, against the same
  build without it.
- **Prefer drawing less to drawing more.** Levers that reduce the map's work: a zoom floor per line
  (edge and dashes only from town zoom), coarser simplification at low zoom (7,459 points today at
  3 m tolerance), dropping the 57 short spurs, one line for twin carriageways at low zoom, packing
  into fewer polylines.
- ⚠ **The lead's phone runs field builds, which are debuggable**, and ART runs those less optimised
  (`docs/dev-build.md`). Some of the lag felt day to day may be that, not the lines. Unmeasured: a
  probe run on the field build against the plain one would say how much.

## 8. What the map's speed depends on (measured 7 Dec evening, T-353)

Plain (non-debuggable) builds on the P30, each install verified, the island view panned once and
the zoom over Funchal run **three times** (`measure-map-frames.sh`, `measure-map-zoom.sh`). The same
build zoomed eight times ranged 32.6 to 50.0 fps, so one zoom run proves nothing; pans are steady
(54.1 to 57.5).

| Variant | Polylines | Pan | Zoom, three runs | Stalls > 50 ms |
|---|---|---|---|---|
| No lit roads at all (control) | 0 | 57.4 | 54.1, 57.9, 56.1 | 0, 0, 0 |
| **All lit roads as one polyline** | 1 | 57.3 | 49.5, 52.6, 51.2 | 3, 2, 1 |
| Today (packed, T-278) | 89 | 56.6 | 44.9, 42.3, 49.7 | 5, 5, 2 |
| One polyline plus a white edge | 2 | 56.5 | 44.4, 44.8, 44.8 | 9, 6, 7 |
| Half the pieces (more loose ends) | 295 | 34.0 | 44.3, 37.9, 38.2 | 4, 8, 7 |
| Lines at half width | 89 | 56.2 | 44.2, 49.1, 44.1 | 7, 4, 4 |
| Points every 40 m, not 3 m (7,459 to ~3,000) | 89 | 55.7 | 43.3, 44.1, 45.4 | 6, 7, 5 |
| Tunnels dashed by cutting (~3,000 dashes as gaps) | 4 | 11.8 | 38.0, 21.9, 32.8 | |
| Field build, debuggable (one run each) | 89 | 55.7 | 42.9 | 6 |

Earlier the same day (T-351, one run each): Google's dash pattern on one tunnel line took the
island pan to 29.8; the tunnel line solid, 52.6.

**What it says.**
- **The lit roads are what make zooming lag**: without them the zoom runs at 56 with no stalls.
- **The cost is the number of polylines**, not points or width: one polyline 51, 89 polylines 45.6,
  295 polylines 40. Simplifying points or thinning lines buys nothing.
- **Gaps are cheap in hundreds, ruinous in thousands**: one polyline with 384 gaps is fine;
  ~3,000 cut dashes fell to 12 fps.
- **There is no cheap dashed tunnel with Google's polylines**: the native pattern costs about half
  the frame rate, cut dashes more. The cheap tunnel treatments are a gap (draw nothing underground)
  or one extra solid polyline (thinner or paler).
- **An edge costs about 6 fps of zoom even as a single polyline**, and more stalls.
- **The debuggable field build is not the cause**: 55.7 against 56.6 panning.
- **One polyline loses round ends at loose ends** (T-278's reason for packing). At street zoom on
  the P30 the difference shows only magnified three times: a squarer tip of a 4 dp line.

**So, performance first:**
1. **Draw all lit roads as one polyline.** The only change measured to make zooming better (45.6 to
   51, fewer stalls) with nothing lost to the eye at street zoom. Small code change; the LEGACY
   renderer path (T-316) splits at gaps either way.
2. **Tunnels: a gap, or one thin solid line**, not dashes. Both cost at most one polyline.
3. **The white edge only if the lead prefers the look at today's speed** (one line + edge is
   about today's zoom, with more stalls), never on top of today's packing (T-351: 19 fps).
4. Untested and the only dashed option left: a stamped texture on the tunnel line
   (`StampStyle`, needs the expo-maps patch). Measure before believing it.

**The width steps (T-354 follow-up, five alternated zoom runs each):** the one polyline with
`widthSteps` 49.3 fps, 9 stalls, worst 82.8 ms in four of five runs; with one fixed width 50.0, 7
stalls, worst 66.2 ms every run. The steps add one ~83 ms hitch per zoom; the remaining one or two
~66 ms hitches come from drawing the line at all (none without lit roads). A fixed width is not
worth that: the street width is too heavy at island view.

**Tiles painted on the phone (T-355, prototype):** a `TileOverlay` that rasterises the lit roads
into tiles. Four alternated zoom runs: 55.3 to 56.4 fps, no stall over 50 ms, as fast as no lit
roads at all; one polyline 50.3 to 57.2 with 6 stalls. The price is visual and brief: after a zoom
the stretched tile shows a thicker line for about a second. Every style (dashes, edge, round ends)
costs the same on a tile, so this is the first option that answers the look and the speed together.
Built (T-355) with the edge and tunnels dashed from street level, all in one painter: 52.3 to 56.1
fps, one stall in three runs. As two overlays the surface edge ringed every tunnel mouth (beads
along the south coast at island view); edges must be painted before every line, in one tile.

## Sources

- [Esri: make lines legible with casing](https://www.esri.com/arcgis-blog/products/arcgis-pro/mapping/make-lines-legible-and-pop-with-casing)
- [Esri: operational overlays on basemaps](https://www.esri.com/arcgis-blog/products/product/mapping/designing-operational-overlays-for-the-arcmap-and-arcgis-online-basemaps)
- [Esri: polishing your halo](https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/mapping/polishing-your-halo)
- [NPS Park Tiles road revision, Nov 2023](https://www.nps.gov/maps/web/blog/park-tiles-standard-road-revision)
- [Maps SDK for Android: shapes](https://developers.google.com/maps/documentation/android-sdk/shapes), [advanced polylines](https://mapsplatform.google.com/resources/blog/announcing-advanced-polylines-maps-sdks-android/)
- [Wandrer FAQ](https://wandrer.earth/faq), [Wandrer untravelled roads, Jan 2026](https://news.wandrer.earth/2026/01/30/wandrer-untraveled-roads.html)
- [Strava heatmaps](https://support.strava.com/en-us/articles/16046277-a-guide-to-strava-heatmaps)
- [CityStrides completed streets](https://community.citystrides.com/t/understanding-completed-streets-and-completed-cities/21955)
- [Fog of World](https://apps.apple.com/app/fog-of-world/id505367096)
