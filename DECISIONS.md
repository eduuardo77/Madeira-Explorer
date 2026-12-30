# Decision Log

Design decisions, the alternatives considered, and the reasoning. Each entry stands alone so
it can be revisited without re-deriving the argument.

**Document date:** 2026-08-06

Status values: **Accepted** · **Provisional** (leaning strongly, not final) · **Open** ·
**Deferred** · **Superseded**

**Maintenance:** this log is updated as decisions are made, not retrospectively. Take the next
free `D-0xx` for new entries; IDs are stable and are never renumbered or reused. Supersede
rather than delete. Always record the alternatives rejected and why — that is the part that
stops settled questions being reopened. Full protocol in [CONTEXT.md §9](CONTEXT.md).

---

## The index

**This file is the index. The full reasoning — and every rejected alternative,
which CONTEXT §9 calls the most valuable part — lives in
[`docs/decisions-full.md`](docs/decisions-full.md).**

Read a decision in full before contradicting it:

```bash
grep -A40 "^## D-032" docs/decisions-full.md
```

| ID | Decision | Status |
|---|---|---|
| **D-001** | No backend. Fully on-device architecture. | Accepted |
| **D-002** | Curate the canvas. Stamps are the score, not island-wide road coverage. | **Accepted** |
| **D-003** | "Passport stamps," not "stars." | Accepted |
| **D-004** | MapLibre GL Native with offline vector tiles carrying stable OSM way IDs. | Accepted (with a defined fallback) |
| **D-005** | Geofences as the system backbone. | Accepted |
| **D-006** | Buy the background-geolocation library rather than build it. | **Superseded in part by D-025** |
| **D-007** | React Native or Flutter, not fully native. | Accepted |
| **D-008** | The app must be fully usable with "While Using" permission only. Android asks Always in first run since T-250, never as a gate. | Accepted, amended 2026-10-05 |
| **D-009** | Bias matching toward false positives. | Accepted |
| **D-010** | Retain raw traces; treat matching as a replaceable layer. | **Accepted** |
| **D-011** | Exactly two notifications per trip. **Amended by D-096:** stamps have a quiet one of their own. | Accepted |
| **D-012** | Airport geofence as the trip-end trigger. | Accepted |
| **D-013** | The souvenir video is the distribution strategy. | Accepted |
| **D-014** | Printed poster / physical souvenir monetisation deferred. | Deferred (see OD-4) |
| **D-015** | Accessibility beats aesthetics where they conflict. | Accepted |
| **D-016** | Mask the user's accommodation in exports by default. | Accepted |
| **D-017** | All Madeira-specific content lives as data, not code. | Accepted |
| **D-018** | Never build navigation. | Accepted |
| **D-019** | Build the recorder before the visualisation. | Accepted |
| **D-020** | Validate physical assumptions before committing to street-level matching. | Accepted |
| **D-021** | Porto Santo is in scope for v1. | Accepted |
| **D-022** | Draw visited segments as our own overlay, not by recolouring basemap features. | **Accepted** |
| **D-023** | React Native. | **Accepted** |
| **D-024** | Porto Santo stays hidden until the user goes there. Amended by D-107: it opens for everyone on arrival, its stamps paid. | Accepted |
| **D-025** | Start on the free location stack. Treat the paid SDK as a contingency. | Accepted |
| **D-026** | Two map styles: light for use, dark for the souvenir. Terrain, not buildings. | Provisional |
| **D-027** | The passport is organised by category, not by region. | Provisional |
| **D-028** | Gate sampling on stationary-vs-moving. The pedometer classifies; it never gates. | Provisional |
| **D-029** | OSM alone is sufficient for levadas. Select by name and relation, never by tag. | Provisional |
| **D-030** | Protomaps basemap schema, extracted from their hosted planet build. | Provisional |
| **D-031** | No backend. Re-examined against the competition, and reaffirmed. | Accepted |
| **D-032** | v1 ships without map matching. Draw the raw trace. Spend the effort on the UI. | Accepted; ⚠ **matching is back in since D-093** |
| **D-033** | The dynamic geofence window: nearest-by-edge-distance, plus an exit-only anchor. | Provisional |
| **D-034** | The content pack: one JSON file, compiled in, validated twice. | Provisional |
| **D-035** | Terrain ships as raw elevation, shaded at render time. AWS Terrain Tiles, z12 ceiling. | Provisional |
| **D-036** | The map ships inside the app binary, not as a first-run download. | Provisional |
| **D-037** | Stamp awards: two gates, and levadas verify their endpoints. | Provisional |
| **D-038** | A web design workbench, for looking at screens. Web is not a target. | Provisional |
| **D-039** | Trip end: the arrival crossing must not end the trip, and silence takes three days. | Provisional |
| **D-040** | Masking is enforced by a single export door, and an unverifiable trace is withheld. | Provisional |
| **D-041** | Onboarding: three screens, no gate, and no battery figure until one is measured. | Provisional |
| **D-042** | The souvenir is planned as a storyboard, paced by movement, and never partial. | Provisional |
| **D-043** | Firebase Cloud Messaging ships in the Android build, and stays. | Provisional |
| **D-044** | The privacy policy is shown offline in the app, and the web copy is generated from it. | Provisional |
| **D-045** | The battery exemption opens a settings screen; it does not ask for the restricted permission. **First run uses the one-tap dialog since T-250** (restricted permission taken). | Provisional, reversed in first run 2026-10-05; **kept 2026-10-06** (L2: as WalkNYC does), justified in T-266 |
| **D-046** | Stamp artwork is generated per place. The emblem carries the category; shape and colour do not. | Provisional |
| **D-047** | The emulator cannot serve a `balanced`-accuracy location request. The recorder was never broken. | Provisional |
| **D-048** | The recording sink is serialised. The OS delivers concurrently and our writes assumed it did not. | Provisional |
| **D-049** | The canvas is ~80 places, not 150–250. The denominator stays, and that is why. | Accepted |
| **D-050** | v1 stops recording barometer and pedometer data. | Accepted |
| **D-051** | The souvenir video is cut from v1. v1 therefore ships with no distribution strategy. | Accepted |
| **D-052** | A place is reached through the passport, and Directions hands off with a fallback. | Provisional |
| **D-053** | The camera frames what you walked, not the island. | Provisional |
| **D-054** | The app follows iOS conventions, on both platforms. | Provisional |
| **D-055** | No Directions button. *Show on map* draws the levada's course. | Provisional |
| **D-056** | The trace is blue, not red. | **Superseded** by D-104 |
| **D-057** | The app uses the platform's map. Google on Android, Apple on iOS later. | **Accepted** |
| **D-058** | The passport shows every place. Uncollected ones are shaded, and still open. | **Accepted** |
| **D-059** | The trace breaks where the movement was impossible, not only where time passed. | Provisional |
| **D-060** | Battery tiers are named by what they do. No percentage until one is measured. | **Superseded** by D-108 |
| **D-061** | A region is a municipality, taken from OSM's boundaries — not a cluster of places. | Provisional |
| **D-062** | v1 ships region progress computed and unshown. The passport already answers "where next". | **Accepted** |
| **D-063** | The souvenir returns to v1 — but **last**. Foundations first. | **Accepted** |
| **D-064** | The canvas is greatest hits, not coverage. Thin regions are allowed to stay thin. | **Accepted** |
| **D-065** | Two ways to earn every stamp. A levada is credited by how much of it you walked. | Provisional |
| **D-066** | The drawn trace is cleaned before it is drawn, and cleaning never moves a point. | Provisional |
| **D-067** | The accuracy cut is a preference, not a veto. A canopy stretch still draws. | Provisional |
| **D-068** | A levada is credited by time as well as distance. You cannot always finish one. | Provisional |
| **D-069** | A walk the user sends, never a walk the app collects. | Provisional |
| **D-070** | ~~The map shows the places you earned~~ ⚠ **Since 2026-10-04 the island view draws no place** (the lead removed the circles); places open from the passport. **Since 2026-10-31, zoomed in to a town (zoom 13), a faint pin for every place; a tap opens its card** (Q1 c, T-303; zoom kept by the lead 31 Oct). Chrome follows the map. | Provisional |
| **D-071** | The map is the product. ⚠ **Partly reversed 2026-08-17: stamps are a priority again** (D-072 made them the revenue). | **Superseded in part** |
| **D-072** | **Free on Play. Trace always free; ~~10~~ stamps + your first levada free; ~~€4.99~~ unlocks the rest.** ⚠ *Allowance and price superseded by D-089.* | **Superseded in part** |
| **D-073** | Marketing is ASO on one free listing. Rank honestly; never claim offline. | **Provisional** |
| **D-074** | ~~The app is **Proa**; the listing is **Proa - Madeira**. Package `com.proa.madeira`.~~ ⚠ **Superseded 2026-09-25 by D-092 (Bruma).** | **Superseded** |
| **D-075** | A stamp you earned but have not paid to see is **locked, never "not collected"**. | **Accepted** (2026-09-25, with D-089) Amended 2026-10-31, accepted by the lead the same day: in the passport, frosted colour with a centred padlock, as the pop-up (A9, T-305). |
| **D-076** | The souvenir film **is the map, played back** — not a bespoke drawing of the route. | **Accepted** |
| **D-077** | Real-device verification comes from **Play's pre-launch report and Firebase Test Lab**, not from owning a phone. | **Provisional** |
| **D-078** | Stamps are **collectibles with a rank** — bronze/silver/gold/platinum by *how many* you have, shown on the passport button. | **Accepted** |
| **D-079** | A stamp is a picture **of its place**, not of its category. Glyphs in `app/`, the assignment in `content/`. | **Provisional** |
| **D-080** | The app is **light**; the passport's album page stays **dark**, because all thirty colourways fail on a light card. | **Accepted** |
| **D-081** | The **pedometer waits for v2** — expo-sensors cannot read Android step history — and `ACTIVITY_RECOGNITION` is stripped meanwhile. | **Accepted** |
| **D-082** | The drawn trace gets **cleanup wired in, an honest line weight, and snapping only to shipped levada courses** — general matching stays deferred. | **Superseded** by D-093 |
| **D-083** | The passport button **is your latest visible stamp**, with the rank as a **metal rim and dark hairline**; the count leaves the button. | **Accepted** |
| **D-084** | **Public v1 ships with Play Billing working**; ~~the closed beta runs unlocked~~ the closed test runs the normal build (amended 2026-10-09). | **Accepted** |
| **D-085** | ~~The home map shows every place faintly~~ ⚠ **Rings removed 2026-09-24** by the project lead: only collected places are drawn, as D-070 said. | **Reversed** |
| **D-086** | The icon and brand mark are **drawn in-house from the stamp artwork**, after the trademark search. | **Accepted** |
| **D-087** | A **walk** is started from the main button and **changes the recorder**; background recording is **automatic recording**, in Settings. After WalkNYC. Pause, and a summary at the end. Amended 2026-10-18: switched off, the map asks to switch it back on, as WalkNYC's does. | **Accepted** |
| **D-088** | A trip ends at the **airport**, on leaving the archipelago, or by the user's **End trip** (*amended 22 Nov:* three days of silence no longer ends it) (trip viewer since D-120), which also turns automatic recording off (⚠ that part Provisional). | **Accepted** |
| **D-089** | **Free tier:** the map free and unlimited; 5 stamps + your first levada free; **one purchase** (€5.99, €2.99 at launch, D-110) unlocks Madeira forever, with set medals and a founder stamp. No subscription. | **Accepted** 2026-09-25 |
| **D-090** | A **quiet progress line** above the outing button, *3 de 80 lugares* and a 3 dp bar, after WalkNYC's. Shown at zero; not tappable; said once to screen readers (by the passport button). Amends D-083/D-085. | **Accepted** (the drawing Provisional) |
| **D-091** | **Billing is `expo-iap`**, straight to Google Play Billing from the phone; no server, **no account**. RevenueCat rejected: it contacts a third party at every launch and holds every purchase. We must prove acknowledgement, pending, offline and restore ourselves. | **Accepted** 2026-09-25 |
| **D-092** | The app is **Bruma**; Play title **Bruma: Madeira Levadas & Roads** (since 2026-12-01). Package stays `com.proa.madeira`. Supersedes D-074. | **Accepted** 2026-09-25; kept after the trademark search (EUTM BRUMA, attorney view open, T-187) |
| **D-093** | **The map lights the roads and paths travelled**, matched on the phone against OSM (`content/roads.json`). Supersedes D-082. | **Accepted** 2026-09-27; thresholds Provisional until T-246 |
| **D-094** | **Motion sensors are a second witness** (Activity Transition API): weights, never filters. Cable cars in the network, drawn faded. Reverses D-050. | **Accepted** 2026-09-27; numbers Provisional until T-246 |
| **D-095** | The map **says when automatic recording works** and warns in an amber banner when not; controls at WalkNYC's size, targets still 60 dp. Amends D-087, D-090. | **Accepted** 2026-09-27, amended 2026-10-31 (T-297) |
| **D-096** | **A new stamp is said when earned:** a quiet notification once per stamp while closed, a pop-up when next on screen. Amends D-011. | **Accepted** 2026-10-04 |
| **D-097** | **The paywall asks, and keeps asking where useful:** a full-screen swiped sheet, reminders on the passport and map, the unlock offered at a new stamp. Nothing false, no purchase notifications, nothing over the roads. Supersedes T-157's rule. | **Accepted** 2026-10-05; amended 31 Oct (Q2, Q3, T-307 gold) and 23 Nov (T-319) |
| **D-100** | **The developer collects no data from users, for now (option A).** Feedback from Play vitals, reviews and the opt-in log and email. Analytics only opt-in, later. | **Accepted** 2026-10-07 |
| **D-101** | **One distance: road lit, each road once** (*km de estradas acesas*), on the home, the passport and the trip viewer. Travelled distance, which counted a road driven twice twice, is gone. | **Accepted** 2026-10-09 (the project lead, L6) |
| **D-102** | **No Google map pins** (`GOOGLE_POIS = 'none'`); parks keep their green. | **Accepted** 2026-10-09; amended 2026-12-06 (T-348) |
| **D-103** | **Buttons stay three colours, each with a reason:** green starts an outing (red ends it), blue for every other main button, gold where a stamp is celebrated. | **Accepted** 2026-10-09 (the project lead, review E, after blue-only and green-only were drawn on the P30) |
| **D-105** | **The offer from the first day:** the passport card counts the free five down; the 3rd and 5th stamps' pop-ups offer the unlock, once each. No offer at the end of first run. | **Accepted** 2026-10-10 |
| **D-106** | **How Android records with the app closed:** moving profiles always use the GPS; stationary keeps no hold and wakes on motion (significant-motion sensor, activity updates). | **Provisional** 2026-10-12; amended 26 Oct (T-286) |
| **D-104** | **The lit roads are deep orange and thinner as the camera zooms out** (4 dp at street zoom, down to 2 dp at the island view, in steps). Blue sat on Google's location dot and route colour, and a fixed width turned a walked town into one blot. | **Accepted** 2026-10-10 (the project lead: "Go ahead with step 1"); colour and widths Provisional until seen outdoors |
| **D-112** | **The exported film is drawn on Bruma's own map** (MapLibre, OSM), since Google's terms forbid map images leaving the app. Free: large signature and end card; paid: small. | Provisional 2026-11-24; T-329 |
| **D-113** | **A short tutorial before the first run's cards**, showing, not selling: three swiped pages, founder stamp and launch price while they last, *Saltar* on every page. | Provisional 2026-12-01; T-320 |
| **D-114** | **No counts in public copy** (listing, site, posts, press): every stated count goes stale. Inside the app, counts from content stay. | Accepted 2026-12-02 |
| **D-115** | **The passport page is cream paper**, the tutorial's, not the dark album: page, stamp rows, island map, unlock banner and place card. The stamp borders carry the edge; nine weak-by-luminance borders judged by eye and held by `contrast.test.ts`. | Accepted 2026-12-06 (the project lead, on a mockup) |
| **D-116** | **Trip totals sent in one tap** to our own inbox (Cloudflare Worker): totals only, never a position, route, place or id. | **Accepted** 2026-12-08 |
| **D-120** | **The passport page is the stamps**: no five-piece bar, no last stamp, no trips, no *Terminar viagem*; a category opens from its whole title; the founder stamp is a medal. The trips and *Terminar viagem* are a sheet behind *Dia X de Y* in the trip viewer. Reverses parts of T-325, T-261, T-204 and D-088. | Accepted 2026-12-28 (the project lead, on a sketch); T-382 |
| **D-121** | **The stamp page is the passport's cream paper**, with a golden glow behind the stamp and a shadow under it, not a black stage. Its shared picture is cream too. The new-stamp pop-up and the unlock sheet stay dark. Amends D-115. | Accepted 2026-12-30 (the project lead, on a mockup); T-397 |
| **D-119** | **The trip video: the island turns under the mist** (TripVideo): dark sea, satellite ground, mist cleared by the road, glowing route, one turn round the island ending north up, 15 s, no dates anywhere. Percentage of car roads lit on the trip's island; the same video for free and paid (no large mark, no Play card); *Informação* and *Câmara* removed; the regional relief in store builds too. Amends D-112, D-089 rule 8. Credits on the last card only. | **Accepted** 2026-12-21, the lead, for version 21 (provisional 16 Dec; T-369). Amended 17 Dec: every day's ends masked, percentage from 10%; 22 Dec: a day's video comes closer (T-374); 23 Dec: its road rests above the Reels caption, the island runs behind the words under a shade, the camera picks the side the mountains leave open, the last card's title on one line, a landing stamp smaller and just above its place (T-377) |
| **D-118** | **The relief is the regional government's 5 m terrain model (2018), cut to 32 m** (zoom 12) over the old SRTM pack, which still fills the sea and the Desertas. +1.9 MB. The maker's name is in the style's metadata. Store builds allowed from 16 Dec: the lead said to treat DROTe's answer as a yes (no licence received). | **Accepted** 2026-12-15 (the project lead, on a four-way comparison at Seixal) |
| **D-117** | **Every trip adds up** (T-314 C): the map, its km, the passport, the medals and the unlock sheet show all trips together, each place once as first earned; a trip is a chapter (trip list, viewer, film, sent totals stay per trip). A place earned again is not celebrated again. **Each trip keeps its own free five**, spent on places new in it (D-089 rule 9). |
| **D-111** | **Ratings only through Google's in-app review sheet**, as a free stamp's celebration closes, from the second stamp (third until 7 Dec), rarely and never beside an offer. No pre-question (review gating). | **Accepted** 2026-11-23 |
| **D-110** | **Launch price €2.99 until 28 Feb 2027**, then €5.99, set in Play Console only. Called a *launch price*, never a percentage off. | **Accepted** 2026-11-23 |
| **D-109** | **Porto Santo has its own passport:** its own count, medal and free stamp, a card at the foot of Madeira's passport (since 27 Oct); the one purchase covers both. Amends D-107, D-024, D-089. | Provisional 2026-10-26 |
| **D-108** | **One way of recording** (as Equilibrado did); Settings keeps one switch. *Começar passeio* stays awake only its first 10 min. Supersedes D-060. | **Accepted** 2026-10-25; amended T-285 |
| **D-107** | **Porto Santo comes with the one €5.99 purchase** (paid users only; still hidden until you are there, D-024). Not v1. Answered 26 Oct: opens on arrival for everyone with its stamps locked, roads free, never in the free five, the paywall names it only after arrival. | **Accepted** 2026-10-22 (the project lead) |
| **D-099** | **Watching a trip, WalkNYC's way:** a still viewer, one page per day, ▶ for the timelapse. The trip share picture was removed 23 Nov (T-327). | **Accepted** 2026-10-07; T-253, T-253b, T-327 |
| **D-098** | **The Portuguese speaks to the user as *tu*** everywhere: strings, notifications, privacy policy, listing. German stays *Sie*. Ends the *tu*/*você* split (third review F1). | **Accepted** 2026-10-06 (the project lead, L1); built in T-255 |

**IDs are stable and never reused.** Supersede rather than delete: mark the old
entry Superseded in the full text and link forward (CONTEXT §9).
