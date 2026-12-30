# Decisions — full text

The complete reasoning for every decision, including rejected alternatives.
**`DECISIONS.md` is the index; this is the body.** Look a decision up here when
the index line is not enough — `grep -A40 "^## D-032" docs/decisions-full.md`.

Split out 2026-08-12: the index plus this file cost a session ~3k tokens to
orient in instead of ~45k to read. Nothing was cut. IDs are stable and are
never reused (CONTEXT §9).

---

## D-001 — No backend. Fully on-device architecture.

**Status:** Accepted

**Decision:** The app has no server, no account, no sync, and no analytics. All data lives on
the device. The only network activity in the app's lifetime is an optional one-time tile pack
download over WiFi.

**Alternatives considered:**

- *Server-side map matching* (the Wandrer/CityStrides model). Rejected: uploading raw
  location traces creates a GDPR controller relationship, an ongoing hosting cost, a breach
  surface, and a dependency on connectivity that Madeira's north and interior cannot supply.
- *Optional cloud sync for backup.* Rejected for v1: it reintroduces accounts and a privacy
  surface to solve a problem the OS-level encrypted device backup already solves.
- *Anonymous analytics only.* Rejected: it would make "no data leaves the device" false, and
  the marginal insight is not worth surrendering the cleanest possible store privacy
  declaration.

**Reasoning:** The bounded geography makes this viable — a global app could not bundle its
map. Going server-free simultaneously solves mobile data cost, privacy, running cost,
offline operation in poor-coverage areas, and store privacy declarations. It is the rare
decision where every constraint points the same way.

**Consequences:** No remote diagnostics; beta feedback must come from voluntary, explicit
trace export. No cross-device history. Losing the phone loses the trip unless device backup
covers it.

---

## D-002 — Curate the canvas. Stamps are the score, not island-wide road coverage.

**Status:** **Accepted** — re-confirmed by the project lead 2026-08-06 after the question was
re-explained in plain terms. OD-3 closed.

⚠ **Amended 2026-08-12 by D-049: the canvas is now ~80 places, not 150–250.** The rest of this
decision — stamps as the hero, geofences as the mechanism, the uncollected places as the
recommendation — stands unchanged. Only the number moved, and it moved because the arithmetic in
CONTEXT §4.1 was never applied to the curated set itself.

**Decision:** The headline metric is a curated collection of notable places, with
per-region progress as supporting detail. Island-wide road coverage percentage is *not* the
hero number.

**The problem this solves:** A tourist is in Madeira for 5–10 days. Against a canvas of every
road on the island, they would light up perhaps 3–5%. The map stays ~95% dark for the entire
trip. GTA's fog map works because you eventually fill it; Fog of World works because
residents play for years. Our user leaves before any payoff. A dark map is demotivating, not
rewarding.

It also fails the second half of the product's purpose. "Where you can go next" does not fall
out of a dark map — on day 2, everywhere is dark. Absence of highlight is noise, not a
recommendation.

**Alternatives considered:**

- *Track all roads, score island-wide %.* Rejected for the reason above.
- *Fog-of-war reveal circles instead of street highlighting.* Reveals area faster and feels
  more generous, and needs no map matching at all. Retained as the **fallback** if the tile
  pipeline cannot preserve OSM IDs (see D-004), and as a possible v1 simplification.
- *Per-region progress alone.* Good, and adopted as a supporting mechanic — there is always a
  nearby win, and it implicitly directs the user. But it does not by itself produce the
  discrete, collectible moments that make a day feel rewarded.

**Reasoning:** A curated set moves every day, produces visible progress in a week, and solves
discovery for free — the uncollected places *are* the recommendations. It also plays to the
one advantage a Madeira-only app has over any global competitor: we can hand-verify every
entry.

**Consequences:** Requires real curation effort (Phase 3). Creates a content pipeline. Makes
the app's quality partly editorial rather than purely technical.

---

## D-003 — "Passport stamps," not "stars."

**Status:** Accepted

**Decision:** The collectible is a stamp in a passport, not a star or a point.

**Alternatives considered:**

- *Stars.* The original proposal. Rejected on two grounds. First, a points currency invites
  the question *"what do I spend these on?"*, and if the answer is "nothing," they feel
  hollow. Second, stars imply a rating scale, which implies places are ranked.
- *Badges/achievements.* More gamified than the audience wants, and harder to make legible
  for an older user.

**Reasoning:** "Passport stamps" is universally understood by travellers of any age, needs no
explanation, is inherently collectible, and is complete in itself — a stamp does not have to
be spent to have value. It also produces a second highly shareable screen: a filled passport
page, which is a souvenir in its own right.

**Consequences:** Requires stamp artwork per POI, which is a real design cost. Also imposes a
complexity-budget discipline: region % *and* stamps *and* highlighted roads is three scoring
systems on one screen. One must be the hero.

---

## D-004 — MapLibre GL Native with offline vector tiles carrying stable OSM way IDs.

**Status:** Accepted (with a defined fallback)

**Decision:** Render with MapLibre GL Native against a PMTiles/MBTiles vector extract of
Madeira. Generate tiles (via Tilemaker, Protomaps or equivalent) such that **stable OSM way
IDs survive into the tiles**, so individual segments can be recoloured at runtime via
data-driven style expressions and feature state.

**Why this specific detail matters:** the OSM way ID is the join key between the visited-set
in SQLite and the geometry on screen. Without it, highlighting an individual street means
regenerating tiles on device, which is not feasible. With it, recolouring thousands of
segments is a GPU-side operation that costs nothing.

**Alternatives considered:**

- *Google Maps / Mapbox SDKs.* Rejected: network-dependent by default, per-request billing,
  weaker offline story, and every tile request leaks position to a third party — which would
  destroy D-001.
- *Raster tiles.* Rejected: cannot recolour individual features at runtime.
- *Rendering our own geometry over a static base.* Considered; adds significant work for no
  advantage once feature state is available.

**Fallback:** if Phase 0.2 shows OSM IDs cannot be preserved through the pipeline,
street-level highlighting is not viable client-side and we fall back to fog-of-war reveal
(D-002 alternative). The product still works, because stamps carry the score.

### ⚠ Revision 2026-08-06 — the feature-state half of this decision was wrong

Research into the framework choice surfaced that **`setFeatureState` is a MapLibre GL JS (web)
API and is not reliably available on MapLibre Native mobile.** As of mid-2026 it has landed on
Android and was only recently brought to Web; iOS parity is unclear and in flux, and the React
Native and Flutter wrappers lag the core library regardless. A maintainer discussion on the
React Native repo (May 2025) states plainly that it is not implemented in the wrapper because
the underlying native mobile SDKs lacked it.

**This is not a framework differentiator — it affects React Native and Flutter equally.** It is
an architecture risk that was mis-assessed here, and it is superseded by **D-022**, which
removes the dependency entirely.

Data-driven style *expressions* remain fully supported and are unaffected. Only the
feature-state mechanism for mutating per-feature values at runtime is in question.

---

## D-005 — Geofences as the system backbone.

**Status:** Accepted

**Decision:** The reward system (stamp collection) is driven by OS geofences, not by
analysing the continuous location stream.

**Reasoning:** OS geofences are handled by the location coprocessor and are effectively free
on battery; they survive app termination *and* force-quit on iOS, where continuous background
location updates do not; they tolerate poor GPS accuracy because the radius can be generous;
and they require no continuous stream at all. Battery, OS-resilience, GPS-tolerance and
privacy all point to the same mechanism. That convergence is unusual enough to build around.

**Alternatives considered:**

- *Proximity detection from the continuous location stream.* Rejected: requires the stream to
  be running (battery), requires the app to be alive (fragile), and fails when accuracy is
  poor.

**Consequences and constraints:**

- **iOS caps simultaneous monitored regions at 20.** With 150–250 POIs, the active set must be
  managed dynamically: register roughly the nearest 18, plus one large "you have left this
  area" region whose exit triggers a reshuffle. Android's limit is around 100, but the same
  mechanism covers both.
- This is painful to retrofit, so it is designed in from Phase 1.

---

## D-006 — Buy the background-geolocation library rather than build it.

**Status:** **Superseded in part by D-025 (2026-08-06).** The technical assessment below still
stands — it is the best-in-class option and the right thing to buy *if we need it*. What
changed is the sequencing: it is now a contingency purchase, not a starting assumption.

**Decision:** Use Transistor Soft's `react-native-background-geolocation` /
`flutter_background_geolocation` (paid licence).

**Reasoning:** It encapsulates years of accumulated platform-specific battery, permission and
OEM-survival quirks that we would otherwise rediscover painfully and slowly — the exact
category of problem where in-house implementation looks cheap and is not. It is the
highest-leverage money on the project.

**Alternatives considered:**

- *Free/open-source plugins.* Generally weaker on the hard parts: OEM killers, deferred
  updates, permission escalation flows, termination survival.
- *Writing native CoreLocation and FusedLocationProvider integration ourselves.* This is the
  main argument for going fully native, and buying the library removes it.

**Consequences:** A licence cost, and a dependency on a third party for the most critical
subsystem. Mitigated by the fact that its behaviour is well documented and the raw data it
produces is ours.

**Licence terms, checked 2026-08-06:** the plugin wrapper is Apache-2.0, but it wraps
Transistor Software's proprietary native iOS/Android SDKs, which require a paid licence for
production use. Pricing is a **perpetual, one-time, per-app-identifier fee** — Starter is
**$399 for one app**, covering both iOS and Android, unlimited users and devices, including one
year of updates. Higher tiers cover more apps. Restrictions are the usual: no resale or
sublicensing of the SDK or keys, binary distribution embedded in your own app only,
non-transferable, no warranty.

**Unresolved:** the published terms say a licence is needed for "production use" but do not
explicitly state whether debug/development builds run unlicensed. In practice these SDKs
normally work in debug and fail licence validation in release builds, which would mean the
whole app can be built and tested before paying. **Confirm with Transistor directly before
planning around it** — it determines whether the $399 is an up-front cost or a
pre-launch one.

---

## D-007 — React Native or Flutter, not fully native.

**Status:** Accepted. Specific framework resolved 2026-08-06 — **React Native** (D-023).

**Decision:** Build cross-platform rather than two native apps.

**Reasoning:** The main argument for native was fine-grained control over background location
and battery. D-006 removes that argument, since the library provides equivalent control from
either framework. Native would buy marginal additional battery control for roughly double the
work — not worth it for v1.

**Open sub-decision:** React Native vs Flutter — resolved by recommendation in **D-023**.

---

## D-008 — The app must be fully usable with "While Using" permission only.

**Status:** Accepted. ⚠ **Amended 2026-10-05 (T-250, the project lead's pick of the drawn first
run, O2):** on Android, Always is now asked **in first run**, on its own card right after the
While-Using grant, as WalkNYC does; the card carries Play's prominent disclosure. Still never a
gate: *Prefiro iniciar eu* moves on and is never asked again. iOS keeps the later upgrade below.

**Decision:** Background ("Always") location is an *upgrade*, never a gate. The app ships a
complete experience with While-Using permission via an explicit start/end recording mode, and
requests Always later — around day 2, after the user has already seen a filled-in trail and
understands why it helps.

**Reasoning:** Background location is the hardest permission on both platforms and is getting
harder.

- **iOS** cannot request Always up front; the flow is While-Using then escalate. iOS then
  periodically shows the user a map of everywhere the app tracked them and asks whether to
  continue. To a non-technical 80-year-old that reads as a security warning, and they will
  tap Deny.
- **Android 11+** cannot request background location inline at all — the user must be sent to
  a system settings screen. It also requires a prominent-disclosure screen beforehand and a
  permanent foreground-service notification.
- **Google Play reviews these apps manually and rejects many**, requiring a demonstration
  video and written justification. Apple pushes back too unless the purpose strings are
  excellent.

**This alone could sink the app** if onboarding depends on it. Gating install-time
onboarding on the hardest permission in mobile is the single most avoidable way to fail.

**Consequences:** Two supported operating modes, and therefore more testing surface. A
permission-downgrade detector is required, because iOS can silently drop Always → While-Using
mid-trip.

---

## D-009 — Bias matching toward false positives.

**Status:** Accepted

**Decision:** When in doubt, credit the user. The governing rule:

> **Be generous filling in gaps between things you are certain about.
> Be strict about what you are certain about.**

Credit the connection; verify the endpoints.

**Reasoning:** A missed levada is an uninstall — the user did the hard thing and the app did
not notice. That is the worst possible failure. But unlimited generosity is equally fatal in
a different way: if stamps fire when someone merely drives past a trailhead, the entire
collection becomes worthless and the reward evaporates. The asymmetry resolves cleanly by
separating the two questions: *were they there* (strict) and *how did they get between two
places we know they were* (generous).

**Concrete rules derived from this:**

| Situation | Treatment |
|---|---|
| Fix at tunnel portal A, then portal B, plausible elapsed time | Credit whole tunnel — this is a certainty, not a guess |
| Signal gap with a plausible shortest path (<~30 min, <~15 km) | Credit the route |
| Levada trailhead + exit point | Credit the entire walk; levadas are linear with no mid-route exits |
| GPS dead but pedometer + barometer show a climb from a known trailhead | Credit via sensor fallback |
| In a POI geofence for N minutes at walking pace | Award stamp |
| Passing a POI geofence at 60 km/h | **Do not** award stamp |

**Consequences:** Requires the tunnel portal and levada corridor data in the content pack.
Requires a confidence value stored per credit so thresholds can be retuned later against real
data without re-collecting anything.

---

## D-010 — Retain raw traces; treat matching as a replaceable layer.

**Status:** **Accepted** — re-confirmed by the project lead 2026-08-06 after the question was
re-explained in plain terms. OD-6 closed.

**Decision:** Raw fixes and sensor samples are stored immutably and never discarded during a
trip. Matching outputs are derived and fully regenerable.

**Reasoning:** The raw trace is the only irreplaceable asset. Algorithms, scoring and
visualisation can all be rewritten and re-run over stored history, retroactively improving
every user's map. A missed recording can never be recovered. A week of batched fixes is a
trivially small amount of data.

**Tension:** GDPR data-minimisation would argue for discarding raw data after matching. This
is weighed against the fact that nothing ever leaves the device, so the exposure is minimal.

**Counterweight:** a single, obvious "delete all my data" control.

---

## D-011 — Exactly two notifications per trip.

**Status:** Accepted

**Decision:** Despite the "ghost app" framing, the app sends two notifications in a normal
week:

1. **Day-1 health check** (12–24h after install): confirmation that recording is working —
   or, if it is not, the one interruption worth making while six days remain to fix it.
2. **The reveal** at trip end.

**Reasoning:** A true silent ghost has a catastrophic failure mode: if tracking dies on day 2
and the user opens the app on day 7 to find three-quarters of their trip missing, that is
worse than never having installed it. Two messages in seven days is not intrusive; it is the
difference between a delightful surprise and a silent failure discovered too late.

**Alternatives considered:**

- *Zero notifications.* Purest expression of the concept, but it makes silent failure
  undetectable and unrecoverable.
- *Daily summaries.* Rejected: destroys the surprise, adds nagging, and contradicts the
  entire product concept.

⚠ **Amended 2026-10-04 by D-096: new stamps are announced by a quiet notification of their own, outside this budget, on the project lead's instruction.** The trip's two messages and their budget are unchanged.

**Amended 2026-08-12 — the budget holds at two. Confirmed by the project lead.**

T-052b built a continuous check that notices a recorder which is running and receiving nothing
(D-047 is the day it was needed). The obvious next step was to let it *tell* the user, which
would have been a third notification. **Rejected, and this is the reasoning to keep:**

- Its threshold, `SILENCE_TOLERANCE`, is **provisional and unmeasured**. Spending a permanent
  interruption on a guessed number is how a false alarm becomes a habit, and
  `healthCheckPolicy`'s own header explains at length why a false alarm here is expensive: it
  teaches a tourist to distrust the app, and the fixes they reach for — reinstalling, revoking
  permissions — make things worse.
- **The day-1 check already covers the case for a user who is not looking.** It asks the same
  question at 14 hours and spends a notification that is already budgeted. The new check's value
  is that it answers in *minutes* and costs *nothing*, which is worth having on the debug screen
  and in a field test without being worth an interruption.
- A third message is also a scope change, and CONTEXT §9 puts that with the project lead rather
  than in a commit.

**The revisit trigger is T-051.** If the soak shows silence that the day-1 check would miss and a
user could act on, this comes back — with a measured threshold, and probably by *sharpening the
day-1 check* rather than adding a third message.

---

## D-012 — Airport geofence as the trip-end trigger.

**Status:** Accepted

**Decision:** Trip end is detected primarily by a geofence around Madeira Airport, with Porto
Santo airport and the Funchal cruise terminal as additional triggers. Fallbacks: leaving the
island bounding box, or 24h+ without data.

**Reasoning:** This is the best moment in the entire product. The user arrives to fly home,
their phone buzzes, and they are sitting in a departure lounge with nothing to do and a head
full of the trip they just had. That is the ideal context for both the emotional payoff and
the share action that constitutes our entire distribution strategy. It is also trivial to
implement — a geofence and a notification.

---

## D-013 — The souvenir video is the distribution strategy.

**Status:** Accepted

**Decision:** The end-of-trip 9:16 vertical video is treated as a headline feature and gets
disproportionate polish. Watermarked, clean, aesthetic.

**Reasoning:** There is no organic App Store search term that finds this app. Nobody searches
"Madeira exploration tracker" — they search "Madeira hiking" and land on AllTrails. The user
installs once, uses it for seven days, and goes home; there is no retention loop and no
in-app virality.

But consider who sees the video when it is posted: **people who follow someone who just went
to Madeira.** That is an extraordinarily well-targeted audience for a Madeira app, and it
costs nothing. Every trip that ends is a free, perfectly-aimed advertisement — *provided the
video is good enough that people actually post it.*

**Alternatives considered:**

- *Partner distribution* (rental car companies, hotels, quintas, tour operators, the regional
  tourism board, cruise lines). Analysed and judged higher-leverage per unit of effort than
  App Store optimisation, but **explicitly set aside by project decision** in favour of
  organic sharing. Recorded here because it remains the obvious fallback if organic sharing
  underperforms.
- *Paid acquisition.* Not viable at the likely ARPU.

**Consequences:** The video's quality is not a polish item; it is load-bearing. If it is
mediocre, the app has no distribution at all.

---

## D-014 — Printed poster / physical souvenir monetisation deferred.

**Status:** Deferred (see OD-4)

**Decision:** No monetisation in v1. Free, no in-app purchases, no ads.

**Reasoning:** Ads would destroy the privacy position outright (ad SDKs collect location and
IP by default, making "no data leaves the device" false). The printed-map idea — the
Polarsteps model, where the app is free and the money is in a physical artefact people buy on
holiday — is commercially the most credible option and was analysed favourably, but the
project lead has parked it for now.

**Context worth preserving:** on realistic numbers (well over a million annual visitors, a
0.1–0.5% install rate for an unknown niche app with no marketing) a paid app at ~€4 would
gross a few thousand to perhaps €20k a year before store fees. That is a side project that
pays for itself, not a business. Raising ARPU via a physical product is the lever that
changes that arithmetic, if the project ever wants it to.

---

## D-015 — Accessibility beats aesthetics where they conflict.

**Status:** Accepted. **The encoding below is revised by D-026 (2026-08-08)** — the app ships
two styles, so "visited is brighter" holds only in the dark one; in the light style visited is
darker and heavier. The rule itself is unchanged and is the part that matters: *never
differentiate by hue alone, and unvisited must stay legible.*

**Decision:** Unvisited roads render as a legible mid-grey, not near-black. Visited segments
are differentiated by **brightness and line weight**, not hue alone.

**Reasoning:** A dark map with very low-contrast unvisited roads is precisely what reduced
contrast sensitivity and age-related lens yellowing struggle with — the stated "80+ must be
able to use it" goal directly contradicts the stated "dark map with shaded unvisited roads"
aesthetic. If unvisited roads are too dim, an older user cannot read the map at all, and it
stops being a map and becomes a mood. Differentiating by brightness *and* weight rather than
colour alone also covers colour vision deficiency for free. The map must also stay readable
in bright outdoor sunlight.

**Related constraints adopted:** tap targets 60dp minimum (not 44), system font scaling
respected for labels, one hero number on the primary screen.

**Note on "less text":** minimal does not mean unlabelled. Older users often want
*confirmation* of what a control does. The target is one screen with a small number of
large, clearly-named things — not an unlabelled interface.

---

## D-016 — Mask the user's accommodation in exports by default.

**Status:** Accepted

**Decision:** Detect the most frequently visited overnight location and mask a radius around
it in all shared exports. Alternatively or additionally, trim the first and last stretch of
each day's trace.

**Reasoning:** The souvenir video is an export of location history. A trace that returns to
the same house every night publishes the user's accommodation — and by extension, when it is
empty — to a public social feed. This is the single genuine privacy risk in an otherwise
airtight design, and it comes from the app's most-promoted feature. The fix is cheap and it
is the kind of detail that earns trust and good reviews.

---

## D-017 — All Madeira-specific content lives as data, not code.

**Status:** Accepted

**Decision:** The POI list, region boundaries, levada corridors, tunnel portals, stamp
artwork and tile pack all live in `content/`. The application contains no hardcoded island
knowledge.

**Reasoning:** Costs nothing now and saves everything later. The bounded scope is the moat
today — hand-curation is exactly what a global competitor cannot do. But if this works, the
natural next move is the Azores, Tenerife or Gran Canaria, and that should be a content pack
rather than a rewrite. The moat must not become the ceiling.

**Reinforced by D-021:** Porto Santo is the first test of this rule. If adding a second island
requires touching anything in `app/`, the content/code separation has already failed.

---

## D-018 — Never build navigation.

**Status:** Accepted

**Decision:** Tapping a place shows a minimal card — name, photo, distance, and a single
"Directions" button that hands off to Apple or Google Maps. The app never draws a route to
follow.

**Reasoning:** Turn-by-turn navigation is an enormous engineering surface, is done far better
by incumbents the user already has installed, would require live routing data (breaking the
offline architecture), and would be a battery catastrophe. Handing off costs one button.

---

## D-019 — Build the recorder before the visualisation.

**Status:** Accepted

**Decision:** Phase 1 delivers a durable recorder with only a debug UI. The map, stamps,
matching and souvenir all come afterward.

**Reasoning:** Follows from D-010. The trace is the only thing that cannot be recreated
later. Every other layer can be rewritten and re-run over stored data. Building the pretty
part first and the reliable part second is the standard way these projects fail.

---

## D-020 — Validate physical assumptions before committing to street-level matching.

**Status:** Accepted

**Decision:** Phase 0 walks a real levada and drives a real tunnel route with a raw logger
before any matching code is written, and commits the resulting traces as permanent test
fixtures.

**Reasoning:** Madeira is close to the worst case for GPS map matching — well over a hundred
road tunnels with the VR1/VE1 substantially underground, vertically stacked roads where the
expressway runs above or below the old coastal ER101, and dense Laurissilva canopy over the
levadas that are the island's defining activity. Whether street-level matching is viable at
all depends on facts we do not yet have. A weekend of fieldwork answers it, and the resulting
traces become the regression suite that every future matching change is tested against.

**Caveat raised and resolved 2026-08-06:** this assumed whoever does the fieldwork is on the
island. **Confirmed — the project lead lives in Madeira.** Phase 0 is genuinely cheap, the
"validate before building" sequencing stands unchanged, and field validation is a continuous
capability rather than a one-off trip. See CONTEXT.md §5a.

---

## D-021 — Porto Santo is in scope for v1.

**Status:** Accepted — decided by the project lead 2026-08-06 (OD-2 closed)

**Decision:** Porto Santo is included **structurally but not editorially.**

Clarified by the project lead 2026-08-06: include it now because retrofitting later is more
expensive, but **do not spend curation effort or design attention on it.** It stays "in the
shadows" for v1.

| Include now (cheap, or a correctness requirement) | Defer |
|---|---|
| Tile extract bounds cover both islands — one flag | POI curation beyond a handful of obvious entries, or none at all |
| Both islands treated as one region for trip-end detection — **correctness, not polish** | Sub-regions or per-region progress breakdown for Porto Santo |
| Ferry crossing excluded from gap bridging — **correctness** | Stamp artwork |
| Porto Santo airport as a trip-end trigger | Any dedicated UI, copy, or design consideration |

The two "correctness" rows are not optional. Without them, a Porto Santo day trip **falsely
ends the trip** and the ferry crossing gets credited as a road route — active bugs for Madeira
users, not merely missing Porto Santo features. Everything else can wait indefinitely.

**Alternatives considered:**

- *Madeira only.* Smaller tile pack, less curation work, simpler trip-end logic. Rejected
  because visitors who ferry or fly over — a genuinely common day trip — would get an
  unrecorded gap in the middle of their map, which is exactly the "the app didn't notice what
  I did" failure that D-009 exists to prevent.

**Reasoning:** The incremental cost is small and front-loaded: a slightly larger tile extract,
a handful of additional POIs, one more region, and one more airport geofence. Retrofitting a
second island later is disproportionately more work than including it now, because it would
force the region and trip-end models to be generalised after they had already been built
around a single landmass.

**Consequences:**
- Tile extract bounds must cover both islands (T-022).
- Trip-end detection needs Porto Santo airport as an additional trigger (T-099), and the
  "left the island bounding box" fallback must treat the two islands as one region — otherwise
  a day trip to Porto Santo would falsely end the trip. **This is a real edge case and is the
  main hidden cost of this decision.**
- The ferry crossing itself will produce a long, unmatched marine gap. Gap bridging (T-088)
  must not attempt to credit a road route across it.
- Porto Santo is the first real test of D-017: adding it must not require changes in `app/`.

---

## D-022 — Draw visited segments as our own overlay, not by recolouring basemap features.

**Status:** **Accepted** — recommended 2026-08-06, confirmed by the project lead 2026-08-08.
T-016a closed. This was the last Provisional entry from the planning phase.

**Decision:** The vector tile pack provides a **dumb dark basemap only**. Visited roads and
levadas are rendered as a *separate overlay layer* built from geometry we already hold in the
local `road_graph` table, rather than by mutating the styling of features inside the basemap
tiles.

**What prompted this:** the D-004 revision above. `setFeatureState` is not reliably available
on MapLibre Native mobile, so the originally planned recolouring mechanism cannot be depended
on.

**Alternatives considered:**

- *Feature state on basemap features* (the original D-004 plan). No longer viable — see the
  D-004 revision.
- *Runtime filter expressions listing visited OSM way IDs.* Technically works with plain
  data-driven expressions and no feature state. Rejected as the primary approach: the
  expression grows with every visited segment, and a filter containing thousands of IDs is a
  poor thing to re-evaluate on every frame.
- *Regenerating tiles on device.* Not feasible.

**Reasoning:** We already need the full road/path geometry locally for map matching (T-082) —
it is not an extra asset, it is one we are building anyway. Drawing from it directly is
straightforward, framework-independent, and removes a dependency on an unstable upstream API.

**Consequences — and one is genuinely good:**

- **T-024 stops being a decision gate.** Stable OSM way IDs no longer need to survive into the
  rendered tiles, because we are not addressing tile features at runtime. IDs are still wanted
  as the join key between matching output and local geometry, but that is entirely within our
  own data. **This removes the single biggest technical risk in Phase 0.**
- The fog-of-war fallback in D-004 is correspondingly less likely to be needed.
- **New risk introduced:** the overlay must align visually with the basemap's own road
  rendering, or roads will appear doubled or offset. Both derive from the same OSM extract so
  the geometry should match exactly; the fiddly part is matching line widths across zoom
  levels. Mitigation: consider suppressing road rendering in the basemap style entirely and
  drawing *all* roads — visited and unvisited — from our own overlay, which makes alignment
  a non-issue by construction.
- Rendering performance must be verified against the full island road network, not a sample
  (T-064 already covers this).

---

## D-023 — React Native.

**Status:** **Accepted** — 2026-08-06. Recommended on technical merit at the project lead's
request, then confirmed by them. **OD-1 closed. Phase 1 is unblocked.**

**Context that matters for everything downstream:** the project lead has **no JavaScript, web
or TypeScript experience** and chose React Native anyway, on the strength of the technical
argument. They will be learning the language alongside the project. Explanations, code style
and library choices should assume no prior JS idiom — see CONTEXT.md §6.7.

**Decision:** Build in React Native with `@maplibre/maplibre-react-native` v11.

**This is a close call, and it reverses an earlier lean toward Flutter** made before the
`setFeatureState` research (D-004 revision / D-022). That earlier lean rested substantially on
Flutter's in-framework rendering being an advantage for the souvenir video; `react-native-skia`
largely neutralises it.

**Reasoning, specific to this app rather than general framework preference:**

1. **The core screen is a native map view, permanently on screen.** React Native's new
   architecture (Fabric/JSI) embeds native views as first-class components. Flutter renders its
   own UI and embeds native views through the platform-view layer, which is an extra
   composition step for the one view this app is built around. This is the deciding factor.
2. **maplibre-react-native v11 aligns its Layer API with the MapLibre GL JS style spec.**
   Style-spec-compliant paint and layout props can be spread directly onto a Layer with no
   translation. Our workload is exactly this: hand-authoring a custom dark style plus overlay
   layers (D-022). It is a direct fit for the work we will actually be doing.
3. **`react-native-skia` covers the Phase 5 souvenir video**, removing what would otherwise
   have been Flutter's clearest advantage.
4. **Versioning signals.** maplibre-react-native is at an actively developed v11; the Flutter
   MapLibre plugin remains 0.x after years, which carries no API-stability guarantee.
5. **Background location is genuinely neutral** — Transistor Soft ships equivalent-quality
   plugins for both (D-006).

**Accepted risk:** v11 shipped April 2026 as a full API overhaul, new-architecture-only. We are
adopting a recent major rewrite, and should expect some churn and thinner community answers for
v11-specific problems. Judged acceptable because the API change moves *toward* the GL JS style
spec, which is the direction our own work needs.

**What would change this:** if the project lead has substantial Flutter/Dart experience and no
JavaScript background, familiarity outweighs every point above and Flutter should win instead.
This was asked and not answered; the recommendation assumes no strong existing preference.

### Revised 2026-08-06 after the free-stack decision (D-025)

Adopting the free location stack changes the comparison, and one earlier claim was wrong.

**Correction:** the assertion in D-025 that Flutter's free geofencing was "fragmented" was
overstated. Maintained free options exist on both sides — notably `native_geofence` (updated
April 2026, with reboot persistence and foreground-service support) and
`geofence_foreground_service` (March 2026). Flutter's free stack is two packages
(`geolocator` + a geofencing package) rather than one, and community-maintained rather than
first-party, but it is not neglected.

**Now genuinely equal:** free geofencing availability, the underlying native battery
behaviour, MapLibre core, store compliance, and the privacy architecture.

**React Native / Expo advantages, revised:**

1. **One first-party package.** `expo-location` covers background location *and* geofencing,
   maintained by Expo as a company. Flutter needs two community packages for the same job.
   Since geofences are the architectural backbone (D-005), the number of independent
   maintainers that backbone depends on is a real consideration.
2. **The map view is the entire app**, and React Native embeds native views as first-class
   components rather than through a platform-view composition layer. Unchanged and still the
   strongest structural point.
3. **maplibre-react-native v11 mirrors the MapLibre GL JS style spec**, so the whole MapLibre
   web documentation and example corpus transfers directly to our custom dark style and
   overlay work (D-022). For a solo developer this is a significant practical accelerator.
4. **Expo tooling (EAS Build)** removes most Xcode/Gradle handling. This matters
   disproportionately if the project lead is new to mobile development.
5. `react-native-skia` covers the Phase 5 souvenir video.

**Flutter advantages, revised:**

1. **Map matching.** Still the strongest counter-argument. Dart compiles to native code and
   runs in Isolates, so the matching engine is written once in the app's own language. In React
   Native, if matching proves too slow on the JS thread, it may need rewriting natively in both
   Swift and Kotlin. Measure early in Phase 4 (see the note above).
2. **`native_geofence` advertises reboot persistence**, which may address the Android
   termination gap identified in D-025 *better* than `expo-location` does. Worth verifying if
   Android recording reliability becomes a problem.
3. Single language, one toolchain, historically less upgrade churn.
4. More consistent rendering on low-end Android devices.

**Recommendation unchanged: React Native.** The map-view embedding, the style-spec
documentation transfer, and the single first-party location package together outweigh the
matching-engine concern, which is measurable and mitigable.

**Resolved:** the project lead confirmed they have **no** JavaScript or web background, and
chose React Native regardless. Under that condition the recommendation was still React Native —
Expo's tooling lowers the barrier to actually shipping more than Flutter's single-language
story helps — but it was genuinely close, and Flutter would not have been a mistake.

**One risk this raises:** the matching-engine-in-JS concern (Flutter advantage #1) is now
*sharper*, because diagnosing a performance problem is harder in an unfamiliar language.
Mitigation is unchanged but more important: **measure matching throughput early in Phase 4
rather than late.** The fallback is not necessarily a full native rewrite — chunking the work
across batches, or pushing only the hot inner loop native, are both cheaper options to try
first.

**Honest counter-argument, recorded 2026-08-06 so it is not lost:** map matching (Phase 4) is
the one genuinely CPU-heavy workload in the app. Flutter compiles Dart to native code and can
run it in an Isolate, so the matching engine would be written once in the app's own language.
In React Native, heavy computation on the JS thread is the framework's classic weak point — if
matching proves too slow in JS, it would have to be rewritten natively in both Swift and
Kotlin, which is double work and a real cost. Mitigating factors: matching runs in occasional
background bursts rather than interactively, and a day's batch is only a few hundred to a few
thousand fixes against an indexed SQLite graph, which is probably fine in JS. **This should be
measured early in Phase 4 rather than assumed.**

---

## D-024 — Porto Santo stays hidden until the user goes there.

⚠ **Amended by D-107 (2026-10-22, answered 26 Oct): Porto Santo is part of the paid passport.** The gate below stands and opens on arrival for everyone; its stamps are paid and never in the free five (D-107).

**Status:** Accepted — proposed by the project lead 2026-08-06

**Decision:** The app presents itself as a Madeira app. Porto Santo does not appear in the map,
the region list, or anywhere in the UI until the device's location indicates the user is
actually there. On arrival it unlocks — map, roads, stamps — and stays unlocked permanently.

**Reasoning:** This is a better answer than the "include it but deprioritise it" framing in
D-021, and it resolves the tension that decision was carrying.

- **It protects the simplicity constraint.** A second island visible on day one is a second
  thing to understand, on a screen whose entire design goal is having as little as possible on
  it. Hidden, it costs the user nothing.
- **It protects the progress mechanic.** Porto Santo's places would otherwise sit permanently
  uncollected in the counter for the ~90% of users who never go, dragging the headline number
  down and implying they had failed to do something. Hidden, they are simply not in the
  denominator.
- **It turns a scope compromise into a product moment.** An unexpected unlock on arrival is
  exactly the kind of surprise the app is built around — the same instinct as the airport
  reveal (D-012).

**Implementation notes:**

- The tile pack still contains both islands from day one (D-021) — bundled, not rendered. It is
  a rendering and UI gate, not a data gate. No download, no network, no extra complexity.
- Unlock trigger: an island-level geofence around Porto Santo. Once set, the unlock flag is
  permanent.
- Map camera bounds are Madeira-only until unlocked, then widen.
- The stamp denominator must be computed over *unlocked* regions only, or the counter breaks in
  exactly the way this decision exists to prevent.
- **Independent of unlock state:** the trip-end and gap-bridging correctness fixes in D-021
  still apply always. A user who has never unlocked Porto Santo can still take the ferry, and
  must not have their trip falsely ended or the ocean credited as a road.
- Because Porto Santo is a bonus rather than baseline content, its POI list can stay minimal
  indefinitely without the app feeling incomplete.

---

## D-025 — Start on the free location stack. Treat the paid SDK as a contingency.

**Status:** Accepted — 2026-08-06, on a cost-effectiveness requirement from the project lead

**Decision:** Build Phase 1 on **`expo-location`** (free, MIT, part of the Expo SDK). Put the
recorder behind a `LocationProvider` interface. Purchase the Transistor Soft licence **only if
the Phase 1 acceptance tests fail** on the free stack.

**What prompted this:** the $399 licence was recorded as a starting assumption in D-006 without
first checking whether the free option could carry our specific architecture. It can — mostly.

**What `expo-location` actually provides (verified 2026-08-06):**

| Capability we need | Free stack |
|---|---|
| Geofence region monitoring (`startGeofencingAsync`) | ✅ |
| Batched/deferred delivery (`deferredUpdatesInterval` / `deferredUpdatesDistance`) | ✅ |
| Activity-type hinting (`activityType`, iOS) | ✅ |
| Auto-pause when stationary (`pausesUpdatesAutomatically`, iOS) | ✅ |
| Android foreground service with notification | ✅ |
| **iOS: system relaunches a terminated app for geofence events** | ✅ |
| Geofence caps — iOS 20, Android 100 | Same as native; our dynamic set manager (D-005) already handles this |

**The one real gap:** *"Android: a terminated app will not automatically restart when a location
or geofencing event occurs, due to platform limitations."* Transistor's native SDK invests
heavily in exactly this — restart machinery, boot receivers, and motion-detection intelligence
hardened against OEM process killers.

**Why the gap is survivable, and why this is not a lucky accident:** our architecture was
already built around geofences precisely because they survive termination (D-005), and around
stamps rather than road coverage precisely so the reward survives recording failure (D-002). On
iOS — where geofence relaunch works on the free stack — the backbone is intact. On Android, the
foreground service (already required by D-006's platform analysis) keeps the process alive so
that termination is the exception, and the day-1 health check (D-011) catches the cases where
it is not. **The design decisions that made this app battery-efficient and fault-tolerant are
the same ones that make the paid SDK optional.**

**Alternatives considered:**

- *Buy Transistor up front (D-006 as originally written).* Rejected as premature: $399 spent
  before any evidence that the free stack is insufficient, on a project with no revenue.
- *Write the native layer ourselves.* Rejected — this is the work Transistor encapsulates, and
  it is a poor use of time compared to either alternative.
- *`react-native-background-geolocation` (mauron85 fork).* Not seriously considered; long
  unmaintained.

**Why this is safely reversible:** the recorder writes to `raw_fix` behind an interface. Only
the provider implementation changes; matching, storage, progress and presentation are all
untouched. The switch is contained to one subsystem, and by then we would have real soak-test
data proving it is necessary.

**Decision rule — buy the licence if any of these fail on the free stack:**
- T-051 — 72-hour untouched-device soak produces a continuous trace
- T-052 — iOS force-quit does not permanently stop recording
- T-053 — recording survives on an aggressive Android OEM device
- T-054 — battery cost stays within ~5% per 12-hour day

**Consequence for OD-1:** see the revised comparison in D-023. An initial claim that Flutter's
free geofencing was "fragmented" was overstated and has been corrected there — maintained free
options exist on both sides.

---

## D-026 — Two map styles: light for use, dark for the souvenir. Terrain, not buildings.

**Status:** Provisional — chosen by the project lead 2026-08-08, but not yet validated against
real tiles or in real Madeira sunlight. Confirm after T-025.

**Decision:** The app ships **two MapLibre styles built from the same tile pack**:

- a **light** style for everyday in-app use, and
- a **dark** style used by the souvenir renderer (Phase 5), also offered as a user preference.

Both are produced by **starting from an existing permissively-licensed basemap style and
subtracting** — Protomaps' basemap themes, or CARTO Positron / Dark Matter over an
OpenMapTiles-schema build — rather than authored from a blank file. Confirm the licence terms
of whichever is chosen; both are permissive, but check.

Figure-ground comes from **shaded terrain**, not building footprints.

**What prompted this:** the project lead brought WalkNYC (a New York walking-coverage app built
on Apple Maps) as a visual reference. See `docs/design-brief.md` for the full reading.

**Alternatives considered:**

- *Dark only* — the original assumption behind D-015 and T-058. The fog-of-war metaphor is
  natively dark: unvisited is dim, visited lights up. It also makes a far more striking souvenir
  video, which is load-bearing (D-013). **Rejected as the sole style** because dark screens are
  genuinely hard to read in direct sunlight, and CONTEXT §6.5 requires outdoor legibility. The
  users are outdoors all day; this is not a hypothetical.
- *Light only* — best outdoors, but "roads light up" barely means anything against a light
  ground. Visited would have to render *darker* or heavier, which reads as underlining rather
  than revealing, and it weakens the souvenir badly.
- *Apple Maps / `MKMapView`* — the reference app's own choice. **Rejected on four hard stops:**
  no offline tile API is exposed to third-party apps (breaking two of the six hard constraints
  in CONTEXT §3, and T-063 outright); every pan and zoom leaks position to a tile server,
  reversing CONTEXT §4.7; the basemap cannot be dimmed, so there is no fog of war at all; and
  there is no Apple Maps SDK for Android, so the app would need two maps and look like two
  different products. This is the same reasoning that rejected the Google and Mapbox SDKs in
  D-004.
- *Authoring cartography from scratch.* Rejected as unnecessary work and the main reason the
  design phase had stalled.
- *Building massing* (WalkNYC's actual signature look). Rejected: OSM building coverage in
  Madeira is patchy outside Funchal, buildings add tile weight against T-026, and they compete
  visually with the only thing meant to light up. Madeira's defining feature is its relief, not
  its built form.

**The counter-argument, recorded because it is a real one.** Raised by the project lead
2026-08-08: *Apple Maps carries familiarity — most users have seen it before, and a familiar map
is easier to read.* This is true and should not be dismissed.

The resolution is a distinction between **conventions** and **styling**. Familiarity comes from
map conventions — water is blue, parks are green, roads are lighter than the ground they sit on,
labels look like map labels, north is up by default — and from **interaction**, which MapLibre
provides identically: pinch to zoom, drag to pan, two-finger rotate. Every one of those is kept.
What is discarded is Apple's *POI density and brand look*, which is precisely the part that would
compete with the trace. A custom style can be more familiar-feeling than Apple Maps for this
task, because it does less.

**Reasoning:** the two styles are two text files over one tile pack, and the souvenir renderer is
already a separate path (T-105), so this is far cheaper than it sounds. It resolves a genuine
conflict — D-015's accessibility priority pulls light, D-013's distribution strategy pulls dark —
without either losing.

**Consequences:**

- **D-015's encoding is style-dependent, not absolute.** "Visited is brighter" holds in the dark
  style. In the light style, visited must be differentiated by **weight and darkness**. The
  underlying rule survives unchanged and is the one that matters: *never differentiate by hue
  alone, and unvisited must stay legible.*
- T-058 and T-060 now cover two styles. A new task (T-139) covers the souvenir dark variant.
- A light/dark preference joins settings (T-140).
- Shaded terrain increases tile pack size — a direct input to T-026.
- **A quality bar, testable rather than aspirational:** the map reads at a glance in Funchal
  midday sun; the trace is unambiguously the brightest thing on screen; label load stays low
  enough that the island's shape carries the composition. Test outdoors, not at a desk.

---

## D-027 — The passport is organised by category, not by region.

**Status:** Provisional — chosen by the project lead 2026-08-08.

**Decision:** The passport screen's primary axis is **place category**, with five named rows:

> **Viewpoints · Levadas · Villages · Beaches · Landmarks**

There is deliberately **no "Other" row.** Every curated place must belong to one of the five.

Region does not disappear — it moves to the **map screen**, where it does the "where should I go
next" job. Each POI therefore carries both a `category` and a `region_id`, and both live in the
content pack, never in `app/` (D-017).

**Alternatives considered:**

- *Region as the primary axis* (the original plan in T-073/T-074). Regions are better at
  **discovery** — an empty region is a recommendation, which is half of what D-002 is for. But
  they are worse at **collecting**, and the passport's entire job is collecting.
- *An "Other" / miscellaneous row.* Rejected. A catch-all bin absorbs every awkward classification
  decision, grows without limit, and means nothing by the end. Forcing five named rows is a
  curation discipline, not a UI constraint — if a place fits nowhere, that is a signal about the
  place.
- *Both axes on one screen.* Rejected on the complexity budget already flagged in D-003: region %
  *and* stamps *and* highlighted roads is three scoring systems, and one must be the hero.

**Reasoning:** splitting the two jobs puts each where it works. The passport collects; the map
suggests. Neither is asked to do the other's work.

**Supporting evidence:** the reference app ships a settings section that lets the user switch off
whole boroughs so they stop counting toward progress — a manual fix for a denominator that is too
large and too demoralising. Its headline figure, photographed 2026-08-08, reads **`0.00%`** — a
progress number needing two decimal places to avoid displaying as zero. That is exactly the
failure D-002 predicted and D-024 avoids automatically.

**Consequences:**

- **Levadas are not points, and the levada row is different in kind.** Every other category means
  *"you arrived somewhere."* A levada stamp means *"you walked the whole thing"* — trailhead
  geofence plus exit geofence (D-009). It is the hardest row to earn and the most valuable, and
  should look different. Importantly it is still **geofence-driven**, so CONTEXT §2.1 holds: the
  reward does not depend on map matching.
- T-066 curation must assign exactly one of the five categories to every place.
- T-073 (region progress) survives but is consumed by the map screen, not the passport.
- The category set is content, not code — a second island ships new categories without touching
  `app/` (D-017).

---

## D-028 — Gate sampling on stationary-vs-moving. The pedometer classifies; it never gates.

**Status:** Provisional — chosen 2026-08-08. Revisit once T-020 field data exists.

**Decision:** Activity gating (T-034) is split into two separate problems, and only the first is
solved now.

1. **Stationary vs moving — implement now.** Derived from distance over time (starting point:
   moved less than ~100 m in ~10 minutes → stationary profile). No new sensor, no new dependency,
   no new permission, and **identical behaviour on both platforms.**
2. **Walking vs driving — deferred.** A single "moving" profile until Phase 0 data shows the
   distinction pays for itself.

Where speed is ambiguous, the **pedometer may be consulted as a classifier** on iOS, where it is
free. It must **never** be used to gate recording on or off.

**What prompted this:** the project lead correctly objected that speed alone is a poor signal *in
Madeira specifically* — steep gradients and single-lane roads compress driving speeds into
walking range, and Funchal traffic does the same. They asked whether the pedometer could resolve
it, noting the reference app does exactly that.

**It does — and its own settings screen says so.** Photographed 2026-08-08:

> *"Aggressive should catch all your walks. Uses about 20% of your battery per day. WalkNYC only
> records your location when the pedometer detects you're walking."*

Two things follow from that sentence, and they point in opposite directions from the obvious
conclusion:

- **Pedometer gating did not buy them a low battery number.** 20% per day at the setting that
  catches everything, against ~3% at the setting that does not. They could not resolve the
  trade-off and shipped it to the user as a three-way switch (Battery Saver / Default /
  Aggressive). We cannot do that — CONTEXT §3 forbids that kind of option, and an 80-year-old
  should not be adjudicating a battery/completeness trade.
- **They are a walking-only app.** Driving is irrelevant to them, so *"record only when walking"*
  costs them nothing. **Madeira tourism is rental-car dominated** (CONTEXT §5). Gating recording
  on steps would make us blind to the tunnel drives, the VR1 and the ER101 — precisely the roads
  the tunnel-inference design in ARCHITECTURE §8.1 exists to serve, and precisely the failure
  D-009 calls an uninstall.

**Alternatives considered:**

- *Speed alone.* The original proposal. Correctly rejected by the project lead for the reasons
  above.
- *Pedometer as the recording gate* (the reference app's approach). Rejected: loses all driving
  data, and is iOS-only for us anyway.
- *A dedicated activity-recognition dependency.* Rejected **for now**: it costs a new dependency
  against the zero-networked-dependency target (§6.4) and, on Android, an additional
  `ACTIVITY_RECOGNITION` runtime permission. Spending a permission prompt on an unmeasured guess
  is a bad trade when the app's hardest problem is already permissions (D-008). Reconsider if
  T-020 shows the walking/driving split is worth real battery.

**Reasoning:** nearly all of the available saving lives in stationary-vs-moving, not in
walking-vs-driving. A tourist sleeps eight hours and sits in restaurants, cafés and their
accommodation for several more — over half the day at near-zero cost, detectable with no new
sensor and no platform asymmetry. The walking/driving distinction is both harder to detect and
worth much less.

**The Android asymmetry this avoids.** `Pedometer.getStepCountAsync` is iOS-only, `expo-sensors`
has no historical step query on Android, and its live watcher does not deliver in the background.
A pedometer-led design would give iOS users good battery behaviour and Android users none —
exactly the outcome the sampling-bias warning in HANDOFF and T-021a exists to prevent.

**Consequences:**

- T-034 is reworded to stationary-vs-moving and is no longer blocked on an undecided trigger.
- The ~100 m / ~10 min threshold is a **guess**, like the 30-minute gap threshold in T-048. Both
  are tuned by T-038 against T-020 data.
- The pedometer's importance to **T-090 (levada sensor fallback)** is unchanged and unaffected.
  That remains iOS-only and remains documented as such.
- **Benchmark worth keeping:** a competing iOS app spends 20%/day to reliably catch walking in a
  dense city. Our ≤5% per 12-hour day (T-054) depends on batching, geofences and stationary
  gating together — not on activity detection alone. If T-054 fails, this is where to look first.

### Implemented 2026-08-10 (T-034) — three sub-choices this entry did not settle

Recorded here rather than as a new decision, because each is a refinement of this one and this
is where somebody would come looking. All three are reversible in one file
(`movementPolicy.ts`) and none has been tested on hardware.

1. **The rule is asymmetric.** One fix beyond 100 m flips to moving; going stationary needs a
   full ten minutes of evidence. Being slow to notice a stop costs a few minutes of unnecessary
   sampling. Being slow to notice a start costs the beginning of a walk, which is trace nothing
   can recover (CONTEXT §2.4). The costs are not symmetric, so the rule is not either.
2. **`walking` is the single "moving" profile**, not `driving`. This entry deferred
   walking-vs-driving but did not say which survives. `walking` is the cheaper of the two, and
   the argument for `driving`'s tighter sampling — catching a clean fix at each tunnel portal —
   left v1 with the rest of Phase 4 (D-032). `driving` stays in `samplingPolicy.ts` for manual
   use and for T-034a.
3. **Fixes less accurate than 100 m are ignored** when measuring displacement. A fix with a
   ±150 m accuracy radius cannot answer a 100 m question, and under Laurissilva canopy it will
   report jumps the user did not make. Flipping to the expensive profile on noise is a battery
   leak that would be almost impossible to find later. Fixes reporting *no* accuracy are
   trusted, because refusing them would mean ignoring every fix on a platform that omits the
   field.

**And one hazard this creates.** The stationary profile sets `pausesUpdatesAutomatically`, so
the gate can put the recorder to sleep and **cannot wake it**: if iOS stops delivering, no fix
arrives, so the gate never runs again. Recovery depends on region monitoring and
significant-location-change (T-047) and the day-1 health check (T-049), none of which has been
tested. This is the specific thing T-051 must watch.

---

## D-029 — OSM alone is sufficient for levadas. Select by name and relation, never by tag.

**Status:** Provisional — measured 2026-08-08 (T-028). **Resolves OD-7.** Provisional because
counts prove the data *exists*, not that it is *accurate*; confirm by comparing one known levada
against OSM in the field.

**Decision:** Build levada content on **OpenStreetMap alone**. No external or official dataset is
licensed, purchased or reconciled in.

Levada geometry is selected by **name (`Levada*`) plus hiking-relation membership**, *never* by a
single tag. For matching, use the `highway=*` ways — the user walks the path, not the channel.
Fall back to `waterway=*` geometry where a levada has a channel mapped but no path.

**What the survey found** (full writeup in `docs/osm-coverage.md`):

| Count | Feature |
|---:|---|
| 3,981 | ways named `Levada*` |
| 1,386 | …tagged `highway=*` — the walkable path (922 of them `highway=path`) |
| 2,552 | …tagged `waterway=*` — the channel (2,357 of them `waterway=drain`) |
| 108 | `highway=*` **and** `tunnel=*` — levada tunnels |
| 44 | `route=hiking` relations carrying an official `ref=PR*` |

**Alternatives considered:**

- *License official PR-route data from the regional authority and reconcile it with OSM.* This
  was the concern that kept OD-7 open and undecidable since planning. **Moot** — the official PR
  route structure is already in OSM as 44 ref-carrying relations. No negotiation, no second
  source, no reconciliation pipeline, no licence beyond ODbL which the project already accepts.
- *Select levadas by `highway=path`.* This is what CONTEXT §5 assumed. **Rejected because it is
  wrong** — it captures 922 of 3,981 named ways, 23%.
- *Select by `waterway=canal`*, the semantically correct tag for an irrigation channel.
  **Rejected — it captures 3%.** Madeira's levadas are overwhelmingly mapped `waterway=drain`,
  which is semantically odd but consistent, and consistency is what a selector needs.

**Reasoning:** OSM maps a levada as **two parallel ways sharing one name** — the channel and the
footpath beside it — with different tags on each. Any tag-based selector therefore gets a
fraction of the network, and *which* fraction depends on an arbitrary mapping convention we do
not control. The name is the stable join; the relations carry the official structure.

**Consequences:**

- **T-028 is done and OD-7 is closed.** Both had been blocking Phase 3 content and Phase 4
  matching.
- **T-068 (levada corridors) changes shape** — name-and-relation selection, with a documented
  fallback, rather than a tag filter.
- **T-069 (tunnel portals) must cover walkable tunnels**, not just road tunnels. 108 of the 604
  tunnel ways are levada tunnels, and those are precisely the zero-GPS case T-089 and T-090 exist
  for.
- **CONTEXT §5's claim about `highway=path` is corrected** in the same pass.
- **The risk moved.** It is no longer "is there enough data" but "**is the data accurate enough**"
  — corridor connectivity, portal-node precision, and whether the 44 PR relations are current.
  None of that is answerable from counts. It is answerable in an afternoon by someone living on
  the island (CONTEXT §5a), and that is the honest next step.
- Zero cost. Dependency spend remains **$0**.

---

## D-030 — Protomaps basemap schema, extracted from their hosted planet build.

**Status:** Provisional — decided 2026-08-08 after a second, deeper research pass requested by
the project lead. Provisional until the map has been *looked at* with terrain and a real style.

**Decision:** The tile pack uses the **Protomaps basemap schema**, obtained by `pmtiles extract`
against a **pinned, dated** Protomaps planet build (currently `20260803`). Pipeline in
`tiles/pipeline/build.sh`.

**Measured:** 12 MB for Madeira + Porto Santo, zoom 0–15, in **8.5 seconds**, with no local
toolchain.

**How this decision was reached, recorded because the process was the useful part:** the first
pass adopted planetiler's *default* profile (OpenMapTiles) without examining it. That was chosen
by what would run on the dev machine, which is the wrong basis for a load-bearing choice. The
project lead stopped it and asked for research twice. Both passes changed the answer. **The
lesson is worth more than the decision: a default is not a decision.**

**Alternatives considered:**

- *OpenMapTiles via planetiler* — what was built first, and it works: 8.9 MB, 3m37s. **Rejected
  on two grounds.** Its schema is **CC-BY**, requiring a visible "© OpenMapTiles" credit that
  would have to appear in the souvenir video (D-013) beside our own name. And it **strips names
  from the `transportation` layer** by design, so a levada path is indistinguishable from any
  footpath (T-026a). It is also incompatible with the styles D-026 already chose — an
  inconsistency introduced and then caught.
- *Shortbread* — lean, community schema, ODbL-only attribution. Rejected: it splits names into
  separate label layers, the same pattern that hurt us in OpenMapTiles, and no ready-made style
  ecosystem comparable to Protomaps'.
- *A custom planetiler YAML schema* — technically the strongest "own everything" answer, needs
  no Java, only ODbL attribution, and could make levadas a first-class layer. **Rejected for
  now** because no existing style targets a bespoke schema, so it would mean authoring
  cartography from a blank file — precisely the trap D-026 exists to avoid and precisely what
  stalled the design phase. Retained as fallback route 2 in `build.sh`.

**Reasoning:**

1. **Attribution.** CC0 schema. Only "© OpenStreetMap" remains, which is required under ODbL
   under *every* option including a fully custom build. The watermark problem disappears.
2. **Levadas stay identifiable.** `roads` carries `name` at z13+, verified by decoding a real
   tile — `Levada da Serra do Faial/Levada da Faja da Nogueira`, `kind=path`.
3. **Measurably better suited to Madeira.** 48 `cliff` features in one z13 tile, plus
   `bare_rock`, `scrub`, and peaks carrying `elevation`. For an island defined by relief this is
   material, and it was not predictable from documentation.
4. **`is_tunnel` is a first-class boolean**, useful to T-069/T-087.
5. **It is the schema D-026's chosen styles target natively.**

**The dependency risk, assessed rather than waved away:** Protomaps is essentially one maintainer
(@bdon), a single-member LLC with no outside investors, funded by GitHub Sponsors and an
NLnet/EU NGI grant. For most projects that is a real supplier risk. **Here it is nearly
irrelevant, and the reason is our own architecture** — it is a *build-time* dependency, never a
runtime one. We ship a file and the app makes no requests (D-001). If the hosted builds stop
tomorrow, the shipped pack keeps working, and `build.sh` documents three self-build fallbacks
using a toolchain already proven on this machine.

**Why this is safely reversible — and this matters more than the choice itself.** Trace what
depends on the tile schema: matching uses `road_graph` imported from OSM (T-082); visited-road
rendering uses `road_graph` (D-022); stamps, geofences and regions use the content pack, built
from OSM directly; the recorder does not touch tiles at all. **The tile pack is the background
only.** Changing schema later means rewriting one style file, not a rewrite. What *is* sticky is
shipping: once tiles are bundled (T-057) a change forces a re-download, and once a souvenir video
is published its attribution is public. So this needed to be right before **shipping**, not
before **building**.

**Consequences:**

- `tiles/pipeline/build.sh` is now an extract, not a build. The planetiler toolchain stays as a
  documented fallback and is no longer required for a normal build.
- `tiles/style/light.json` rewritten against Protomaps layer names.
- The planet build date is **pinned** in `build.sh`; an unpinned "latest" would make builds
  irreproducible. Bump deliberately and record it.
- **Terrain remains the real open question.** Neither schema carries elevation, so D-026's shaded
  relief is a separate pipeline regardless, and it is the single largest determinant of whether
  this map looks good. 12 MB is the floor, not the answer.

---

## D-031 — No backend. Re-examined against the competition, and reaffirmed.

**Status:** Accepted — D-001 reaffirmed 2026-08-08 after the project lead asked directly whether
we could have a backend, having noticed that every competitor does.

**The question:** the trail apps all run servers. Why not us?

**Decision:** unchanged — no backend, no account, no analytics (D-001). But the reasoning is
sharper now that the competition has been measured, so it is recorded rather than left implicit.

**What a backend would actually buy:** exactly one thing of substance — **server-side map
matching**, the Wandrer/CityStrides model. That is a real argument, because matching in
JavaScript on-device is the sharpest technical risk in the project (D-023). Everything else on
the list (sync, remote diagnostics, analytics) is convenience.

**What it would cost:**

- An ongoing hosting bill on a project with **no revenue** (D-014).
- A **GDPR controller relationship over location data** — the most sensitive category there is —
  where today we have essentially no obligations because nothing is transmitted.
- A breach surface, and accounts, which break the "80-year-old, no instructions" constraint.
- Network dependency in exactly the places Madeira has no coverage (CONTEXT §5).

**And critically, it would not help the map at all.** The whole archipelago is a 12 MB file
(D-030). There is nothing a tile server could give us that we do not already have offline.

**What the competition actually shows** (`docs/competitors.md`): the market leader for Madeira
levadas, WalkMe, declares collection of **location, contact info, user content, identifiers,
usage data and diagnostics**. AllTrails serves its maps from Mapbox, so every pan and zoom is a
billed request carrying a user's position. **They have backends because they are online products
with revenue** — social discovery, subscriptions, curation. Ours is a passive recorder that hands
over a souvenir.

**So the honest framing:** "nothing leaves your phone" is not purism, it is the one position the
incumbents structurally cannot copy without rebuilding. Giving it up to solve a matching
performance problem we have not yet measured would be trading the differentiator for a
convenience.

**Revisit only if** T-094/T-098 show on-device matching is genuinely infeasible — and even then,
the cheaper options in D-023 (chunking, or pushing the hot loop native) come first. Raw traces
are retained (D-010) precisely so matching can be improved later without re-collecting anything.

---

## D-032 — v1 ships without map matching. Draw the raw trace. Spend the effort on the UI.

**Status:** Accepted — decided by the project lead 2026-08-08. ⚠ **Matching is back in (D-093, 2026-09-27)**, at the project lead's request; the rest of this scope stands. **This is a scope decision and it
supersedes the sequencing, not the architecture.**

**Decision:** **Phase 4 (map matching) is deferred out of v1 entirely.** v1 draws the **raw GPS
trace** on the map instead of matching it to road segments. The saved effort goes into the
**interface and the map's appearance**, which is where this app can beat the incumbent.

**v1 is:** record location → award stamps by geofence → **draw the trace** → passport screen →
souvenir at trip end. That is the project lead's original one-sentence brief, and most of what
has accreted since is optional.

**What prompted this:** the project lead observed that the engineering ambition had grown far
beyond the original goal — *"an app which records which roads you've walked, and if you walked a
levada or been at a touristic place you earn a badge"* — and stated the priority plainly: **a
good interface matters more than GPS accuracy.** WalkMe is weaker on interface than on content,
and that is the opening.

**This is a return, not a pivot.** D-002 already says *stamps are the score; highlighted roads
are decoration.* CONTEXT §2.1 already says *the user's reward deliberately does not depend on
matching.* D-002's own rejected-alternatives list already names fog-of-war trace rendering as
"a possible v1 simplification." The architecture was designed so accuracy would not matter; the
plan then drifted into making it matter.

**Where the complexity actually was:**

| Subsystem | Cost | Needed for the original brief? |
|---|---|---|
| Ghost operation (passive background recording) | Large | No — it is what makes it *magical*, not what makes it *work* |
| **Street-level map matching (Phase 4)** | **Largest** | **No — the docs call it decoration** |
| **Geofence stamps** | **Small** | **Yes — and it is the entire reward** |

**Stamps need almost no accuracy.** A generous radius at a curated place plus a dwell-and-speed
gate (D-009) works with poor GPS, under canopy, on cheap Android hardware. It is the cheapest
subsystem in the project and it delivers the payoff. Matching is the most expensive and delivers
decoration.

**Alternatives considered:**

- *Build Phase 4 for v1 as planned.* Rejected: it is the single largest body of work in the
  project — road graph import, R-tree, snapping, hysteresis, tunnel inference, gap bridging,
  corridor crediting, sensor fallback, regression harness — in service of something already
  classified as decoration.
- *Ship matching but crude.* Rejected as the worst of both: still needs the graph, the index and
  the snapping, and a visibly wrong highlighted road is worse than an honest trace.
- *Also cut ghost operation and ship a manual start/stop like WalkMe.* **Not adopted, but not
  dead.** It would remove the Always permission, the Play background-location review (T-123) and
  the OEM battery war from the critical path. It is rejected for now because passive recording is
  the differentiator against WalkMe's manual button — but D-008 already requires While-Using to be
  fully functional, so **v1 can ship While-Using-first and add Always later** if the Play review
  drags. Keep that escape hatch visible.

**Why the raw trace is not a downgrade:** for a *souvenir*, the actual wandering path is more
personal and more truthful than a set of highlighted street segments. Fog of World has shipped
exactly this for a decade. It is also honest in a way matching is not — it shows where the phone
actually was, with no inference.

**Consequences:**

- **Phase 4 (T-082–T-098) moves to v2.** With it go the road graph, the R-tree, tunnel portal
  inference, gap bridging, levada corridor crediting and the sensor fallback.
- **T-059 changes meaning:** draw the recorded trace, not matched segments.
- **D-022's alignment risk disappears for v1.** There is no overlay of road geometry to align
  with the basemap, because we draw the trace instead. D-022 still governs v2.
- **T-028a's precision worry is largely moot for v1** — reinforced by the project lead's point
  that levadas do not require navigation-grade accuracy to walk (CONTEXT §5).
- **D-010 still holds and is now more important.** Raw traces are retained immutably, so matching
  can be added in v2 and **run retroactively over every trip already recorded**. Deferring costs
  nothing permanent. This is exactly the property D-010 was written to buy.
- Phase 0 Track A (T-017–T-021) drops off the v1 critical path — its output tunes matching
  thresholds. Still worth doing, no longer blocking.

**What must NOT be cut, because these are what actually drive uninstalls** — and none is about
accuracy:

1. **Battery.** The number one uninstall trigger for any tracking app. Nothing else matters if
   the phone dies at 16:00.
2. **Silent failure.** Recording dies on day 2, discovered on day 7. Keep the day-1 health check
   (D-011) — it is cheap and exists precisely for this.
3. **Missing something obvious.** They walked a famous levada and got nothing. Note this is a
   *geofence* problem, not a matching problem: generous radii at trailheads solve it.

Nobody uninstalls because a drawn line was twenty metres off.

**Where the perfectionism should go instead:** the map's appearance (D-026 — style and terrain)
and the interface (`docs/design-brief.md` — one screen, three controls, one number). Against a
fourteen-year incumbent with five tabs and dense chrome, **"does less, beautifully" is the one
position where being new is an advantage.**

---

## D-033 — The dynamic geofence window: nearest-by-edge-distance, plus an exit-only anchor.

**Status:** Provisional — implemented 2026-08-10 (T-039), agreed in principle by nobody yet.
The mechanism is sound on paper and unit-tested; **none of the three numbers in it has been
measured against a real device**, which is what T-076 is for.

**Context:** iOS monitors at most 20 regions at once, Android about 100, and the content pack
will hold 150–250 places (T-066). D-005 and ARCHITECTURE §6.1 already said the set must be
swapped dynamically — "roughly the nearest 18, plus one large 'you have left this area'
region." This decision records *how*, because two of the choices below are not the obvious
ones and would otherwise be quietly undone by a future contributor.

**Decision:**

1. **Rank by edge distance, not centre distance.** A place's own radius is subtracted before
   ranking, so a 500 m trailhead outranks a 100 m viewpoint that is nearer by centre. The
   question being answered is "which could the user enter first", not "which is nearest".
2. **Spend one region slot on an anchor** centred on the user, exit-only, registered under the
   reserved id `__anchor__`. Its exit is what rebuilds the window. It is never written to
   `geofence_event` — it is not a place.
3. **Size the anchor from a stated safety property**, not from a fixed radius:

   > While the user is inside the anchor, they cannot have reached any place we are not
   > monitoring.

   which holds when `anchorRadius ≤ (edge distance to the nearest unmonitored place) − margin`.
   When the whole catalogue fits inside the cap, there is no anchor at all.
4. **Back the anchor up with recorded fixes.** Location batches are arriving anyway; if one
   shows the user 75% of the way to the anchor's boundary, rebuild without waiting for the
   exit event.

**Alternatives considered:**

- *A fixed-radius anchor (say 5 km).* Rejected: it is either too small in the empty interior,
  where it fires constantly for nothing, or too large in Funchal, where places are dense and
  it would let the user walk past several unmonitored ones. Deriving the radius from the
  catalogue costs one line of arithmetic and is correct in both.
- *Periodically re-selecting on a timer.* Rejected outright — CONTEXT §6.3 forbids adding a
  periodic timer without a battery justification, and there is none here. The anchor is the
  event-driven form of the same thing, handled by the location coprocessor at no cost to us.
- *Ranking by centre distance.* Rejected: it systematically disadvantages exactly the places
  we deliberately give generous radii to, which are the trailheads, which are the ones whose
  omission D-032 names as an uninstall trigger.
- *Re-selecting only on the anchor exit, with no backstop.* Rejected: a single missed geofence
  event would freeze the monitored set for the rest of the trip, silently and invisibly. The
  backstop costs one distance calculation per batch of fixes we were already being handed.
- *Requesting a fresh GPS fix when rebuilding.* Rejected on battery grounds. The manager uses
  the OS's cached position, falls back to our own last recorded fix, and defers if it has
  neither.

**The three unmeasured numbers**, all in `geofenceSelection.ts` and all guesses:

| Constant | Value | What would set it properly |
|---|---|---|
| `ANCHOR_MARGIN_M` | 500 m | How late the OS actually delivers an exit event, at 80 km/h — T-076 |
| `MIN_ANCHOR_RADIUS_M` | 300 m | The radius below which regions become unreliable in practice |
| `REBUILD_AT_FRACTION_OF_RADIUS` | 0.75 | How often the backstop fires in normal use versus how much it repairs |

**Known limitation, recorded rather than hidden:** in a cluster denser than the region cap —
central Funchal, plausibly — the anchor is clamped to its minimum and the safety property no
longer holds. There is then an unmonitored place within 300 m. It is unreachable without
passing closer to something that *is* monitored, so the practical cost is believed small, but
the manager logs the condition to the recording diary rather than pretending otherwise
(ARCHITECTURE §10). If T-066 produces a cluster like this, the fix is a larger region cap on
Android and accepting it on iOS, not a cleverer selection rule.

**Consequences:**

- **Content-pack ids must never begin with `__`** — that prefix is reserved for regions that
  are mechanism rather than content. T-040 should validate it.
- `recording_event` gains a `geofence` kind, so a reshuffle can be told apart from a batch of
  fixes when reading the diary in the field.
- The manager is content-agnostic and driven through a `PoiCatalogueSource` seam. T-040 is
  now a one-line change in `index.ts` plus the pack itself.

---

## D-034 — The content pack: one JSON file, compiled in, validated twice.

**Status:** Provisional — implemented 2026-08-10 (T-040). The format is settled enough to
curate against; it has never been exercised by a real list, and T-066 is what will find its
gaps.

**Context:** D-017 says all Madeira content is data, not code, and CONTEXT §6.1 calls that rule
absolute. T-039 left a `PoiCatalogueSource` seam and nothing to plug into it. T-066 — 150–250
hand-verified places — is on the critical path, can only be done by the project lead, and
cannot start until the file it produces has a defined shape.

**Decision:**

1. **`content/pois.json`, a single file at the repository root**, outside `app/`. Reached by
   `app/metro.config.js` adding `content/` to Metro's `watchFolders`, and imported by exactly
   one module, `app/src/content/poiCatalogue.ts`.
2. **A place owns one or more geofences.** Almost every place has one. A levada has two, roles
   `start` and `end`, because a levada stamp means "you walked the whole thing" and needs both
   crossings (D-009). Geofence ids are globally unique and are what land in
   `geofence_event.poi_id`.
3. **Validated twice, with one set of rules.** `contentPack.ts` validates at runtime;
   `tools/validate-content.mjs` imports that same parser and adds the checks only a curator can
   act on — island bounds, levadas missing an end, places suspiciously close together, progress
   against the 150–250 target. Node strips the types, so the tool needs no build step and the
   two can never drift apart.
4. **A broken file throws; a broken row does not.** Structural failure stops the app, because
   the caller must not mistake "the file is wrong" for "there are no places". An individual bad
   row is dropped, counted, and written to the recording diary. A curation mistake costs one
   stamp, never a recorder that will not start (D-010).
5. **Radius bounds 40–2000 m.** Below the floor, both platforms treat regions as approximate
   and the stamp never fires. Above the ceiling, a stamp fires on somebody driving past, and a
   collection where that happens is worthless (CONTEXT §4.4).

**Alternatives considered:**

- *Put `pois.json` inside `app/`.* Rejected: it is the exact thing D-017 forbids, and the
  bundler configuration needed to avoid it is twelve lines.
- *Ship the pack as a runtime asset read from the filesystem.* Rejected for v1 — it buys the
  ability to update content without an app update, which is worth nothing to an app with no
  backend and no network (D-001). The seam is async anyway, so this stays available later.
- *One geofence per place, with levadas as two separate places.* Rejected: the passport would
  show "Levada do X (start)" and "Levada do X (end)" as two stamps, and the "you walked the
  whole thing" rule would have to be reconstructed from a naming convention.
- *A schema validator dependency (zod, ajv).* Rejected: a hand-written parser is ~200 lines,
  adds nothing to the bundle, and every new dependency needs a network-behaviour audit
  (CONTEXT §6.4) for a problem this small.
- *Validate only in the tool, and trust the file at runtime.* Rejected: the tool is a thing a
  human remembers to run. The runtime check is the one that is always there, and it is what
  makes a mistake cost one stamp instead of an app that will not launch.

**Consequences:**

- **Place ids are permanent once released.** They are the key stamps are awarded against.
- **Content changes require an app update.** Accepted for v1; see the rejected alternative.
- A development-only fallback (`withDevFixtureFallback`) substitutes synthetic places while the
  pack is empty, guarded on `__DEV__`, so the geofence backbone stays field-testable during the
  weeks T-066 takes. **T-117 must confirm it is inert in the release build.**
- `app/src/content/` is a new directory, not in README's original layout. It holds the reader,
  never the content.

---

## D-035 — Terrain ships as raw elevation, shaded at render time. AWS Terrain Tiles, z12 ceiling.

*Source and ceiling amended by D-118 (15 Dec 2026): the regional 5 m model at zoom 12; the shipped SRTM pack had been cut to zoom 11 by T-329.*

**Status:** Provisional — implemented 2026-08-10 (T-058a). Confirmed or killed by two events:
hillshade rendering correctly in `maplibre-react-native` on a real device (T-056), and the
outdoor look test (T-065).

**Decision:** the terrain D-026 asks for is shipped as a **second PMTiles pack of raw
elevation** (`madeira-terrain.pmtiles`, terrarium-encoded PNGs, z0–12, 6.5 MB), built by
`tiles/pipeline/build-terrain.py` from the AWS Open Data *Terrain Tiles* set (underlying DEM
for Madeira: NASA SRTM, public domain). Shading is computed **at render time** by MapLibre's
`hillshade` layer, styled per-style in `tiles/style/generate.mjs`.

**Why render-time shading rather than a baked hillshade image:**

- **One pack serves both styles.** D-026 requires a light and a dark map from one tile pack.
  Baked shading is one style's shadows frozen into pixels; raw elevation lets the light style
  shade warm-on-paper and the dark style shade moonlit, from the same 6.5 MB.
- **Restyling stays a style-file edit.** Exaggeration, light direction and shadow colour are
  paint properties, tunable in the viewer in seconds. A baked raster puts every such change
  through a rebuild.
- **It keeps a door open** — the same raster-dem source can drive 3D terrain or slope shading
  in the souvenir renderer later without new data.

**Why z12 and not deeper:** the DEM under it is ~30 m/pixel, which z12 already slightly
outresolves. z13 would quadruple the tile count to interpolate the same information. MapLibre
overzooms the DEM past z12, so shading never disappears — ridges just stop gaining detail.
Measured cost of going deeper anyway: z13 ≈ +4× tiles for no new information.

**Alternatives rejected:**

- *Prebaked hillshade raster tiles.* Rejected for the reasons above; also slightly larger at
  comparable quality, because shading compresses worse than smooth elevation gradients.
- *Vector contour lines.* A different aesthetic (topo map), higher visual noise — competes
  with the trace, which is the one thing D-032 says the map must not do.
- *EU-DEM / Copernicus as the source.* Comparable data for Madeira but carries an attribution
  obligation; SRTM is public domain and the AWS tile set asks only a courtesy credit, which
  ships in the style's source attribution.
- *No terrain.* Was the status quo, and the viewer made the case against it plainly: Rabaçal —
  400 m ravines — rendered as flat pale green. D-026 called terrain the figure-ground element;
  the flat map confirmed it.

**Costs, recorded against T-026:** basemap 12.6 MB + terrain 6.5 MB = **19.1 MB total pack**.
Still comfortably a hotel-WiFi download; T-057's bundle-vs-download question stays open with
this number.

**One platform lesson, written down because it cost twenty minutes:** a `raster-dem` source
covering a partial-world archive **must declare `bounds`**. Without it the renderer requests
DEM tiles beyond the archive edge, receives empty responses, and fails neighbour
reconciliation with a `dem dimension mismatch` error. With bounds declared the requests are
never made. The vector source gets bounds too — there it is merely efficiency.

---

## D-036 — The map ships inside the app binary, not as a first-run download.

**Status:** Provisional — implemented 2026-08-10 with T-056. Revisit only if the shipped pack
grows past ~40 MB or store policies push back on binary size.

**Decision:** the tile packs, glyphs and style templates are bundled as app assets and copied
to device storage on first launch (`app/src/map/mapAssets.ts`, version-keyed so app updates
can replace them). T-057's alternative — a WiFi-gated first-run download — is not built.

**Reasoning:** the download path only earns its complexity when the payload is too big to
ship. At 19.1 MB (D-030 + D-035) it is not: the marginal install size is modest against the
app itself, and bundling deletes an entire failure class — first-run on hotel WiFi that
drops, a user opening the app for the first time already up a levada with no signal, a
half-downloaded pack. The app works completely from the moment it is installed, which is what
"install it when you land and forget it" requires. D-030 anticipated exactly this when the
pack came in small.

**Rejected:** *WiFi-gated first-run download* — the one permitted network call (D-001) stays
permitted but unused; keeping the door open costs nothing. *Play Asset Delivery / iOS ODR* —
store-specific machinery solving a size problem we do not have.

**Consequences:** app updates are the only content-update channel (already true of the POI
pack, D-034).

**Amended the same day — the copies live in the CACHE directory.** The first implementation put
them in the document directory, which would have required two platform-specific backup
exclusions (an iCloud attribute on iOS, an XML rule on Android) kept in step with the code
forever. Both platforms exclude the cache directory from backup by construction, so the 19 MB
cannot compete with the user's trip history for backup space (ARCHITECTURE §4a) without anyone
having to remember a rule.

The trade — either OS may purge the files, and a user may clear them from settings — costs
nothing here and is self-healing: the source is the app binary, so the next launch copies them
again, with no network, in airplane mode, up a levada. Regenerable data in the regenerable
place. This closes what was briefly flagged as the open iOS half of T-032; the SQLite database
stays in the document directory, where it is correctly backed up.

---

## D-037 — Stamp awards: two gates, and levadas verify their endpoints.

**Status:** Provisional — implemented 2026-08-10 (T-071). Every threshold is a reasoned guess;
T-131 retunes them against real holidays, which costs nothing because each award stores what it
was judged on.

**Decision:** a place becomes a stamp when a recorded visit clears **both** gates —

1. **dwell** ≥ 3 minutes inside the geofence (1 minute at a levada endpoint), and
2. **mean speed** while inside ≤ 2.0 m/s, *when speed is known*.

**Levadas are judged differently**, because the stamp means "you walked the whole thing" and
not "you arrived" (D-009, design brief §4). Both the `start` and `end` geofences must
independently clear the gates above, and the elapsed time between them must be 20 minutes to
14 hours.

**The non-obvious part, and the reason this needed a decision.** The naive levada rule — "was
inside both endpoint geofences" — hands the stamp to somebody who **drives** between two
trailheads, which on this island is often quicker than walking between them. Requiring each
endpoint to pass its own dwell-and-speed gate is D-009's own sentence applied literally:
*credit the connection, verify the endpoints*. A drive-by fails at the trailhead, before the
connection is ever considered. The 20-minute floor is a second, cheaper guard on the same case.

**Missing speed does not veto an award.** It lowers confidence instead (capped at 0.6 against
1.0 for a clean two-gate pass). Refusing would deny stamps precisely where GPS is worst — under
Laurissilva canopy, at the levada trailheads that matter most — which is the uninstall trigger
D-032 names. Fixes reporting *no* speed are excluded from the mean rather than averaged as
zero: "unknown" must never read as "stationary".

**Alternatives considered:**

- *Award on the geofence enter event, immediately.* Rejected: a visit is not judgeable until it
  has lasted, and the enter event arrives in a headless process whose only job should be
  writing it down (D-010). Hence a re-runnable pass rather than a listener.
- *Dwell only.* Rejected: it cannot tell a genuine visit from a traffic jam inside a generous
  trailhead radius, and D-032 wants those radii generous.
- *Speed only.* Rejected for the reason D-028 already established — on Madeira's gradients and
  in Funchal traffic, speed alone cannot separate walking from driving. Averaged over several
  minutes in one small circle it answers a much easier question: did they stop?
- *Require a levada's endpoints in walking order.* Rejected: levadas are walked in both
  directions, and the direction carries no information about whether the walk happened.
- *Overwrite an existing award when re-running the pass.* Rejected: the first award keeps its
  timestamp. When a stamp was earned belongs to the user; a threshold change months later must
  not rewrite their holiday.

**Consequences:** `stamp_award` (migration 2) stores dwell, mean speed, confidence and a
human-readable reason next to each verdict, so a surprising stamp is explicable and the
thresholds are retunable without re-collecting anything. The pass runs when the app opens and
will run again at trip end (T-101). `recording_event` gains a `stamp` kind.

---

## D-038 — A web design workbench, for looking at screens. Web is not a target.

**Status:** Provisional — added 2026-08-10. Revisit if it ever starts costing more than it
returns, or if anyone mistakes it for a product surface.

**Decision:** the app gains a **web build used only as a design workbench** —
`App.web.tsx`, mounting the presentational screens against fixture data in a browser. Metro's
platform-extension resolution (`.web.tsx`) means the shipping app is untouched: no
`Platform.OS` conditional enters the recorder, and `backgroundTasks.web.ts` is a no-op file
rather than a branch.

**Why:** D-032 moved the remaining effort to the interface, and there is **no device on this
project** — no Android phone, no Mac, and the emulator is blocked behind a BIOS setting the
project lead has declined to change. An interface nobody can look at cannot be judged, and
building screens blind and declaring them done is the failure mode this decision exists to
avoid.

**It paid for itself immediately.** Two things were measured rather than guessed, and neither
was visible by reading the code:

- The passport at three stamps scrolled to **1.1 screens** — a first-morning scroll that
  reveals nothing — caused by five near-identical "No X yet" lines. Replaced by one invitation
  under the hero; day one and three stamps now fit **exactly one screen**, and 180 stamps
  browse in 2.66.
- The primary screen's two bottom controls **overlapped by 38 px** on a 320 dp phone showing
  `180 / 180` with the While-Using recording control visible. A real combination, and the worst
  case for width. They now stack, which cannot collide at any width (verified at 320/360/390/430).

**Alternatives considered:**

- *Build the screens blind and check them later on a device.* Rejected: "later" has no date,
  and both defects above would have shipped into a build somebody was relying on to evaluate
  the design.
- *Static HTML mockups.* Rejected: a second implementation that drifts from the real
  components, and it would not have caught either defect, because both came from the actual
  layout engine.
- *A cloud device farm.* Still the right answer for the *map* and for anything native, and it
  remains recommended in `docs/dev-build.md`. It is minutes-per-iteration rather than seconds,
  which is the wrong loop for pushing pixels around.
- *Ship a web version.* Rejected outright, and this is the risk the decision has to guard.
  The app needs background location, OS geofences and an offline native renderer; a browser
  has none of them. `backgroundTasks.web.ts` says so in the file itself.

**Consequences:** three dev dependencies (`react-native-web`, `react-dom`,
`@expo/metro-runtime`) that no shipped binary includes. Screens must be written
**presentational** — props in, pixels out — with the database work in a container. That is a
better shape anyway, and it is what made T-081 answerable at all.

**What it still cannot tell anyone:** real text scaling, real touch behaviour, the map (no web
build for the native renderer), and sunlight legibility. T-065 and real hardware are unmoved by
any of this.

---

## D-039 — Trip end: the arrival crossing must not end the trip, and silence takes three days.

**Status:** Provisional — implemented 2026-08-10 (T-099, T-100). Refines D-012 rather than
replacing it; D-012's choice of signals stands unchanged.

**Context:** D-012 chose the airport geofence as the trip-end trigger and named two fallbacks.
Implementing it surfaced one trap it does not mention and one threshold worth arguing with.

**Decision:**

1. **An airport crossing only ends a trip if the user has been somewhere else first**, and the
   trip is at least 20 hours old. **This is the trap.** Every user walks through the airport on
   the way *in* — they land, collect a bag, pick up a rental car and drive off, straight through
   the geofence that is supposed to mean "going home". Naively implemented, every holiday ends
   about forty minutes after it begins, and the reveal — one of exactly two notifications
   (D-011) — is spent on an empty trip on the way out of arrivals.

   Of the two guards, *"has been somewhere else"* is the one that carries the rule; trip age
   alone would still fire on a slow first day.

2. **A departure needs a 45-minute dwell**, which separates flying out from dropping somebody
   off or passing on the coast road.

3. **Silence ends a trip after three days, not D-012's 24 hours.** Silence is ambiguous in a
   way the other two signals are not: it means *"the user left"* or *"an OEM killed the
   recorder"* (ARCHITECTURE §6.2), and those want opposite responses. Ending a live holiday
   because the recorder died would fire the reveal over a half-recorded trip and burn the
   notification budget on it. Three days makes that mistake much rarer and costs only a late
   reveal when wrong — the cheaper error. D-012 said "24h+", so this is within its latitude.

4. **The trip is dated to when it actually ended**, not when the app noticed: the moment they
   reached the airport, or the last fix before the silence. Claiming otherwise would put empty
   days on the souvenir, which ARCHITECTURE §10 forbids.

**Alternatives considered:**

- *Distinguish arrival from departure by dwell alone.* Rejected: arrivals can be slow (baggage,
  car hire queues) and departures can be quick. Dwell separates flying from errands, not
  arriving from leaving.
- *Use the flight direction implied by the first fix after the airport.* Rejected: there is no
  fix after a departure — the phone goes into airplane mode.
- *Keep D-012's 24 hours for silence.* Rejected above.
- *End the trip on the airport crossing regardless, and let the user reopen it.* Rejected: the
  reveal cannot be un-sent, and D-011 allows exactly two notifications.

**Consequences:** the content pack gains `departurePoints` (D-034 amended) — monitored like any
other geofence so the trip can end, and deliberately excluded from the stamp rules so nobody
collects an airport. `recording_event` gains a `trip_end` kind. Detection runs on every
geofence crossing, which is what puts the reveal in the departure lounge rather than at the
next app launch, and again on launch so a trip that ended unobserved is still finalised.

---

## D-040 — Masking is enforced by a single export door, and an unverifiable trace is withheld.

**Status:** Provisional — implemented 2026-08-10 (T-103, T-104). Confirmed by T-110, which
must inspect a real default export and fail to find the accommodation.

**Context:** D-016 requires the user's accommodation masked in exports, on by default, because
the souvenir is an export of location history and a trace that returns to one building every
night publishes where somebody is staying — and when it is empty — to a public feed. It is the
one genuine privacy hole in the design, and it sits inside the most-promoted feature (D-013).

**Decision:**

1. **One door.** `souvenir/exportTrace.ts` is the only function that yields a shareable trace.
   The renderer (T-105), the still, and anything later read from it and never from `rawFixDao`.
   Masking is therefore not a step somebody remembers — it is the only way out.
2. **No opt-out parameter.** There is deliberately no `mask: false` argument. If a "show my
   real trace" setting is ever added it belongs at the call site with its own confirmation,
   not as a flag threaded through a function where it could default wrong.
3. **An unverifiable trace is withheld, not exported.** If overnight fixes exist but no
   accommodation could be identified, the export returns *nothing* and says why. **A null
   accommodation must never be read as "nothing to hide."** That inversion is the single most
   likely way this feature fails silently, and it would fail in the direction that publishes an
   address.
4. **The mask radius (300 m) is much larger than the cluster radius (150 m).** The goal is not
   hiding the building but making it unidentifiable — 300 m in Funchal covers hundreds of
   dwellings. A radius that merely covered GPS error would still point at one front door.
5. **Overnight is 01:00–05:00 local.** It excludes late dinners and early starts, both of which
   happen away from the accommodation, and needs no map, address lookup or network to evaluate.

**The asymmetry that sets every threshold here** is the opposite of D-009's. For stamps, err
generous — a missed levada is an uninstall. For masking, err toward hiding: masking too much
costs a little trace near the hotel that nobody notices, masking too little publishes an
address. When in doubt, mask.

**Alternatives considered:**

- *Trim the first and last stretch of each day*, which D-016 offers as an alternative. Rejected
  as the primary mechanism: it removes real trip content on days that start and end away from
  the hotel, and it fails entirely for somebody who returns mid-afternoon. Still available as a
  supplement if T-110 finds the radius insufficient.
- *Ask the user to confirm their accommodation.* Rejected: it is a prompt about a privacy risk
  most users have not thought about, at onboarding, in an app whose promise is that it needs no
  attention (CONTEXT §3). Detecting it is cheap and silent.
- *Reverse-geocode to snap to a building and hide that.* Rejected: needs network and an address
  database, both forbidden (D-001), and hiding exactly one building is weaker than hiding a
  neighbourhood anyway.
- *Export unmasked when detection fails, and warn.* Rejected — see point 3. A warning at the
  moment of sharing is read by nobody.

**Consequences:** `recording_event` gains an `export` kind, so the one privacy-relevant action
the app takes leaves a trace of its own. `tripDao.getMostRecentTrip` exists because export
happens *after* trip end, when there is no active trip by definition.

---

## D-041 — Onboarding: three screens, no gate, and no battery figure until one is measured.

**Status:** Provisional — implemented 2026-08-10 (T-042, T-043, T-044, T-114, T-121). The copy
has never been read by anybody outside this project; that is what T-112's reduction pass and a
real beta (T-129) are for.

**Context:** CONTEXT §4.3 says the location permission alone could sink the app, and D-008
answers it: fully functional on While-Using, Always is an upgrade and never a gate. Nothing
specified what the user actually sees.

**Decision:**

1. **Three screens, then the map.** Welcome (what this does), Location (why, then the system
   dialog), Notifications (how few there will be, then the dialog). Every decline is a **real
   button the same size as the accept** — not grey text in a corner. Refusing is a supported
   way to use this app, and styling it as a lesser choice would make D-008 a lie.
2. **Nothing gates.** There is no step that requires a grant to move past. A user who denies
   everything reaches a working app with a start/stop button.
3. **Notifications are asked separately, with a screen in front.** Two system dialogs back to
   back get both refused — the second is dismissed on reflex before it is read. The screen
   between them is also the honest place to promise "two messages, ever", which is the actual
   objection.
4. **The Always upgrade is offered once, on day 2, and never again.** A second ask is pressure,
   and pressure is what gets permissions revoked. Settings keeps a way to enable it later
   (T-141). It waits for something to have been recorded, because the pitch is made in terms
   of the map they already have.
5. **No battery figure is stated until one is measured.** T-042 requires the measured number
   from T-054 and forbids an invented one, so `MEASURED_BATTERY_PERCENT_PER_DAY` is `null` and
   the sentence is **omitted entirely** rather than estimated. A guessed percentage is worse
   than none: it is a promise the app has not earned, made to somebody deciding whether to
   trust it with a week of their location, and it would be found wrong on their holiday. A
   test asserts the constant is still null.
6. **No jargon.** "Permission", "background", "geofence", "GPS" and "enable" do not appear in
   any user-facing string. Verified by a check over the rendered DOM, not by eye.

**Alternatives considered:**

- *Ask for Always during onboarding.* Rejected — this is the single thing CONTEXT §4.3 warns
  hardest against, and on Android 11+ it is not even possible inline.
- *Ask for notifications alongside location.* Rejected; see point 3.
- *Estimate the battery cost as "about 5%".* Rejected; see point 5. It is the plausible number
  that would have shipped if nobody wrote the constraint into the code.
- *A skippable single-screen onboarding.* Rejected: the location ask needs its own reason
  stated immediately before the dialog, or the dialog is the first explanation the user gets.

**Consequences:** the action buttons sit **outside** the ScrollView, which is load-bearing —
measured at 2× text scaling, the Play disclosure copy overflows and scrolls while both buttons
stay reachable; inside, they would be pushed off screen for exactly the users who need large
text most (D-015). The Android prominent-disclosure screen (T-121) uses Play's required
phrasing and is shown before the Always request on Android only.

---

## D-042 — The souvenir is planned as a storyboard, paced by movement, and never partial.

**Status:** Provisional — implemented 2026-08-11 (T-105a). **Nothing in it has been watched.**
Every duration below is a reasoned guess by somebody who has not seen the film, and the first
person who does will have better numbers. The arithmetic is unit-tested (23 tests); the
aesthetics are not tested at all, because they cannot be.

**Context:** D-013 makes the 9:16 video the entire distribution strategy, which makes T-105 the
largest remaining piece of v1 — and the half that encodes frames cannot be verified without a
device this project does not have. The same problem was already solved twice here
(`stampRules`/`stampAwards`, `geofenceSelection`/`geofenceManager`), so it is solved the same
way a third time.

**Decision:**

1. **The film is planned before it is rendered.** `souvenir/composition.ts` turns a trip into a
   **storyboard**: absolute millisecond times from the start of the video, a camera path, the
   strokes to draw, and the moment each stamp lands. It is pure — no clock, no randomness, no
   database — so it is testable on Node today, and so the same trip always composes to the same
   film. A renderer consuming it needs no judgement of its own. T-105b is the encoder.

2. **Time is spent on movement, not on hours.** The draw-on advances one *recorded fix* at a
   time, not one minute at a time. Elapsed-time pacing would spend a third of the video sitting
   outside a restaurant, because the recorder samples a stationary phone rarely but for a long
   while (D-028). This has a free second consequence: the pen-lift across a blackout consumes
   exactly one step, so **a recording gap is a visible beat in the film** rather than a line
   drawn across a road nobody proved was taken (ARCHITECTURE §10).

3. **No stamp is ever dropped.** Stamps are the reward (D-002). Funchal will hand somebody six
   inside an hour, so cue spacing shrinks and the draw lengthens to accommodate them; if they
   still will not fit, they spread evenly across the scene. Compressed is acceptable; missing
   is not. A stamp is cued at the fix that was current when it was earned, so the badge lands
   as the line reaches the place.

4. **An unsafe trace produces no film at all.** The input type demands the `safeToShare` flag
   from `getExportableTrace` (D-040) rather than a bare fix list, and the composition returns a
   refusal with a reason instead of scenes. `Composition` is a discriminated union, so a caller
   *cannot* reach the scenes of a film that declined to exist. This is the same stance as
   D-040: withhold rather than ship something unverified.

5. **Bounded length, three scenes.** Establish (1.2 s), draw (6–14 s, bought by distance
   travelled), finale (3 s) — so between roughly 10 and 18 seconds whatever the trip was. An
   afternoon must still be a film and a fortnight must still be watchable in a feed.

6. **It names no place and no island.** Every string comes from the content pack via the
   caller (D-017). If the video should open on a title card reading a destination name, that
   name becomes a field in `content/pois.json`, not a literal in `app/`. That is why there is
   no title card today.

**Alternatives considered:**

- *Render directly from the trip, with the timing decided inside the encoder.* Rejected: it is
  the whole of T-105 blocked behind hardware, and none of the interesting judgement would be
  testable. The split is what lets the biggest remaining piece of v1 move at all.
- *Pace the draw-on by elapsed time.* Rejected; see point 2. It is the obvious implementation
  and it produces a film that is mostly a stationary dot.
- *Cap the number of stamps shown, or show the "best" ones.* Rejected: there is no defensible
  ranking of a person's own holiday, and the collection is the reward. Compress instead.
- *Draw one continuous line across recording gaps.* Rejected — ARCHITECTURE §10 forbids
  fabricated continuity, and the souvenir is the worst place to start inventing it because it
  is the artefact that gets published.
- *Show a partial film when masking could not be verified.* Rejected; see point 4.
- *Fix the video at a single duration.* Rejected: a one-day trip and a two-week road trip
  produce very different amounts of line, and a fixed length either rushes one or pads the
  other.

**Consequences:** `map/traceGeoJson.ts` grew a `splitIntoSegments` export and `buildTrace` is
now built on it, so the map screen and the souvenir decide where a line breaks with **one**
function. Two callers deciding that independently would be two chances to bridge a blackout.

**What confirms or kills this:** T-105b, and somebody watching the result. Specifically at
risk: `MIN_CUE_GAP_MS` (350 ms) is a legibility figure and legibility is measured by watching;
`CAMERA_WINDOW_FRACTION` decides whether the pan reads as deliberate or as drift; and the whole
duration budget is guesswork until a real trip has been composed and watched to the end.

---

## D-043 — Firebase Cloud Messaging ships in the Android build, and stays.

**Status:** Provisional — decided while auditing dependencies 2026-08-11 (T-117). The
behavioural half is unverified: **T-117b must confirm it with a packet capture on a device.**

**Context:** the dependency audit (`docs/dependency-audit.md`) found that `expo-notifications`
declares `com.google.firebase:firebase-messaging` on Android and registers a
`com.google.firebase.MESSAGING_EVENT` service. Both land in the APK. On an app whose entire
position is "no data leaves the device" (D-001), a Google push SDK in the binary is not a
detail — CONTEXT §4.8 says this is precisely how "no data leaves the device" quietly becomes
false without anyone deciding it should.

**Decision:** keep `expo-notifications`, and **write the situation down rather than discover it
during the Play review.**

1. **The app uses local scheduled notifications only** — two per trip, ever (D-011). No push
   token is requested anywhere in `app/src`; the audit verified this against the source.
2. **No Firebase configuration ships.** There is no `google-services.json` and no
   `android.googleServicesFile` in `app.json`, so the google-services Gradle plugin never runs
   and no sender configuration is compiled in. Without a default `FirebaseApp` there is nothing
   for FCM to register against.
3. **That argument is static and is not enough.** T-117b watches the network on a real device,
   during the T-051 soak, where it costs nothing extra.
4. **The privacy policy (T-124), the Data Safety form (T-122) and the nutrition label (T-120)
   are written knowing this**, not around it.

**Alternatives considered:**

- *Drop notifications entirely and remove the dependency.* Rejected, and it was the tempting
  option. CONTEXT §4.5 is explicit: the enemy of a ghost app is the OS, not the user. A
  recorder that dies on day 2 and is discovered on day 7 is **worse than never having installed
  the app**, and the day-1 health check (T-049) is the only thing standing between the user and
  that outcome. Removing an SDK that does nothing, at the cost of the mechanism that catches
  silent failure, trades a real protection for an appearance.
- *Replace `expo-notifications` with a local-only notification library.* Not rejected on
  merit — **left open**. It would remove the finding outright. It is not done now because it is
  a dependency swap on a working, permission-tested flow (T-042/T-114) with no device to
  re-verify it on, which is the wrong order. Revisit if the Play review (T-123) makes an issue
  of Firebase, or when a device exists.
- *Say nothing and hope it does not come up.* Rejected. It is one grep away, on a claim that
  invites grepping.

**Consequences:** `docs/dependency-audit.md` exists and is the artefact to hand a reviewer.
T-117b is added, and is a Phase 1 device task rather than a compliance one, because the cheapest
moment to run it is while the 72-hour soak is already running.

---

## D-044 — The privacy policy is shown offline in the app, and the web copy is generated from it.

**Status:** Provisional — written 2026-08-11 (T-124). **Not lawyer-reviewed**, and it must be
before either store submission.

**Context:** both stores require a privacy-policy URL in the listing before they will accept a
background-location app (T-123). The app itself needs one too, and the settings row for it has
existed and done nothing since T-141.

**Decision:**

1. **The policy is a screen in the app, not a link to a browser.** Two reasons, and the first
   is the stronger: this app makes **no network requests at all** (D-001), so a linked policy
   would become the only thing in the product that does. The second is the reader — a tourist
   wondering what the app is doing with their location is frequently a tourist with no signal,
   and that is exactly the moment the document has to be available.
2. **The text lives in `app/src/legal/privacyPolicy.ts` and `docs/privacy-policy.md` is
   generated from it** by `tools/generate-privacy-policy.mjs`. Two hand-maintained copies of a
   legal document is a promise to let them drift, and a policy that says one thing in the app
   and another on the web is worse than either. Same rule as the map styles: never edit the
   generated file.
3. **It states the two exceptions to "nothing leaves your phone", because both are true.**
   (a) The trip is in the phone's own encrypted backup — ARCHITECTURE §4a puts it there
   deliberately, as the answer to "my phone died on day 5". (b) Sharing the souvenir publishes
   where the user went, with their accommodation removed first and no way to switch that off
   (D-040). A policy written from the marketing line rather than from the code omits both, and
   the gap between "very nearly true" and "true" is where a policy earns its keep.
4. **`CONTACT_EMAIL` is null and the contact section is omitted entirely** rather than shipped
   with a placeholder address — the same stance D-041 takes on the unmeasured battery figure,
   and a test enforces it. It is **not** defaulted to the project lead's personal address:
   publishing somebody's email in a store listing is their decision. **This blocks T-123.**
5. **Libraries are not enumerated.** D-043's Firebase finding is not mentioned, because FCM is
   never given anything to send and there is no server to send it to — there is no data
   practice to disclose, and asking a lay reader to reason about a push library they were never
   subject to makes the document less trusted, not more. The technical account is
   `docs/dependency-audit.md`, which is what a reviewer gets. **If that stops being true, this
   reverses.**
6. **The vocabulary is tested, not eyeballed** — the T-114 technique. "Geofence", "SDK", "API",
   "analytics", "third-party", "GPS", "anonymised" and eleven others appear nowhere, and no
   sentence runs past 45 words. D-015's reader is 80 years old and a policy they will not read
   is decoration.

**Alternatives considered:**

- *Link out to a hosted page.* Rejected; see point 1. It is what almost every app does and it
  is wrong for this one specifically.
- *Keep the markdown canonical and have the app import it.* Rejected: React Native cannot
  import markdown without a transformer, and adding a bundler plugin to ship a legal document
  is a poor trade.
- *Use the project lead's personal email as the contact.* Rejected; see point 4.
- *Mention Firebase in the policy for maximum candour.* Rejected; see point 5. Recorded because
  it is a genuine judgement call and the opposite choice is defensible.

**Consequences:** T-118, T-120 and T-122 can now be filled in from a document that says what
is true. **T-123 stays blocked on `CONTACT_EMAIL` and on a hosting URL**, which needs the
domain question settled — the same open item as the bundle identifier.

---

## D-045 — The battery exemption opens a settings screen; it does not ask for the restricted permission.

**Status:** Provisional — implemented 2026-08-11 (T-046). **Deliberately reversible**, and
T-053 is what decides.

⚠ **Reversed for first run 2026-10-05 (T-250):** the project lead chose WalkNYC's one-tap dialog
(O3). `app/modules/battery-exemption` sends `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` and can
read `isIgnoringBatteryOptimizations`, so the card is skipped when already exempt. The manifest
now carries `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, which Play reviews against its acceptable
uses: **the risk this entry avoided is now taken**, and if Play objects, deleting the module
returns the app to the settings list with no other change. Settings still opens the list.

⚠ **Kept 2026-10-06 (execution plan, decision L2).** The project lead asked for what WalkNYC does.
WalkNYC 1.1.6, installed from Play on the P30, declares `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` and
holds it granted (`dumpsys package com.walknyc.app`, 2026-10-06), so a published walk tracker
carries it through Play review today. Bruma keeps the one-tap dialog. **T-266 still has to quote
Google's current policy text and write the Play declaration**; if that text excludes this use, the
module is deleted and the settings list returns, as above.

**T-266, Google's text (read 2026-10-07, developer.android.com, "Optimize for Doze and App
Standby"):** the accepted cases are a table of messaging and calling apps that cannot use FCM,
safety apps, task automation apps and peripheral companions. **Location and fitness tracking are
not listed.** The test is one sentence: *"your app doesn't meet these exceptions unless Doze or App
Standby breaks the core function of the app"*, and the Play note: *"Google Play policies prohibit
apps from requesting direct exemption from Power Management features ... unless the core function
of the app is adversely affected."* Third-party pages that list "health and fitness" as accepted
are not Google's text and are not relied on.

**So the case rests on "core function", and it is honest but not airtight.** Bruma's recorder is a
foreground service, which Doze already leaves running; what the exemption buys is survival on OEM
battery managers (Huawei, Xiaomi, Samsung), which stop it anyway (D-045 above, T-210). WalkNYC
carries the same permission through review today. **Draft for the Play declaration:** *"Bruma's
core function is recording the roads a traveller walks and drives, in the background, for the
length of a holiday, with the app closed. On many phones the battery optimiser stops that
recording within hours, so the trip map is left with gaps the user cannot recover. The exemption
is asked once, during first run, with an explanation, and can be declined; the app works without
it and says recording may stop."* **If Play rejects it:** delete `modules/battery-exemption`, and
first run and Settings fall back to the settings list (one module, no other change).

**Context:** CONTEXT §7 and HANDOFF both state it plainly — **Android OEMs kill background work
regardless of the official APIs.** Xiaomi, Huawei, Samsung, Oppo and OnePlus ship battery
managers that stop a foreground service anyway. The battery-optimisation exemption is the one
official lever against that, and without it a recorder correct in every other respect still
dies on somebody's holiday.

**Decision:** the settings row sends
`android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS` — the system list of apps and their
battery setting — rather than requesting `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` and showing the
one-tap dialog.

**Why the worse user experience wins here:** the direct dialog needs a permission Google Play
treats as restricted and reviews against a list of qualifying uses. This app is *already* going
through Play's manual background-location review (T-123), which is slow and sits on the
critical path. Adding a second restricted permission to that submission is a risk taken in
exchange for saving two taps, and the taps are recoverable where a rejected submission is
weeks.

**The honest cost, and it is real:** the user has to find this app in a list, and D-015's reader
is 80 years old. The footnote therefore names the app so it can be recognised in that list, and
uses the phone's own word ("battery") so the screen is identifiable when they arrive.

**What the app cannot do, and how it copes:** it **cannot read whether it is currently exempt**
— `PowerManager.isIgnoringBatteryOptimizations()` has no Expo API and reading it would mean a
native module for one boolean. So the row offers the action and **never claims a state**.
Showing "Off" when the app cannot tell would be an invented fact, which is the thing D-041
exists to prevent. What catches the failure instead is the **day-1 health check** (T-049): it
does not know *why* recording stopped, but it knows that it did, and telling the user is what
protects the trip.

**Alternatives considered:**

- *Request the restricted permission and show the one-tap dialog.* **Not rejected on merit —
  held in reserve.** It is the better experience. Adopt it if T-053 shows OEMs killing the
  recorder despite the foreground service, at which point the reliability argument outweighs
  the review risk and there is evidence to put in the submission.
- *Write a small native module to read the exemption state.* Rejected for now: disproportionate
  native surface for one boolean, on a project with no device to test native code on.
- *Do nothing and rely on the foreground service.* Rejected — it is exactly what
  dontkillmyapp.com exists to document as insufficient.
- *Add `expo-intent-launcher` for the intent constants.* Rejected: a new dependency needs a
  network-behaviour check (CONTEXT §6.4, T-117), and `Linking.sendIntent` is already in React
  Native.

**Consequences:** the row is Android-only and absent on iOS, which has no equivalent. No unit
test, deliberately — there is nothing pure to test, and a test asserting that a string constant
equals itself would be worse than none. **T-053 is the verification and it needs an
aggressive-OEM Android device.**

---

## D-046 — Stamp artwork is generated per place. The emblem carries the category; shape and colour do not.

**Status:** Provisional — implemented 2026-08-11 (T-070), and **revised once the same day**
after the project lead looked at the first version and called it too minimalistic. It has now
been seen exactly twice, on a browser, by one person. No device has drawn it.

**Context:** the passport drew a placeholder disc with an initial. T-070 is the real artwork,
and it sits on a constraint nobody can remove: the passport holds **150–250 places** (D-002)
and `content/pois.json` is curated by the project lead (T-066), so artwork cannot be
commissioned per place — and a place added next month must arrive with artwork already, or
curation acquires a second job.

**Decision:** the artwork is **generated from what the pack already knows** — the place's
category and its id — in the vocabulary of vintage die-cut luggage labels, chosen by the
project lead from a reference sheet.

1. **The emblem carries the category. Shape and colour are decoration.** D-015 forbids
   differentiating meaning by hue alone, so the reader needs a non-colour signal. The first
   version made the *silhouette* carry it, one shape per category. The project lead asked for
   varied shapes, and the reference sheet settles it: Greece, Spain and London are all
   rectangles and nobody confuses them, because the icon does the work. **Eight silhouettes**
   are now spread across places by hash and a test forbids two categories sharing an emblem.
2. **Variation is derived from a hash of the place id, and from nothing else.** No clock, no
   random, no list index that shifts as the pack grows. A stamp that changes appearance between
   two launches is not a souvenir; it is a bug the user cannot describe. The hash is written out
   rather than imported precisely so it can never change.
3. **The layout is searched, not tabulated.** Eight shapes × one or two lines of name × five
   emblems is too many combinations to hand-tune, and three shapes taper. So `bestBandY` and
   `bestEmblem` **measure** each silhouette: the band goes as low as it can while staying wide
   enough and leaving the emblem room, and the emblem is fitted to what is actually left. The
   project lead's requirement that **the place name fits** is therefore a property of the
   system rather than of the sample data.
4. **Long names wrap to two lines rather than being truncated.** "MIRADOURO GRA…" technically
   fits and tells the reader nothing.
5. **Detail is part of the specification, not polish.** Two cut borders, a sunburst, perforation
   dots, a keyline, two-tone emblems, six colourways per category. A test pins the layer count
   so a later simplification is a decision rather than a drift.

**Alternatives considered:**

- *Commission artwork per place.* Rejected: 150–250 illustrations, and it makes every future
  content addition wait on an illustrator.
- *One shape per category, carrying the meaning.* **Implemented, then rejected** on the project
  lead's instruction. The accessibility requirement moved to the emblem rather than being lost.
- *Draw with plain React Native views.* Rejected: no torn edges, no silhouettes. `react-native-svg`
  was added instead — audited the same day per CONTEXT §6.4, and that audit found Fresco's OkHttp
  image pipeline inside it, which nobody would have guessed was in a vector library
  (`docs/dependency-audit.md`).
- *Truncate long names with an ellipsis.* Rejected; see point 4.

**Consequences:** `react-native-svg` is a new native dependency, so the next dev build is not
the same binary as the last. `tools/preview-stamps.mjs` renders the same designs to a
standalone page from the same module, which is the only way this could be judged at all on a
project with no device — and the same one-source rule the map styles and the privacy policy
follow.

**What confirms or kills this:** somebody looking at it, and then T-065 outdoors. Everything
here is a screen judgement, and the sticker colours have never been seen in Funchal sun.

**Amended 2026-08-11 (T-113).** The thirty colourways were written by something that cannot
see, and were then measured. Three pairs failed: a teal name on dark slate at **3.03:1**, cream
on bright red at **3.90:1**, and — outside this decision but found by the same pass —
`colors.border` at **1.85:1**. All are corrected, and `ui/contrast.test.ts` now checks every
colourway on every build, so the next palette added cannot ship unreadable. The colours here
are still unseen outdoors; contrast is a floor, not a verdict.


---

## D-047 — The emulator cannot serve a `balanced`-accuracy location request. The recorder was never broken.

**Status:** Provisional — measured on the emulator 2026-08-12 (T-052a). The *finding* is
measured and reproducible; the **consequence for the walking profile on real hardware is not**,
and that is the part waiting on T-021a.

**What was actually wrong:** nothing in this codebase. The recorder's whole chain — task
registration, `expo-location`'s Android task path, the sink, SQLite, lazy trip creation — works
end to end. What failed was the **requested accuracy priority**.

`samplingPolicy.ts` asks for `balanced` when walking and `coarse` when stationary.
`expo-location` maps both onto `PRIORITY_BALANCED_POWER_ACCURACY`, which is served by the
**network** location provider (GMS's `NetworkLocationService` — wifi and cell geolocation). An
emulator has no real wifi or cell survey to geolocate from, so that request produces nothing,
registers nothing, and turns nothing on. `adb emu geo fix` drives the **GPS** provider only, and
only a `PRIORITY_HIGH_ACCURACY` request powers it up. `driving` is the one profile that asks for
`high`.

**The evidence, in the order it was collected:**

1. A plain foreground `watchPositionAsync` at `Accuracy.High` received **11 positions in 15 s**,
   and a one-shot `getCurrentPositionAsync` returned a fix. So `expo-location`, the fused client
   and `adb emu geo fix` all work together on this machine.
2. Geofencing registered *and delivered crossings* through the same PendingIntent machinery, so
   the broadcast-receiver path was never implicated either.
3. With the **walking** profile: `dumpsys location` reads `ProviderRequest[OFF]` on every
   provider, our uid appears nowhere, and 41 replayed points produce **zero** rows.
4. With the **driving** profile: `gps provider: ProviderRequest[@+15s0ms, HIGH_ACCURACY,
   WorkSource{10192 com.madeiraexplorer.app}]` — our uid, at exactly the profile's `minTimeMs` —
   and the same 41-point replay produces **12 fixes spaced 15 s apart**, which then draw as a
   trace on the map.
5. Reversed and re-reversed: walking → `OFF`, driving → registered. The result moves when the
   input moves, which is the check CLAUDE.md demands before believing any of this.

**This corrects T-052a's second suspect.** It was framed as *GPS provider versus fused provider*.
The provider family was never the axis — a `HIGH_ACCURACY` request through the very same fused
client works. **The axis is priority.**

**What this does and does not settle:**

- ✅ **Settled:** the recorder records. The oldest and largest unknown in the project is closed.
- ✅ **Settled:** T-052a was an environment limitation, not an app defect. Nothing was changed to
  make it work, which is the strongest available evidence for that claim.
- ❌ **Not settled:** whether `balanced` produces fixes on a real phone. It should — wifi and cell
  geolocation are real there — but that is an argument, not a measurement, and this project has
  been bitten before by exactly that distinction (D-043). **T-051 owes the reading.**

**The risk this exposes, which is the part worth keeping:** with the walking profile the app's
location request is *invisible* and produces *nothing*, while the debug screen cheerfully reports
`Recording: yes` and the foreground-service notification sits in the shade. That is precisely the
silent failure CONTEXT §4.5 calls worse than never installing the app. A tourist on a levada with
no SIM and wifi off is not an exotic state.

**Alternatives considered:**

- *Raise `walking` to `high` accuracy now.* **Rejected for now, and it is the obvious candidate.**
  It would have made the emulator record on the first try, but it spends the battery budget
  (D-028, ARCHITECTURE §7) to fix a machine that has no battery — and T-054 has never measured
  what that budget actually is. Changing tuned constants to satisfy a simulator is how a
  measurement gets faked. **Revisit when T-051/T-054 report.**
- *Reach for the Transistor SDK (T-031a, D-025).* Rejected, and it would have been an expensive
  mistake: the free stack was working the whole time.
- *Have the recorder verify its own request registered.* **Not adopted, but the most interesting
  option** — it is the general fix for the silent-failure class, not just this instance. There is
  no public Android API for "did my request register", but *"recording has been on for N minutes
  and no fix has arrived"* is answerable and the health-check machinery (D-011, T-049) already
  exists to carry it. Raised as **T-052b**.

**Consequences:** `app/src/recording/locationProbe.ts` stays — it is the instrument that settled
this and it is what settles it again on real hardware. `samplingPolicy.ts` is **untouched**.
CONTEXT §6.6's list of what an emulator cannot answer gains a fourth entry, and it is the one
that would have cost the most time to rediscover.

---

## D-048 — The recording sink is serialised. The OS delivers concurrently and our writes assumed it did not.

**Status:** Provisional — implemented and measured 2026-08-12 (T-052c). The fix is verified by
before/after on the same input; what is *not* established is whether serialising is the right
long-term shape or a workaround for an `expo-sqlite` defect that will be fixed upstream.

**Decision:** every entry point on `databaseSink` — `onLocations`, `onGeofenceTransition`,
`onError` — runs through one `createSerialQueue()`. Work arrives concurrently and is executed one
at a time, in arrival order.

**What prompted it:** a cold start with the dev fixture delivered **99 geofence transitions inside
100 ms**, and `recording_event` caught an error. Chasing it found two bugs, one of which is far
worse than the thing being chased.

**Bug 1 — two trips instead of one, and it is silent.** `getOrCreateActiveTrip` reads, finds no
active trip, and inserts one, with an `await` between the read and the insert. Concurrent callers
all read "none" before any of them inserts, so each creates a trip. **Every downstream assumption
in this app is that a trip is singular** — the trace (T-059), the progress count (T-073), the
passport, trip-end detection (T-099). Both callers are the sink, and the OS delivering a location
batch and a geofence crossing in the same wake-up is the *normal* case. This was never observed in
the wild only because a trip usually already exists; the window is the first burst after install,
which is precisely the moment the app is least able to explain itself.

**Bug 2 — a statement used after release.** Under many overlapping calls on one connection,
`expo-sqlite` intermittently rejected with *"Cannot use shared object that was already released"*,
surfacing as a cast failure on a `NativeStatement`. Our data access does nothing exotic — plain
`runAsync(sql, ...params)`, no reused or shared statements — so this is the library's own
prepare/finalize racing itself. Seen twice: from `onGeofenceTransition` and, a day earlier, from
`checkTripEnd`. **A lost crossing is a lost stamp, and stamps are the entire reward (D-002).**

**Measured, same input both times.** Before: 99 jobs → an error row. After: 99 jobs → 99
`geofence_event` rows, 99 diary entries, zero errors.

**Alternatives considered:**

- *Fix `getOrCreateActiveTrip` alone* — a unique index, or `INSERT … WHERE NOT EXISTS`. Rejected as
  insufficient: it addresses bug 1 and leaves bug 2 entirely. It is still worth doing as
  belt-and-braces and is **not** done here, because the sink is now the only caller and adding a
  constraint to a shipped schema needs a migration for a race that can no longer happen. Revisit if
  a second caller ever appears — **that is the trigger.**
- *Serialise every database call.* Rejected, and it would have deadlocked: `insertFixes` and the
  migration runner both work inside `withTransactionAsync`, so a queued call nested inside a
  transaction would wait for itself. It would also queue the UI's reads behind the recorder's
  writes for no benefit.
- *Wait for an `expo-sqlite` fix.* Rejected: it does not touch bug 1 at all, and D-025's whole
  point is that a platform library's behaviour is not something this project gets to depend on.
- *A bounded queue, dropping work under load.* Rejected outright. D-010 makes raw data the one
  thing that may never be dropped, and the burst is small — a handful of small writes.

**Consequences:** `storage/serialQueue.ts` is pure and tested (9 tests), and the queue is private
to `recordingSink.ts` — the one boundary the OS delivers to, and nothing inside it re-enters. A
failing task no longer blocks what is queued behind it, which matters over a week of recording:
one bad write must not stop the recorder for the rest of the trip.

**What would change this:** if `expo-sqlite` fixes its statement race, bug 2's justification goes
away — but bug 1's does not, and bug 1 is the one that quietly corrupts a trip. The queue should
stay regardless.

---

## D-049 — The canvas is ~80 places, not 150–250. The denominator stays, and that is why.

**Status:** Accepted — decided by the project lead 2026-08-12, in answer to OD-8.

**Decision:** `content/pois.json` targets **60–100 places, aiming at 80** (was 150–250, D-002 and
CONTEXT §4.1). The primary screen and the souvenir **keep showing `collected / total`**.

**What prompted it:** arithmetic nobody had done. A busy 7-day rental-car trip plausibly takes in
8–12 miradouros, 2–4 levadas, 5–8 villages, 2–3 beaches and 4–6 landmarks — **25–45 places**.
Against a 250-place canvas that finishes around a tenth full, and the souvenir headline reads
`31 / 250`.

**That is the same failure CONTEXT §4.1 used to reject island-wide road coverage** — *"the map
would stay ~95% dark for the entire trip … our user leaves before the payoff"* — reintroduced at a
smaller scale. D-002's own competitor teardown is the precedent: WalkMe's `0.00%` needed two
decimal places to avoid reading as zero.

**The two halves interact, which is why they are one decision.** The denominator was the obvious
thing to cut, and cutting the canvas removes the need: `31 / 80` reads as most of a job done and
`31 / 250` reads as a shortfall, from the same trip. Keeping it preserves what the denominator is
*for* — showing there is more to find, which is the discovery mechanism CONTEXT §4.1 describes and
the reason a repeat visitor returns to a partly-filled passport (CONTEXT §4.10).

**Alternatives considered:**

- *Keep 150–250 and drop the denominator from the primary screen.* Rejected: it hides the symptom
  and keeps the cause. The souvenir would still have to show something, and the passport would
  still be 88% empty when the user scrolled it.
- *Make per-region progress the hero instead* — "Machico 6/7" fills up where an island total never
  will. Rejected for now: CONTEXT §4.2 warns that region % *and* stamps *and* roads is three
  scoring systems and only one may be the hero, and D-002 already chose stamps. **Still the best
  fallback if 80 turns out to be too many.**
- *~120 places.* Rejected as the middle option that solves neither cleanly.

**Consequences:** `tools/validate-content.mjs` targets 60–100. `tools/poi-candidates.mjs` emits
200 candidates instead of 400, so triage is "delete two in three" rather than "delete nine in ten".
**Curation gets substantially smaller, which is the other reason this is worth doing** — T-066 is
the critical path and it belongs to one person. A smaller canvas also means each stamp is rarer,
and the passport screenshot is fuller, which matters more now that D-051 has cut the video.

**What would reverse this:** a real trip. If a beta tester finishes 70 of 80, the canvas is too
small and the answer is more places, not a bigger denominator.

---

## D-050 — v1 stops recording barometer and pedometer data.

**Status:** Accepted — decided by the project lead 2026-08-12, in answer to OD-9. ⚠ **Its premise
changed on 2026-09-27:** D-093 brought matching into v1, so the consumers are back. **D-094** records
Android's activity transitions; the barometer and the step counter are still off.

**Decision:** `captureSensorsFor` is no longer called from `recordingSink.onLocations`. The
`sensor_sample` table, its DAO, `sensors.ts` and the capture function itself are all **kept**.

**Reasoning:** it ran on every location batch — a barometer read, a pedometer query, a `SELECT`
and an `INSERT`, all day — and **nothing in v1 ever read a value back**. The only consumer was the
debug screen. Its real consumers are tunnel inference, vertical road separation and GPS-blackout
fallback, and **D-032 moved all three to v2**. So v1 was paying a continuous cost for data v1
cannot use, against the constraint D-032 itself names as the number one uninstall trigger.

**The counter-argument, which was weighed and lost:** D-010 says raw capture is the only
irreplaceable asset — matching can be re-run over stored fixes in v2, but sensor readings never
taken are gone. Trips recorded before v2 will permanently lack barometer and step data. The
project lead accepted that: v2 is not close, the tunnel work it feeds is deferred indefinitely,
and a battery figure that fails its target because of unused work would be the wrong number to
react to.

**Timing is why this mattered now.** T-054 has never measured a battery figure. Had it run first,
it would have measured v1 *including* work v1 does not use.

**Alternatives considered:**

- *Keep it (D-010 wins).* The documented position until now, and defensible. Rejected on the
  grounds that "someday" is not a battery budget.
- *Capture only on the `driving` profile* — tunnels are the main v2 consumer and a phone in a
  rental car is usually charging. **Not adopted, and the best option if this is revisited**: it
  keeps the data that matters most for a fraction of the cost.
- *Delete the code.* Rejected: the step-window logic is subtle — a step count is a delta since the
  previous sample, so the window must start where the last one ended and fall back to trip start
  so the first sample is not a silent zero. Re-enabling in v2 is one line.

**Verified on the emulator 2026-08-12.** A replayed route took `raw_fix` from 27 to 33 while
`sensor_sample` stayed at 26 — the two counts had been 1:1 before, which is what a per-batch
capture looks like. No new errors, and the recorder is unaffected.

**Consequences:** the debug screen says `Sensors — 26 samples from an earlier build` (or `off in
v1 (D-050)` on a clean install) rather than reporting zeroes and "no barometer", which read as a
broken sensor. **T-054's figure will now describe v1 as it
ships.** The unvalidated assumptions in CONTEXT §8 about barometers in tunnels and pedometers
through blackouts are untouched — they were always v2 questions and remain unanswered.

---

## D-051 — The souvenir video is cut from v1. v1 therefore ships with no distribution strategy.

**Status:** Accepted — decided by the project lead 2026-08-12. *"Definitely something we should
research in the future."*

**Decision:** **T-105b (the encoder) moves to v2**, and with it the video half of Phase 5. T-105a's
composition — the storyboard, pure and tested — **stays**, because it is written, costs nothing to
keep, and is what v2 starts from.

**What this costs, stated plainly rather than buried:** CONTEXT §2.3 calls the souvenir video *"the
entire distribution strategy"*, and D-013 says the same. **Cutting it means v1 has no answer to
the question of how anybody finds this app.** There is no App Store search term for it; nobody
searches "Madeira exploration tracker". That is not a side effect of this decision, it is the
decision.

**Why it was cut anyway:** it needs native video encoding — a new third-party dependency, which
D-043's audit rule says cannot be added without checking what it talks to over the network — and
**it cannot be verified at all without a device this project does not have.** It is simultaneously
the most technically risky item left and the least testable. Shipping without it is a smaller risk
than not shipping.

**What was going to partly cover the gap — and does not, as of the next day.** CONTEXT §4.2 notes
that *"a filled passport page is also a second shareable screen"*, and T-105d was raised to design
an export around it. **The project lead dropped T-105d on 2026-08-12.**

⚠ **So v1 has no sharing mechanism at all, designed or accidental.** The video is gone and the
fallback is gone. A user can still screenshot the passport by hand, but nothing is designed to
make that worth doing. **OD-10 is not partly mitigated; it is wide open**, and it is now a question
about whether v1 is worth launching publicly rather than a question about which channel to use.

**Alternatives considered:**

- *Ship the video in v1.* Rejected on device availability and dependency risk, above.
- *Research an encoder now and decide later.* Not chosen, but the project lead explicitly wants it
  researched in future — recorded as **T-105c** so it is not lost.

**Consequences:** Phase 5's remaining v1 content is the passport and the trip-end reveal, both of
which exist. **PROJECT_PLAN's launch reasoning needs re-reading with this in mind** — the organic
sharing loop it assumes is now absent, and the partner-distribution routes CONTEXT §4.10 set aside
(rental cars, hotels, the tourism board) are no longer the fallback but the only channel.

---

## D-052 — A place is reached through the passport, and Directions hands off with a fallback.

**Status:** **Revised by the project lead the same day (2026-08-13)** — part 1 below was
implemented, looked at, and deleted at their instruction. The rest is Provisional, verified on the
emulator, **never seen on a real phone**.

**Decision, as it now stands:**

1. **The map draws no places.** ~~The primary map draws the curated places as small circles~~ —
   **deleted 2026-08-13.** The project lead: *"I would like to delete them. I prefer if the user
   wants to know the levada on the map to click on the badge/stamp and have an option Show on
   map."* The map draws **one** marker, for the single place the user has asked to see, and
   nothing the rest of the time.
2. **A stamp in the passport is the way in.** Tap a sticker → its card — category, name,
   straight-line distance, **Directions**, **Show on map**, Close. *Show on map* returns to the
   map, flies the camera to the place and opens the same card there.
3. **Directions hands off by URL, best-first with a fallback.** Android tries
   `google.navigation:q=…` and falls back to `geo:…?q=…(name)`; iOS tries `maps://?daddr=…` and
   falls back to `http://maps.apple.com/?daddr=…`.

**Why the revision is right, in the project's own terms.** D-032 makes the trace *the entire
visual product of v1*, and design brief §2.3 sets the bar as *the trace is unambiguously the
brightest thing on screen*. Eighty dots scattered over one line is a competitor's map — the thing
CONTEXT §3 calls radical simplicity, spent on markers nobody asked for. The passport route also
costs the map nothing and gives the passport a job beyond being a scoreboard.

⚠ **What it gives up, stated plainly:** there is now **no way to discover an uncollected place**
in the app. Everything in the passport is already collected. The "where should I go next" job
belongs to per-region progress (D-027, T-073) and remains unbuilt. That is a real gap and it is
the project lead's call to leave it open.

**What prompted it:** T-115 has said *landmark tap → minimal card* since Phase 6 was written, and
D-018 has said *never build navigation* since the beginning. Neither was implemented, and the
reason turned out to be that **nothing was drawn to tap.** The basemap's own labels are OSM's idea
of what matters, mostly stripped by T-058, and they do not know which ~80 places this app is
about. So the tap target had to be created before the tap could be handled.

**Alternatives considered:**

- *Draw all the places and let the map be the index.* **Built, then deleted by the project lead
  on sight** — see above. Kept in the log because it is the obvious design and somebody will
  propose it again.
- *Use the basemap's labels as the tap targets.* Rejected: they are the wrong set, they are
  deliberately sparse, and matching a label back to a place id would put Madeira knowledge in
  `app/` (D-017, absolute).
- *`https://www.google.com/maps/dir/?api=1&destination=…`* — the form Google documents. Rejected:
  with no Google Maps installed it opens a **browser**, and this app's user is in a levada valley
  with no signal. The whole reason the tiles ship in the binary (D-036) is that this user is
  offline. `google.navigation:` and `geo:` are answered by an installed app or by nothing.
- *Check `canOpenURL` and pick the one that works.* Rejected, and this is the trap worth
  remembering: on Android 11+ `canOpenURL` answers a **package-visibility** question, not an "is
  there an app" question, and returns false for these schemes unless the manifest declares a
  matching `<queries>` entry. It would have reported every phone as having no maps app — a dead
  button on a screen nobody here can test. The wrapper calls `openURL` and catches instead.
- *Ask the OS for a fresh position when the card opens*, so the distance is exact. Rejected: a GPS
  request per tap, for a number rendered to two significant figures. The card uses the recorder's
  last stored fix and **withholds the distance entirely** when that fix is older than 30 minutes
  or less accurate than 120 m — the same cut the trace drawing makes.
- *Hide the bottom controls while a card is open*, which is what most map apps do. Rejected: the
  passport button is the app's primary action and the hero number is on it. The card and the
  controls share one flex column instead, so the card pushes them up and neither can cover the
  other.
- *Show a photo, as D-018 describes.* **Deferred, and the card leaves the slot open.** The content
  pack has no photo field. Adding one is a curation question (T-066) and a bundle-size question
  against the 19.1 MB budget (D-035/D-036), not a rendering one.

**Why the markers are deliberately quiet:** every colour in `placeStyle.ts` measures **below the
trace's contrast** against the same ground, and the style tests fail the build if that stops being
true. D-032 made the trace the entire visual product of v1 and design brief §2.3 states the bar as
*the trace is unambiguously the brightest thing on screen* — eighty markers are more than enough
to drown one line. The narrow band left between that ceiling and D-015's 3:1 floor is why
collected-vs-uncollected is carried by **shape, size and weight** rather than by colour, which
D-015 requires anyway.

**Consequences:**

- The primary screen gains **one transient element**, the card, and one marker while it is open.
  Design brief §3 is updated; the *three controls* rule is untouched.
- `placeMarkers.ts` shrank to the single-place case and its tests with it — the deleted feature is
  not kept warm in the repo.
- **Verified on the emulator, with a two-place fixture pack** (reverted afterwards): the markers
  draw, a tap opens the card, the distance is computed from the recorder's own last fix, and
  **`google.navigation:` launched Google Maps** — the emulator image has it, which was not
  expected. What that does *not* prove: that the fallback `geo:` branch works, that iOS works at
  all, or how any of it behaves on a phone with a text scale set.
- With `content/pois.json` still empty (T-066), **this feature currently draws nothing.** It is
  the second thing after the passport that turns on the moment places exist.

---

## D-053 — The camera frames what you walked, not the island.

**Status:** Provisional — 2026-08-13. Verified on the emulator; not confirmed by the project lead.

**Decision:** on opening the map, the camera fits the **bounding box of the recorded trace**, with
a floor of about 2.2 km so a trace recorded over a coffee does not zoom to rooftop level. The
island's home view (`madeira:home`, T-062) remains the day-one default, for a user who has
recorded nothing yet.

**What prompted it:** a screenshot. Fitting the island on a tall phone puts a wide, thin object
across the middle of the frame and fills roughly **60% of the screen with flat blue sea** — an
expanse the user will never go to, on the screen the app opens to. Nothing about that is visible
in a unit test, in the workbench (which cannot render the map at all) or in the style's contrast
numbers. It took looking at it.

**Alternatives considered:**

- *Zoom the island view in and crop the ends.* Rejected: it trades dead sea for a map missing
  Porto Moniz, and still answers a question — *what does Madeira look like* — that the user
  standing on it did not ask.
- *Leave it and fix the water colour instead.* Not adopted, and still worth doing: the sea is a
  flat slab with no bathymetry or coastal treatment, which is a real cartographic gap (T-058,
  judged outdoors in T-065). But it makes an empty composition prettier rather than making the
  composition right.
- *Follow the user's live position.* Rejected for v1: it needs a location fix to open the map at
  all, and D-008 requires the app to work for a user who has granted nothing.

**Consequences:**

- The map now opens on the walk, at street level, with the trace across it. This is the single
  largest visible change to the app since the trace was drawn.
- ⚠ **Two cameras must never both be in charge.** *Show on map* (D-052) points the camera at a
  place, and the trace framing arrives a beat later when the fixes finish loading. The first
  version guarded that with *"is a focus pending"*, which is false by then — the focus is cleared
  as soon as it is consumed — and the camera flew back to the walk, leaving a card naming a place
  two valleys away. It is a latch now.
- ⚠ **The imperative `CameraRef` API is not usable here.** `camera.current.flyTo` throws *"ref is
  null, wait for the map being initialized"* when the native view has not attached yet, which is
  exactly the case when arriving from another screen — and inside an async handler that throw is
  swallowed. The camera is driven by props instead.

---

## D-054 — The app follows iOS conventions, on both platforms.

**Status:** Provisional — 2026-08-13, at the project lead's request: *"I'm looking for the iOS app
look and feel if you know what I mean."*

**Decision:** the interface is laid out to **iOS conventions**, and the Android build gets the same
layout rather than a Material one. Concretely:

| | |
|---|---|
| **Colour** | Neutral greys, not a tinted dark. `#0E0E10` page, `#1C1C1E` grouped card, `#2C2C2E` raised. The old palette's blue tint was most of what made it read as *a dark app somebody built* |
| **Type** | A 34 pt large title per screen; body stays 17, which was already iOS's body size |
| **Lists** | Grouped-inset: the section's name **above** the card in small uppercase grey, the footnote below it, the card holding only content |
| **Sheets** | The place card is a sheet — 22 pt radius, a grabber, a shadow, and a *raised* surface so it floats over the cards behind it |
| **Buttons** | One filled primary per surface; every secondary action is plain tinted text with no border. Pills and circles for map chrome |
| **Navigation** | Back is `‹ Map` at the top left, not a floating pill in a bottom corner |

**⚠ The one place it refuses to copy iOS, and a test now pins it.** Apple's filled button in dark
mode is white on systemBlue `#0A84FF`, which measures **3.65:1** — under this project's 5:1 floor
for text read outdoors (D-015, CONTEXT §6.5). The primary button keeps the inverted construction:
a light blue with a near-black label, 8:1. `contrast.test.ts` asserts both that Apple's own pair
fails our floor and that ours beats it, so nobody "corrects" it back.

**The typeface is deliberately not shipped.** On iOS this renders in SF Pro because that is the
system font; on Android, Roboto. Bundling one font for both would replace the right typeface on
the very platform being imitated — and what actually reads as "iOS" is structure, proportion and
restraint, not Apple's assets.

**Alternatives considered:**

- *Ship Inter (or similar) on both platforms* so the two builds match exactly. Rejected for now:
  it costs binary size, and it would override SF Pro on iOS, which is the reference.
- *Add `expo-blur` for translucent materials*, which is the most recognisable iOS surface of all.
  **Not rejected — not yet attempted.** It is a new native dependency (D-043's audit rule applies),
  and a blur view composited over a MapLibre GL surface is exactly the combination that can be
  slow or wrong on Android. Worth trying deliberately, not as part of a styling pass.
- *Follow Material 3 on Android and iOS conventions on iOS*, the textbook answer. Rejected: two
  designs to maintain, two sets of screenshots to judge, for an app whose entire interface is a
  map plus three controls — and the project lead asked for one of them by name.

**Consequences:**

- Every screen changed appearance. No behaviour changed, and no test needed rewriting except to
  add two: tinted text must clear the body floor on all three surfaces, and the Apple-blue
  comparison above.
- The floating `Debug` chip is gone from the product screens — it now appears only *on* the debug
  screen, as the way back. Settings was always the way in (design brief §5).
- ⚠ **The map's chrome is still dark-on-light.** Apple Maps floats *white* circles on a light map;
  ours are near-black, which is higher contrast outdoors (D-015) but less iOS. It also cannot
  simply flip, because the same chrome sits over the dark style (D-026). Left as is, deliberately.

---

## D-055 — No Directions button. *Show on map* draws the levada's course.

**Status:** Provisional — 2026-08-13, on the project lead's instruction:
*"ON the stamps delete the 'Directions' to the levada, we arent a navigator. Just have the 'show
on map' which will highlight on the map the path / course of the levada."*

**Decision, in two halves:**

1. **The Directions handoff is withdrawn from v1.** The card has no Directions button, on any
   category, and `places/directionsLink.ts` and `places/openDirections.ts` are deleted. D-018 said
   *never build navigation*; this goes one step further and does not hand off to one either.
2. **The card's action is *Show on map*, and for a levada that means its whole course** — the real
   OSM geometry of the walk, drawn in green, with the camera framed to the whole of it rather than
   to the trailhead.

**⚠ This partly supersedes D-018.** That decision's reasoning is untouched — turn-by-turn is an
enormous surface, needs live routing data, and is a battery catastrophe — but its *conclusion*,
"handing off costs one button", no longer holds: the button is gone. The code that implemented it
was working and emulator-verified (it launched Google Maps); it is recoverable from commit
`10b2dc0` if this is ever reversed.

**Where the course geometry comes from, and the wrong answer that was tried first.**

The cheap approach was to filter the shipped basemap by name. `tiles/pipeline/build.sh` states that
the Protomaps schema "keeps names on road/path features, so levadas stay identifiable", which would
have made this a five-line feature with no new bytes. **Measured on the emulator, that is false for
the pack we ship:**

| Filter over the pack's own `roads` layer | Result |
|---|---|
| `["has", "name"]` | Highlights plenty — ER-103 and friends. The plumbing works. |
| `["in", "Levada", ["get","name"]]` | **Nothing, anywhere.** |

So the pack carries names for roads and not for levada paths. `docs/tile-pipeline.md` carries the
correction. The course therefore ships as its own geometry: `tools/build-levadas.mjs` pulls it from
Overpass at build time into `content/levadas.json`, keyed by **place id** so a rename in
`pois.json` cannot silently unlink it.

**Alternatives considered:**

- *Ship `content/levadas.geojson` for all 3,981 named ways* (the full T-068 corridor set). Rejected
  for v1: the app only needs the ~20 curated levadas, and building only those keeps the file at a
  few kilobytes each — `Levada do Furado` is **4 kB** after simplification, 654 points down to 181.
- *Parse `tiles/src/portugal-latest.osm.pbf` locally* rather than calling Overpass. Not needed: the
  survey tool already had the Overpass pattern, and the query is small and by name.
- *A loose name match.* **Tried, and the emulator showed the cost.** `~"Levada do Furado"` also
  matched a different levada 30 km west, so the course spanned the island and the camera — which
  frames the course — zoomed out to the whole of Madeira. Exact match first, prefix as fallback for
  OSM's `(PR10)` suffixes. The tool now prints each course's span in km, because "60 km across" is
  what a bad match looks like.

**Consequences:**

- **T-068 is partly done**: the geometry pipeline exists and produces drawable courses. What is
  *not* done is corridor connectivity and entry/exit nodes, which is what v2 matching needs.
- A levada whose name does not match OSM gets a marker and no course, and the build tool says so
  loudly rather than shipping a button that does half of what it says. That happened on the first
  run — `Levada dos Balcões` returned nothing — and it is a **curation** signal, not a bug.
- The app gains a second file under `content/`, generated and never hand-edited.

---

## D-056 — The trace is blue, not red.

**Status:** **Superseded by D-104** (2026-10-10: deep orange). Was: Provisional — 2026-08-13. The project lead, looking at the running app: *"the highlight
on the map which is in red is all wrong."*

**Decision:** the recorded trace is drawn in a **route blue** (`#0A5FCC` on the light style,
`#64B5F6` on the dark), with an opaque white casing, replacing the saturated red.

**Reasoning.** On a pale beige-and-green ground a saturated red reads as a **warning** — the colour
of a closed road — drawn across the user's holiday. Blue is what every maps app on both platforms
draws *your* path in, which is an association to borrow rather than fight (D-054). It also frees
red entirely, and separates the trace from the levada course, which is green and can be on screen
at the same time.

It is not a downgrade in legibility, which is the part D-015 cares about: **5.01:1 on land and
3.42:1 over water, against the red's 4.80 and 3.28.** Better on both grounds, including the ferry
case that made the light style's contrast test exist.

**Alternatives considered:**

- *Keep red and change the weight.* Rejected: the objection was the colour, and the association is
  the problem rather than the thickness.
- *Match the app's accent exactly* (`#5AA9FF`). Rejected for the light style — at 3.4:1 on land it
  is too pale for a line read outdoors. The dark style uses a bright blue for the opposite reason.

---

## D-057 — The app uses the platform's map. Google on Android, Apple on iOS later.

**Status:** **Accepted** — the project lead's decision, 2026-08-13, made explicitly and against a
recommendation to keep the existing map.

**Decision:** the shipping map is **Google Maps on Android**, via `expo-maps`. When an iOS build
exists it will be **Apple Maps on iOS** — `expo-maps` splits exactly that way, which is the split
the project lead wants and is what the reference app (WalkNYC) does.

**Our own MapLibre map is kept, not deleted**, at their instruction: *"Don't delete the map we've
created as It might come useful in the future."* It lives at `map/MapLibreScreen.tsx`, complete and
working, and `App.tsx` swaps between the two with one import.

**⚠ This partially supersedes D-001, and that is the real content of this decision.** D-001 said the
app makes no network requests at all, and that is no longer true: the map streams tiles. Everything
*else* about D-001 stands — no account, no server, no analytics, no telemetry, and the trace itself
never leaves the phone. `legal/privacyPolicy.ts` and `docs/store-privacy-answers.md` have been
rewritten in the same change rather than left to drift.

**The project lead's reasoning, in their words:**

- *"from what I'm seeing on the android emulator, the map looks a bit like google maps but more
  laggy and less optimized. I feel a lot of time needs to be spent to polish the map, and I feel I
  won't ever be 100% happy with it."*
- *"most users already use google maps or waze or apple maps to navigate on this island, their
  privacy is already compromise. For that reason I don't see as a big deal."*
- The offline case is *"not a big deal in my view, but still inconvenient."*

**The counter-argument, recorded because it was made and rejected on the merits, not missed.** The
map was already built and working; the effort was sunk, not ahead. The blocker on this project is
`content/pois.json`, not cartography. And the zero-network claim was provable and unusual. The
project lead weighed all three and chose otherwise — the polish ceiling of a hand-authored style
maintained by one person is a real cost too, and a recurring one.

**What it costs, stated plainly so nobody rediscovers it as a surprise:**

1. **No map without a network.** The recorder is unaffected — GPS, geofences, stamps and the trace
   all work offline exactly as before — but the *map* is grey where there is no signal, which on
   this island means the interior and the north, where the levadas are.
2. **The privacy claim changes shape.** Not "nothing ever leaves your phone" but "your trip never
   leaves your phone; the map itself comes from Google."
3. **The dark souvenir style is gone as designed** (D-026, Phase 5). Google offers JSON styling and
   Apple offers almost none, so the fog-of-war look either becomes per-platform or is rendered by
   the MapLibre path that is being kept.
4. **A Google Cloud account, a billing account and an API key** are now required to build a working
   Android app. `app/.env` holds the key; `app.config.js` injects it; neither is committed.
5. **`expo-maps` is alpha** and says so — *"will frequently experience breaking changes"*. It is
   pinned, the API surface used here is small (basemap, two polylines, one marker, a camera), and
   the fallback is one import away.
6. **`fitBounds` is gone.** MapLibre had it natively; `expo-maps` takes only a centre and a zoom, so
   D-053's "frame what you walked" and D-055's "frame the whole course" are now arithmetic in
   `map/cameraFit.ts` — Web Mercator, with the latitude projected rather than averaged, and tested.

**Alternatives considered:**

- *`react-native-maps` instead of `expo-maps`.* Mature, huge install base, and it can put Google on
  iOS too. Rejected: `expo-maps` is the SDK's own module and version-matched to SDK 57, which is the
  best odds of surviving RN 0.86 with the New Architecture — and Google-on-iOS is not wanted, since
  the whole point of the iOS build is Apple's map.
- *Keep MapLibre for v1 and revisit after T-065.* This was the recommendation. Not taken.
- *A hybrid — platform map in the app, MapLibre for the souvenir render.* Not decided either way. It
  is now cheap to try, because the MapLibre path is still in the tree.

**Still open, deliberately:**

- **The tile pack is still bundled** (~19 MB) even though nothing draws it, because deleting the
  assets would strand `MapLibreScreen.tsx`. Worth stripping from the release build once the platform
  map is proven on a device — it is the single biggest thing in the binary.
- **T-117b** (packet capture proving zero outbound connections) now has a different, and much more
  interesting, question to answer: *what exactly does the map SDK send, and when?*

---

## D-058 — The passport shows every place. Uncollected ones are shaded, and still open.

**Status:** **Accepted** — the project lead's instruction, 2026-08-14: *"I want all stamps to be
visible on the stamp menu however stamps which havent been collected appear shaded. I can still
click on them to see and also click on 'see on the map' to know where the levada is."*

**Decision:** the passport lists **every curated place**, not only the collected ones. An
uncollected place is drawn in the muted palette, is tappable, opens the same card, and its *Show on
map* works — which for a levada draws the whole course (D-055).

**⚠ This closes a hole D-052 opened and I flagged but did not fix.** Deleting the map's place
markers was right for the map, but it left **no way to see somewhere you had not been**: the
passport showed only earned stamps, so a user on day one had an empty screen and nothing to aim at.
Per-region progress was supposed to do the "where should I go next" job (D-027) and **T-067 is
still unstarted**, so nothing did it. The passport does now.

**The interesting part: almost none of this was new code.**

- `stampArt.ts` has drawn a muted version since T-070, with its own palette, dimmer opacities and
  an accessible label reading *"not collected yet"*.
- CONTEXT §4.1 already said *the uncollected places are the recommendations* — in as many words.
- `StampArt` already took a `collected` prop, and `PassportView` passed a hardcoded `true`.

The passport was simply the one screen that never asked for them. The change is that
`resolveStamps` is driven by the **content pack** rather than by the awards.

**⚠ And it exposed a defect that had been invisible.** The uncollected palette was blue-greys taken
from the old theme; when D-054 made the passport card neutral `#1C1C1E`, the uncollected sticker's
paper measured **1.16:1** against the card behind it. The sticker had no visible shape at all — an
emblem apparently floating on the page. Nothing failed, because the contrast tests measured the
thirty *collected* colourways against the page and never the uncollected one.

It is neutral now, and **the border carries the shape** (3.36:1) rather than the paper — which is
how a die-cut sticker reads anyway, and lets the paper stay properly muted. `contrast.test.ts`
gained the assertion that was missing, and now imports the palette instead of copying its literals,
which is why it could drift in the first place.

**Alternatives considered:**

- *Float collected stamps to the top.* Rejected: the passport is a **fixed set of pages to fill**
  (CONTEXT §4.2), and a sticker that moves when you earn it is a page that rearranges itself under
  the user.
- *A separate "places to visit" screen.* Rejected: it is a fourth screen for something the passport
  is already the right shape for, and design brief §3 is a standing argument against another one.
- *Show uncollected places on the map instead.* That is D-052, which the project lead deleted.

**Consequences:**

- The passport is now the discovery surface as well as the reward surface. **T-067's urgency drops
  accordingly** — per-region progress is still worth having, but it is no longer the only answer to
  "where next".
- The uncollected artwork is now most of the screen for most of a trip, so it is worth looking at
  properly. It has been seen once, at ten places.

## D-059 — The trace breaks where the movement was impossible, not only where time passed

**Status: Provisional** — 2026-08-14. Recommended after looking at the map; the threshold has
never met real GPS.

**The decision.** `traceGeoJson` ends a stroke when two consecutive fixes imply a speed above
`MAX_DRAWN_SPEED_MPS` (55 m/s, ~200 km/h) over a jump of at least 250 m. Until now it ended a
stroke only on a silence longer than the recorder's gap threshold.

**What went wrong without it.** The project lead said three times that the highlighted line was
wrong. It was, and for two reasons that looked like one:

1. Two fixes a second apart and 900 km apart were drawn as a confident straight line. The
   database on the emulator held a seafront walk, a dozen island-wide geofence test positions and
   one fix in Lisbon from the trip-end simulation, and the map joined all of them into a star.
   This is the fabricated continuity ARCHITECTURE §10 forbids, arriving through the door nobody
   had shut: the old rule asked only *how long was the silence*, never *is this movement
   possible*.
2. The test route was 245 m out to sea (fixed in `tools/routes/funchal-seafront.txt`) — an
   entirely separate defect that produced the same complaint.

**Why a speed gate and not smoothing.** The tempting fix is a Douglas–Peucker pass or a low speed
limit that tidies the line into something pretty. Both would delete real movement: the drive
between two levadas is 20 m/s and is exactly as much a part of the trip as the walk. The gate is
set at double the island's fastest road so it can only ever remove a stroke that is *impossible*,
never one that is merely fast. An aircraft, at ~250 m/s, does not survive it — which is correct,
because flying home is a real discontinuity.

**Why not drop the offending fix instead of breaking the line.** Because we do not know which of
the two is wrong. Breaking the stroke says "we do not know how you got from here to there", which
is true; deleting a fix would assert that the other one is right. `raw_fix` is untouched either
way (D-010) — this is a drawing rule, not a data rule.

**⚠ Not tuned.** 55 m/s and the 250 m floor are arguments from the island's speed limits and from
burst-delivered fixes, not measurements. Real GPS under canopy has never been seen by this
project. T-131 is where they get tuned against a real trip.

**Alternatives rejected.**

- *Filter by reported accuracy alone* (what existed). Cannot catch this: Android's fused provider
  emits wild fixes with a **good** reported accuracy, and every fix in the emulator's teleporting
  set claimed 5 m.
- *Use `speed_mps` from the fix.* It is often null, and it describes the instant of the fix rather
  than the interval between two — the wrong quantity for deciding whether a stroke is drawable.
- *Break on distance alone.* A 2 km jump is impossible in one second and ordinary in ten minutes.
  Only the pair carries the information.

## D-060 — The battery tiers are named by what they do, not by a percentage

⚠ **Superseded 2026-10-25 by D-108: there are no tiers any more.** D-041 still holds.

**Status: Provisional** — 2026-08-15. The project lead asked for three tiers labelled *~3%*,
*medium* and *~15–20%*. They ship as **Battery saver / Balanced / Best detail**, each with a
sentence describing its behaviour, and no number anywhere.

**The decision.** Until a real 12-hour day has been measured on real hardware (T-054), the
settings screen describes the difference between the tiers instead of pricing it.

**Why, and it is the same rule that made the battery figure `null`.** D-041 keeps the app's
reported battery cost null on purpose and a test holds it there, because no figure in this project
has ever been measured — there has never been a physical device (CONTEXT §6.6). A percentage in a
settings screen is not a smaller claim than one in a report; it is a larger one, because it is the
number a tracking app is judged on and the user will check it against their own battery screen.
"~3%" printed next to a tier that turns out to cost 9% is the kind of thing that gets an app a
one-star review saying it lies.

**What the tiers do differ by, which is knowable without a device.** `trackingPreference.ts`
scales the activity profiles: the cheap tier asks less often, over longer distances, at coarse
accuracy, and lets the OS pause the GPS entirely; the expensive one asks more often and never
pauses. A test pins the *ordering*, so no tier is ever cheaper in one dimension and dearer in
another. Direction is provable, magnitude is not.

**What the user loses.** A number they can plan around. That is a real loss, and it is why the
footnote says plainly that we would rather show a measured figure than a guess — it turns the
absence into a statement about the app's honesty rather than a gap.

**Alternatives rejected.**

- *Print the project lead's numbers.* They were plausible, and plausible is exactly the problem.
- *Print a range with a disclaimer.* A disclaimer under a number does not stop the number being
  remembered; the number is what gets quoted back.
- *Measure it on the emulator.* The emulator cannot answer a battery question at all (CONTEXT
  §6.6), and a number from it would be worse than none because it would look measured.

**When this reverses.** T-054, on a real phone, over a real day, per tier. The numbers then go in
the same three labels and this decision becomes Superseded.


---

## D-061 — A region is a municipality, taken from OSM's boundaries

**Status:** Provisional — proposed 2026-08-16 while building T-067. Nobody has confirmed that
"Machico" is the word a visitor wants; it is the word the island uses.

**Decision:** The regions of D-027 are Madeira's **eleven concelhos** (municipalities), with their
real boundaries, built from OSM's `admin_level=7` relations by `tools/build-regions.mjs` into
`content/regions.json`. A place's `regionId` is **derived** from those boundaries — the polygon it
stands in — and never typed by hand.

**What it replaces, and why that had to go.** `poi-candidates.mjs` assigned a region by *nearest
sizeable settlement*, and its settlement list contains the island itself. So **27 of the 80
curated places — a third of the pack — were filed under a region called `madeira`**, which is not
a place anybody can go to and finish. Another 19 were in the wrong municipality: Praia Formosa,
which is in Funchal, was filed under Câmara de Lobos because a different settlement was nearer to
it than the city centre. Nothing in the app displayed a region, so nothing ever complained.

That is the failure D-027 was most exposed to. Region has exactly one job — *where should I go
next* — and it can only do it if a region is somewhere you can be in or not in.

**Why municipalities.**

- **The visitor already believes in them.** They are on the road signs, on every tourist map, and
  in how a local answers "where is that?".
- **A boundary is not a heuristic.** Nearest-anything moves when the content changes; a
  municipality does not, so a curator adding a place cannot silently re-file four others.
- **Eleven is the right count for a progress list.** Enough that a region is finishable in a day
  or two, few enough to fit a screen.
- **It answers D-024 for free.** Porto Santo is one of the eleven, and each region carries the
  island it belongs to, which is what the lock gate keys on (T-067a).

**Alternatives considered:**

- *Keep clustering by nearest settlement.* Rejected above; it produced the `madeira` bin.
- *Freguesias* (parishes, `admin_level=8`). Fifty-odd of them. A denominator of 54 regions with
  one or two places each is the demoralising-progress failure D-002 exists to prevent, at a
  second scale.
- *Hand-drawn tourist areas* — "the north coast", "the east". Better names, and they are what a
  guidebook uses. Rejected for v1 because they are **editorial**: someone has to draw them,
  defend the line, and redraw it when the content moves. If the project lead wants them, the same
  file format takes them and nothing downstream changes.
- *No regions at all.* Defensible — D-058 made the passport show every place, which answers "where
  next" in its own way — but it leaves the map screen with nothing to say and throws away the one
  thing that makes a 60 km island feel finishable.

**Consequences.**

- `content/regions.json` ships (~108 kB, boundaries included) and `regionCatalogue.ts` reads the
  **names** out of it. The geometry is not parsed by the app; it is there for T-067a and for
  anything that eventually draws a region.
- The place card names the municipality, on its own line under the place's name — measured into
  that position rather than chosen (see the T-067 note).
- `validate-content.mjs` now fails on a place filed under the wrong region, and warns when a place
  sits **out to sea** — which found two: Cabo Girão is 525 m offshore and the Rocha do Navio
  reserve 1.4 km, so neither stamp could have been earned by standing at the place. Both were
  corrected the same day on the project lead's instruction, to the coordinates OSM gives for the
  places a visitor stands. The check is what will catch the next one.

**When this reverses.** If the project lead wants the guidebook's regions rather than the
council's. The tool would then read a hand-drawn GeoJSON instead of Overpass, and everything
downstream — ids, names, the assignment, the card — stays as it is.

---

## D-062 — v1 ships region progress computed and unshown

**Status:** Accepted — chosen by the project lead 2026-08-16, offered as one of three options.

**Decision:** `byRegion` is computed, correct and **rendered nowhere in v1**. D-027 gave region
progress the map screen and the *"where should I go next"* job; that half is deferred, not
cancelled.

**Reasoning.** Two things changed after D-027 was written:

- **D-058 answers the same question better.** The passport now shows *every* curated place,
  collected or not, so the uncollected ones are already the recommendation — which is exactly what
  D-002 said they would be. A region list would be a second, coarser answer to a question that has
  a good one.
- **The map screen's restraint is the product.** Design brief §3 allows three controls, and the
  competitor teardown in §6.3 is a screen losing its top third to stacked banners. Region progress
  would be the fourth thing, and T-112 exists to stop precisely that accumulation.

**Alternatives considered:**

- *One line on the map screen* — "Machico — 3 of 9", the region you have started but not
  finished. This is D-027 fulfilled literally, and `suggestNextRegion` already computes it. It
  costs the screen's fourth element, and nothing in the product is asking for it yet.
- *A row in the passport.* Rejected: it reverses D-027, which moved region off the passport so the
  passport only collects.

**Consequences, and the honest one first.**

⚠ **This leaves a number with no reader, which is a documented way for this project to be
wrong.** T-067 found 46 of 80 places filed under the wrong region, undetected for three weeks,
*because* `byRegion` was computed and displayed nowhere. The mitigation is that region assignment
is now derived by tool and checked by `validate-content.mjs` on every run, so correctness no
longer depends on somebody looking at a screen. The field's own comment says all of this, so the
next reader does not mistake it for a tested surface.

- `regionId` is still user-visible in one place: the municipality on a place card (T-067).
- The rows stay computed because the denominator rule (D-024) walks the same list, and because
  T-067a needs them.

**When this reverses.** If field use shows the passport is not answering "where next" — T-065, or
anyone using the app on a real trip.

---

## D-063 — The souvenir returns to v1. Still image first, video as research-then-spike

**Status:** Accepted — the project lead reopened it 2026-08-16. **Supersedes D-051 in part**: the
scope decision is reversed, the risks D-051 named are not.

⚠ **AMENDED AGAIN, 2026-08-16: started now.** The project lead: *"you can start it now."* The
sequencing argument below stands for the **video** — it needs the phone, and the soak tests come
first — but the **shareable still needs nothing**, so it is being built. First piece landed the
same day: `shareCard.ts`, the card as a layout plus an SVG renderer, drawn from the same cleaned
strokes the map draws.

⚠ **Previously amended: it is in scope, and it is LAST.** The project lead: *"leave it to end as
it's not a thing which is big on the priority list. We still need stronger foundations before
focusing on that."* Nothing below changes except when it happens — **do not start any part of this,
including the shareable still, while a foundation item is open.** The foundations they mean are the
ones the app is judged on before anybody shares anything: the recorder surviving a night, the
battery figure, the drawn trace being accurate, and the content being worth collecting. A souvenir
of an app that loses your afternoon is worse than no souvenir.

**Decision:** Phase 5's souvenir is back in v1, in three pieces with different levels of
commitment:

1. **A shareable still (T-105d, T-107, T-108) — committed, and first.** The trace, the number and
   the stamps earned, rendered to an image, plus the share sheet. No native code, no new
   dependency, both platforms, judgeable in the workbench.
2. **The video on Android (T-105c → T-105b) — a spike, not a promise.** The composition already
   exists and is tested (T-105a, D-042); only the encoder is missing. **What turns this into a
   commitment is one five-second MP4 written on a real device**, and nothing before that.
3. **The video on iOS — deferred by hardware, not by choice.** It needs a Mac to build at all.

**Why D-051 cut it, and what actually changed.** The recorded reasons were a native encoding
dependency and *"cannot be verified at all without a device this project does not have"*. The
project lead has since given the fuller reason: the app was struggling to reach an MVP at the
time, and the video was a second front. Three things are different now:

- **The MVP exists and runs on a device.** Record → stamps → trace → passport → card → trip end,
  verified on the emulator, most recently 2026-08-16.
- **A physical Android is being obtained**, which removes "cannot be verified at all" for the
  Android half.
- **The expensive half was already built.** T-105a's storyboard — what appears when, paced by
  movement — is written, pure and tested. What was cut was the encoder alone.

**Sequencing, which is the part most likely to be got wrong.** When the phone arrives, the video
must not be first. Battery over a real day (T-054) and surviving a night (T-051) are **v1
blockers** and take days of mostly unattended elapsed time; the video is a v1 *feature*. An app
that dies overnight has no trip to make a film of. Run the soak, build the still export while it
runs, spike the encoder after.

**Alternatives considered:**

- *Leave it in v2 and ship v1 silent.* This is D-051, and its own text says the cost plainly:
  nobody finds the app. Rejected now that the MVP is not at risk.
- *Commit to the video outright.* Rejected: the encoder is the one item in the project with no
  proven path, and a promise made before the spike is a promise made on nothing.
- *Still image only, video stays cut.* Tempting, and it may still be where this lands — but the
  storyboard is already written, and the spike is a day or two once hardware exists.

**What would reverse it again.** The spike failing, or the encoder needing a dependency whose
network behaviour cannot be audited (D-043) — "no data leaves the device" (D-001, CONTEXT §4.8) is
worth more than a video.

---

## D-064 — The canvas is greatest hits, not coverage. And the curator drafts, the project lead vetoes

**Status:** Accepted — decided by the project lead 2026-08-16, from three options.

**Two decisions, recorded together because the second only makes sense given the first.**

### 1. What the collection is *of*

**Only places worth going to.** A stamp must always mean something, which is D-002's premise, and
since D-058 the passport shows every place from day one — so **every entry is also a
recommendation made to a stranger on their holiday**. A place included to fill a gap is bad
advice, displayed.

**The cost, accepted deliberately: thin regions stay thin.** The north and west hold most of the
good-but-not-great places, so some municipalities will finish with three or four entries while
Funchal has a dozen. **Do not add a mediocre place to make a municipality finishable** — that is
exactly the dilution D-002 exists to prevent, and D-062 has already decided that region progress
is not shown in v1, so an uneven region list is not even visible to the user.

**Rejected:**

- *A complete map* — every municipality finishable. Better for the "where next" job, worse for
  every stamp's meaning, and the job it serves is not shown in v1 anyway.
- *A ladder of effort* — trivial places alongside hard ones for progression. Real merit: it makes
  the first stamp cheap and the last one earned. Rejected because entries that exist to be easy
  are entries that exist for the mechanic rather than for the visitor, and the categories already
  provide the ladder — a viewpoint you drive to next to a levada you walk for four hours.

### 2. Who does the selecting

**Draft-and-veto.** The assistant produces a **defended list — one line per place saying why it
earns a stamp, with the uncertain ones flagged** — and the project lead deletes down it. This
supersedes the standing rule in CLAUDE.md that selection is never the assistant's to offer.

**Why the rule changed.** It existed because selection is the one thing a global competitor cannot
buy (CONTEXT §5a) and because a machine ranking prominence produces a list nobody would defend.
Neither is untrue. What changed is the arithmetic of effort: selecting from ~200 candidates is a
weekend of the project lead's judgement; **vetoing a defended list is an hour**, and the veto
retains every decision that matters. The rule was protecting the quality of the outcome, and
draft-and-veto protects it better than a list nobody has time to finish.

⚠ **The draft must be defensible, not confident.** A one-line reason per place, evidence where
evidence exists — a Wikipedia entry, an official PR route number, a heritage listing, an
elevation — and an explicit flag on anything the assistant is guessing about. **A quietly
confident list is worse than no list**, because it invites approval rather than judgement.

**When this reverses.** If the first draft comes back mostly deleted, the assistant's judgement is
not good enough to draft and the arrangement returns to prepare-and-select.

---

## D-065 — Two ways to earn every stamp, and a levada is credited by how much of it you walked

**Status:** Provisional — proposed 2026-08-16 after the project lead raised it: *"doing such a
levada and it not counting can be a bit frustrating… skipping just a bit of the levada path and it
not counting can also be frustrating. We need some flexibility."*

**Decision:** Every award now has **two independent detectors**, and levadas get a rule that does
not depend on endpoints at all.

| | Primary | Redundant |
|---|---|---|
| Any place | OS geofence crossing + dwell + pace (`stampRules`) | The raw trace shows you inside the circle, same dwell, same pace (`arrivalFromTrace`) |
| A levada | Both endpoint geofences (D-009) | **How much of the drawn course you walked** (`levadaCoverage`) |

### Why one detector was not enough

Everything the user earns rests on the operating system delivering a geofence callback. That is
the right primary mechanism — nearly free, works with the app shut (D-005) — and it is a **single
point of failure for the entire reward**. Android drops callbacks under battery saver and in Doze;
an OEM process killer does it deliberately (T-053, unrun); under laurel canopy the OS may never be
confident enough to declare a crossing; the working set is a *window* (D-033), so a place can be
entered before it is registered. And T-145 is the case that already happened: **nothing registered
any geofence at all for months, and 399 tests said nothing.**

In every one of those the raw trace still holds the fixes, because the recorder is the thing that
never stops writing (D-010). Asking it costs one query — already needed for coverage — and turns
one mechanism into two that fail differently.

⚠ **A second detector, not a second standard.** Dwell and pace are `stampRules`'s own constants.
What the trace route adds is tolerance for a fix that *admits imprecision*: a ±40 m fix on the
boundary of a 200 m circle is evidence of being inside it, and refusing that refuses the honest
fixes — which under canopy are the only ones there are.

### Why a levada is credited by coverage

The two-endpoint rule is correct and brittle. It fails on the ordinary case, not the exotic one:

- **Out-and-back is how most levadas are walked.** Park at Rabaçal, walk to the 25 Fontes, return
  the way you came. There is no second trailhead in that day, so the stamp cannot be earned.
- **The endpoints are guesses.** They are where OSM stopped drawing (`build-levadas.mjs` says so).
  `tools/levada-ends.mjs` improves them from parking, guideposts and bus stops, and **cannot make
  them right from a laptop** — for four of the fifteen there is no access evidence at either end.
- **People skip sections** — a closure, a shuttle, a stretch walked on the road.

So: measure how much of the drawn course had a walking-pace fix beside it. Credited at **60% of
the course, or 3 km of it, whichever comes first**.

⚠ **The 3 km rule is what makes a long levada earnable at all.** Levada do Norte is 40 km of drawn
ways and Levada dos Tornos 36 km; nobody walks either end to end, so a fraction gate alone would
have made those two stamps unearnable — the same failure this decision exists to fix, in a
different disguise.

⚠ **This is not map matching and does not reopen D-032.** Matching asks *which of ten thousand
roads is this fix on*. This asks *how far is this fix from one known line* — the line already
shipped to draw the course (D-055). Two hundred points, not a graph.

### What still refuses

- **A road beside the levada.** Pace is derived from covered distance over elapsed time, so a car
  covering 3 km of corridor in four minutes is refused for being too fast — and on this island the
  road above the channel is the normal case, not an exotic one.
- **Standing still.** A segment counts once however many fixes are beside it, so an hour in one
  spot covers no more ground than walking past.
- **A fix too vague to place.** Past 150 m of claimed accuracy it is not evidence of being
  anywhere.

### The third outcome: ask

Between "walked it" and "was never there" is real evidence of a real walk — 30% of the course, or
1.5 km. That is recorded as `awaitingConfirmation`, and **the user should be asked**, with the
evidence attached: *"the trace shows 2.1 km along the Levada do Furado — did you walk it?"*

⚠ **A confirmation, never a claim.** The user completes a record the app already half-holds. An
unconditional "mark as collected" would make every stamp meaningless, which is the one thing D-002
cannot afford.

⚠ ~~Nothing shows it to anybody yet (T-149)~~ — **closed the same day.** The passport asks, under
the hero and above the rows, and remembers a refusal so it never asks twice. The rules it is built
on are in T-149's note; the one worth repeating here is that **the question can only ever be raised
by evidence the recorder gathered** — there is no "mark as collected" button in this app, and if
there were, the stamps would stop meaning anything.

**Alternatives considered:**

- *Loosen the endpoint radii.* Cheapest, and wrong: a bigger circle at the trailhead is more
  generous to somebody who parked and turned round, and no more generous to the walk itself.
- *Waypoints along the levada instead of two endpoints.* Better in principle, unaffordable in
  practice — the OS geofence budget is ~100 and the working set is already a window (D-033).
- *Count any fix on the course.* Rejected: that credits a levada for driving over the bridge it
  passes under.
- *Ask the user whenever the evidence is partial.* Rejected as the primary rule. A prompt is a
  cost; the app should decide when it can, and ask only when it genuinely cannot.

**When this reverses or retunes.** Every threshold here is a guess (T-131 retunes them against
real trips, which works because each award stores what it was judged on). The corridor is the
number most likely to be wrong, and the first real walk under canopy will say so.

---

## D-066 — The drawn trace is cleaned before it is drawn, and cleaning never moves a point

**Status:** Provisional — proposed 2026-08-16, after the project lead asked for *"the accuracy and
reliability of the highlighted path of where you've been shown on the map"*.

**Decision:** Between the raw fixes and the line the map draws there is now a cleanup pass
(`traceCleanup.ts`) that removes three things, and **the one rule it obeys is that every point
which survives is a position the device actually reported.** Nothing is averaged, snapped,
interpolated or invented.

1. **Outliers** — a fix nowhere near where the surrounding fixes say the path was, which could not
   have been reached and left in the time available.
2. **Standing still** — a cluster inside 25 m lasting two minutes becomes *one of its own fixes*
   (the one with the best reported accuracy), instead of a scribble the size of a building.
3. **Redundant vertices** — Douglas-Peucker at 16 m, which removes points and moves none.

### Why removing is allowed and moving is not

A smoothed line claims the user was somewhere no instrument ever said they were. A line made only
of real fixes can be *approximate* — and visibly so, which is the honest state — but it is never
**confidently wrong**. That is also the argument against the obvious alternative:

⚠ **No snapping to roads or paths.** That is map matching, cut from v1 by D-032, and the reason is
not only its cost: a trace snapped to the wrong path looks exactly as certain as one snapped to
the right path. The wobble is a form of honesty.

### What it is worth, measured

`node tools/preview-trace.mjs` walks a real route file, models a plausible GPS over it, runs the
**app's own module** on the result, and measures the drawn line against the path that was walked:

| | drawn length | mean off the path | worst |
|---|---|---|---|
| Recorded (2.23 km walk) | 4.49 km | 13.9 m | 151 m |
| Cleaned | 2.55 km | 6.3 m | 20 m |

**Noise roughly doubles the apparent distance walked**, and cleanup gives most of it back. The
worst excursion falls from 151 m to 20 m, which is the spike a user recognises as false.

⚠ **The noise is modelled, not measured.** `tools/fixtures/` is empty until T-018. This proves the
rules do what they claim against the noise they were designed for, and says nothing about the
noise Madeira actually produces.

### The tolerance, and why not more

The sweep (`--sweep`) walks the simplification tolerance from 8 m to 40 m. **Accuracy barely
moves** — mean deviation stays between 5 and 8 m throughout — while the drawn length falls to the
true length and the vertex count collapses. So the number buys tidiness, not correctness.

At 12 m the line still visibly zigzags; at 20 m it tracks the path cleanly. **16 m is the
compromise, and the reason not to take 20 m is that the sweep cannot see what it would cost**: the
ground truth is straight lines between waypoints, which is the exact shape that flatters a large
tolerance. What is at risk is a real switchback, and Madeira's paths are made of them.

### Two bugs found while building it, both by tests

- **Bad fixes arrive in bursts.** The obvious rule — compare a fix to its neighbours — lets two
  wild fixes in a row vouch for each other, and *also* deletes an honest fix sitting next to a
  spike. Both are the common case under canopy. The rule is now a **vote**: the median of the four
  fixes either side says where the path was, and a median survives a minority of liars.
- **A neighbourhood cannot cross a silence.** Cleaning the whole trace before cutting it into
  strokes let the fixes voting on a point sit 15 km away on the other side of a 45-minute gap, and
  the last fix before dinner was deleted as an outlier from a place it had nothing to do with.
  Cleaning now runs per stroke.

### Consequences

- `splitIntoSegments` stays **raw** and `drawableSegments` is the cleaned one. The souvenir
  composition (T-105a) paces its animation by the timestamps of every fix, and folding cleanup
  into the shared function coarsened that until a stamp cue landed at the very start of the draw.
  Its own tests caught it.
- Crediting is untouched: `levadaCoverage` and `arrivalFromTrace` read the raw rows, because a
  stamp should be judged on everything recorded, not on what was worth drawing.
- **The project can now look at geometry without a device.** `tools/lib/png.mjs` is a minimal PNG
  writer — there was no image library and no displayed browser, so a line's shape could only be
  judged on a phone. It is the same argument as the stamps' second renderer.

**When this reverses or retunes.** T-018's real traces, which is also when the thresholds stop
being guesses. If a real levada walk comes back with its switchbacks flattened, the tolerance is
the first number to drop.

---

## D-067 — The accuracy cut is a preference, not a veto

**Status:** Provisional — 2026-08-16, extending D-066.

**Decision:** `MAX_DRAWN_ACCURACY_M` (120 m) no longer decides alone whether a fix is drawn. Within
each two-minute window, poor fixes are dropped **only when a better fix covers the same minutes**;
where every fix is poor, the least bad one is drawn. `NEVER_DRAWN_ACCURACY_M` (500 m) is the
absolute veto.

**Why.** The flat cut has a failure mode this project cares about more than tidiness: under laurel
canopy *every* fix can be worse than 120 m, so the whole stretch drew **nothing**. A levada walk
that appears as a hole in the trace is exactly what D-009's generosity rule exists to prevent — the
walk must still appear — and it fails silently, since a missing line looks like a recorder that was
off rather than a filter that was strict.

**What was rejected.** *Raising the cut* — that draws junk everywhere to fix a problem that only
occurs where there is nothing better. *Dropping the cut entirely* — a 300 m fix beside a 15 m one is
never worth drawing.

**And one rule was written and then removed.** A break for silences under the gap threshold that
still covered more than a kilometre: twenty quiet minutes between Funchal and Santana draw as a
straight stroke across mountains the user never crossed. Two existing tests say the opposite on
purpose — both ends of such a bridge are observed and only its *shape* is unknown, so deleting it
deletes real movement (D-032 keeps the raw record). **The alternative worth putting to the project
lead is a dashed stroke**: honest about the shape, without denying the journey. That is a design
change rather than a threshold, so it is recorded here and not taken.

---

## D-068 — A levada is credited by time as well as by distance, because you cannot always finish one

**Status:** Provisional — 2026-08-16, from the first field observation this project has
(`docs/field-notes.md`, PR18 Levada do Rei).

**Decision:** A levada is credited when **45 minutes** were spent on its corridor at walking pace,
having covered at least **800 m** of it — in addition to D-065's existing distance rules (60% of
the course, or 3 km of it, or both endpoints).

**Why the distance rules alone were wrong.** They measure a walk against the *mapped course*, and
the project lead's walk showed two ways that fails:

- **A levada has no finish line.** The drawn course is however much channel OSM has mapped; some
  run on for tens of kilometres. Turning back at a waterfall is a complete walk, and measuring it
  against 30 km of channel measures it against nothing. *"That's not fair"* — and it is not.
- **Most levadas are walked twice.** Out to a point, back to the car. Coverage counts a metre of
  course once however often you pass it, so a two-hour there-and-back scores 50% and was refused
  by a 60% bar.

Time is what both cases have in common: the walk took as long as a levada walk takes.

**The distance floor is what stops it being a free stamp.** Without it, an hour over lunch at a
restaurant beside the channel earns the levada. 800 m of covered course means somebody went
somewhere.

**⚠ It is deliberately generous, and that is an instruction rather than an accident.** The project
lead: *"I prefer to mistakenly give the levada stamp than doing the levada and not earning it."*
That is D-009's bias — *be generous filling in gaps between things you are certain about* — stated
by the person whose app it is. It will credit some walks that were not really levada walks. The
alternative failure is somebody walking four hours and being told nothing happened, which is the
one that loses a user.

**Alternatives considered:**

- *Lower the fraction to 30%.* Helps the there-and-back case, does nothing for a 30 km channel,
  and makes a short levada trivially earnable.
- *Per-levada typical durations in the content pack.* Better, and it needs data nobody has — which
  is what OD-11 is about. The single 45-minute figure is the version that can ship today.
- *Ask the user every time.* T-149's prompt already exists for the band below this. Making it the
  primary path turns a reward into a form.

**When this retunes.** The first recorded walks. Every award stores what it was judged on (T-072),
so the threshold can be argued from real trips rather than from another guess.

---

## D-069 — A walk the user sends, never a walk the app collects

**Status:** Provisional — 2026-08-16, answering OD-11 after the project lead asked for a way to
collect data from users rather than walking all eleven levadas themselves.

**Decision:** Settings gains **Send a walk**. It writes one file — the **masked** trace, every
stamp decision with the reason and numbers it turned on, and the thresholds in force — and hands it
to the ordinary share sheet. **The app never transmits anything.** There is no endpoint, no
account, no install id, no background upload.

**Why this shape and not telemetry.** Every threshold in this project is a guess, and only real
walks can settle them. But *nothing collected* is the store declaration (T-120, T-122), the thing
WalkMe cannot copy (`docs/competitors.md`), and the reason D-031 reaffirmed no backend. An
analytics SDK would make the declaration false and hand a third party the precise location of
everybody's holiday.

So the only acceptable shape is the one D-001 already allows: **the trip never leaves the phone
unless the user sends it.** This is the user sending it, deliberately, one walk at a time, through
the same share sheet the souvenir uses (T-108).

**What is in it, and what is deliberately not.**

- The masked fixes — through `exportTrace.ts`, the single door (D-016, D-040) — so a donated walk
  cannot reveal where somebody slept even if this feature forgot to think about it.
- Every decision the app made, **including refusals**. A refusal is the more valuable half: it is
  the case where somebody walked a levada and the app said nothing.
- The thresholds, so a report from an old build is still readable years later.
- ⚠ **No identifier of any kind.** No install id, no device model, no locale, nothing linking two
  reports from one phone. That costs real analytical power — ten walks from one walker are
  indistinguishable from ten walkers — and it is the right trade. A test asserts the payload's
  exact key list, so a helpful new field fails CI rather than a promise.

**The consent sentence lives beside the payload**, in `walkReport.ts`, not in the screen: a
sentence in a screen file drifts from what the file actually contains the first time somebody adds
a field.

**Alternatives considered:**

- *A receive-only endpoint*, so it is one tap rather than five. Genuinely better for volume and it
  is where "no backend" starts to bend. Deferred rather than rejected — if donations arrive and the
  friction is what limits them, this is the next step, and it needs the store answers revisited.
- *Automatic anonymous telemetry.* Rejected: it is the thing this app is against, and no wording of
  a consent screen makes background collection into user-initiated sending.
- *Ask at trip end.* Rejected for now — the reveal (D-012) is the best moment in the product and
  putting a request for data in it would spend that moment on the developer's problem.

**Its weakness, stated plainly.** It needs somebody to bother. With no prompt and no reward, most
users will never open Settings and press it. That is the price of the position, and it is why the
recommendation in OD-11 was this *first* rather than this *only*.

---

## D-070 — The map shows the places you earned, and nothing else. Chrome follows the map.

**Status:** Provisional · **Date:** 2026-08-17 · **Tasks:** T-152, T-153, T-112

⚠ **Amended 2026-09-23 by D-085:** the map also shows the places still to collect, as faint marks, with the nearest called out. *"Nothing else"* no longer holds.

⚠ **Amended again 2026-10-04 (`594d6a9`), recorded 2026-10-09 (review F9): the home map draws no
place at all.** The project lead asked for the collected-place circles to go after seeing them on the
P30; with them went the tap that opened a place's card. The map shows the lit roads only; a place
is reached from the passport (*Ver no mapa*), and the stamp button shows the latest one. Whether
the home should point to a place to go next is decision L4, still open.

⚠ **Amended 2026-10-31 (the lead's answer to Q1 of `docs/archive/fix-plan-2026-10-30.md`, option c;
T-303):** the island view still draws no place, but **once zoomed in to a town (zoom 13, hidden
again below 12.5) every place has a faint pin**, the same for collected and not, and a tap opens
its card as *Ver no mapa* does. The place on show keeps the gold pin (N12). The zoom is a
reasoned starting point, not a measurement; **the lead kept it on 31 Oct after using it on the P30** (*"I'm liking the current version of the pins appearances"*).

### The problem, found by looking rather than by testing

The primary screen said `1 / 60` in its hero and **marked nothing on the map**. Worse, Google's
own POI layer *was* drawing the collected place — Forte de São Tiago — identically to five places
the user had never visited. The app's only achievement was indistinguishable from basemap clutter,
on the screen whose entire purpose is showing what you have done.

Separately, the app's chrome is a **dark-only palette** (`theme.ts`), and the map is the one
surface whose brightness the user chooses. On the light map the settings control drew as a solid
near-black disc — the heaviest object on a pale map, and the one control design brief §3.2 wants
quietest. Its 15.36:1 contrast had been read as a pass when it was the symptom.

### The decision

1. **Google's POI pins come off both map styles.** Visibility rules only, no colour changes, so
   Google keeps drawing the cartography D-057 chose them for. A test fails the build on any
   `color` styler.
2. **Collected places are marked; nothing else is.** Tappable, opening the same card the passport
   opens (D-052).
3. **Map chrome inverts with the map.** White control and dark glyph on the light map, dark control
   and light glyph on the dark one — plus the status bar's own icons, which is the part that was
   missed first time and made a white clock sit on a white scrim.

### What was rejected, and why

- **Marking all 60 places.** This is the layer the project lead deleted by name in D-052 revised
  (*"I would like to delete them"*), and that was right: sixty dots compete with the one line D-032
  makes the entire visual product. Only *earned* places are drawn — 1 to 20, not 60 — which is a
  reward rather than a directory. The passport keeps the "where next" job D-058 gave it.
- **Markers with a custom icon.** `expo-maps` types `icon` as `SharedRefType<'image'>`, which in
  practice means `expo-image` — a dependency this app does not carry and would have to audit for
  network behaviour (D-043) on an app whose whole claim is that nothing leaves the device. Without
  an icon a marker is Google's default red pin: louder than the trace, and visibly another app's
  furniture. Circles take our own colours, so the mark is ours.
- **Inventing a marker colour.** `placeStyle.ts` already carried a designed, contrast-measured
  `collected` state, written for MapLibre's point-sized circles and never wired to anything. The
  work was the unit bridge — `expo-maps` circles take ground metres — not the design.
- **A border on the light chrome.** White on Google's light land is ~1.06:1, so the control needs
  separating from the map. An outline is what §3.2 already removed once for looking like an Android
  control; elevation is what floating map controls use on both platforms. ⚠ A shadow's contrast
  cannot be measured, so T-065 outdoors is the only judge of whether it is findable in sunlight.

### What is deliberately not done

The **native dark map on the latest renderer** still draws Google's POIs. Layering the rules over
`colorScheme: DARK` ought to work and cannot be verified on an emulator that only ever loads
LEGACY (T-147). Guessing there risks the silent failure that trap is about — a user asks for dark
and quietly gets light. **T-154**, and it needs the phone.

---

## D-071 — The map is the product. The stamp system is not the top priority.

**Status:** Provisional — **stated by the project lead 2026-08-17 and recorded for confirmation**

### What they said

> *"How's the main page (which is the most important) the map with the highlighted path you've been
> through. Also, if the UI is good. The stamp even though is important is not on top of the priority
> list. WalkNYC is pretty successful and hasn't even developed their badge system."*

### Why this needs writing down rather than just acting on

It sits in tension with three **Accepted** decisions: D-002 (stamps are the score, not coverage),
D-003 (passport stamps as the reward metaphor) and D-049 (the ~60-place denominator stays). Those
are not overturned — the project lead was explicit that stamps are *still important* — so this is a
**sequencing** decision, not a scope cut, which is a much cheaper thing to change and a much easier
thing to reverse.

**What it changes in practice:** polish, review effort and any remaining v1 budget go to the map
screen and the trace before they go to the stamp system. T-152/T-153 are the first work done under
it.

**What it does not change:** the hero number stays stamps (D-002), the passport stays the way into a
place (D-052/D-058), and nothing in the crediting rules is relaxed.

⚠ **Marked Provisional rather than Accepted deliberately** (CONTEXT §9): a decision that quietly
reorders three Accepted ones should be confirmed in as many words, not inferred from one remark.

### D-070 amended, 2026-08-17 — the POI decision is one switch, and it is not settled

The project lead, on seeing it: *"Hiding google POI's might not be definitive. I'm still
considering it. I feel hiding it lowers the google OEM feel."* Followed by the part that **is**
settled: *"Just make sure light and dark mode are the same, that's really important."*

Both are right, and the second exposed a real defect in the first implementation. Hiding POIs
began as a light-map fix; the authored night style had hidden them for months; and **Google's own
dark map on the latest renderer kept drawing them.** Three paths, three answers — so the same trip
looked like a different product depending on a setting and a device's renderer.

**What changed:**

- `HIDE_GOOGLE_POIS` is a **single boolean** in `mapClutter.ts`. Flipping it restores Google's POI
  pins on every path at once. The OEM-feel question stays open at the cost of one line.
- All three style paths compose the same rules, and `darkMode.test.ts` fails the build if what they
  hide diverges — with **one named exception**, `road/geometry.stroke`, a casing that only matters
  on a dark ground.
- Two things were deliberately put *outside* the switch, because they are palette and content
  findings rather than preferences: the **road shields** (measured as the brightest thing on the
  night map after the trace) and **administrative boundaries** (they mean nothing to a visitor and
  read as routes). ⚠ The boundary rule had been the dark map's private opinion; the parity test is
  what caught that it should have applied to the light map all along.

**Still unverified, and it needs the phone (T-154):** Google's native dark map now receives a style
JSON. The rules change no colour, so `colorScheme: DARK` should still decide the palette — but the
emulator only ever loads the LEGACY renderer, so that exact combination cannot be reached here.

---

## D-072 — Paid up front, one price, no in-app purchases. Android first.

**Status:** Provisional — needs the project lead's confirmation · **Date:** 2026-08-17 ·
**Resolves:** OD-4 · **Full research:** [`docs/archive/monetization-options.md`](archive/monetization-options.md)

### The goal it is answering

The project lead, in their words: *"I don't expect to bring huge revenue from this. I'm just looking
forward to break even and finally see some online money."* And: *"think like a premium app."*

### The finding that decides it

**Break-even is $25.** Google Play charges $25 once and nothing annually; the Maps SDK's mobile
display tier is free and unlimited; there are no servers (D-001). Apple's $99/yr applies only if
iOS ships, and this project has no Mac. At €4.99 net of Play's 15% (10% service + 5% billing in the
EEA since 30 June 2026), that is **six sales — ever.**

⚠ **So no model on the list is meaningfully better at the stated goal.** Pricing is therefore a
decision about *what the app is*, not about revenue, and the tie-breakers become dignity and risk.

### The decision

**Paid up front, €4.99, Android first, no IAP of any kind in v1.** Free promo codes for testers and
partners.

### Why, in order of weight

1. **It is the only option that keeps the central claim literally true.** A paid app is bought in
   the store, outside our binary: no billing library, no receipt validation, **no network call
   added**. T-117b and T-127 — *verify zero outbound requests* — stay verifiable. Every IAP model
   spends some of the one asset the competitor cannot copy.
2. **It cannot be cruel.** The rule that follows from D-009 is *never withhold a trip the user has
   already recorded*. Paid-up-front satisfies it by construction rather than by careful design.
3. **It attacks the incumbent where it is weakest.** WalkMe is free with a $7.99 / $14.99 / $49.99
   ladder. "One price, everything included, nothing collected" sells itself against that.
4. **It is the least code**, and this project has not completed a single real trip yet.

### What was rejected, and why

- **Free + one unlock (the credible alternative).** Best-evidenced converter — hard paywalls median
  12.1% download-to-paid vs 2.2% freemium, with near-identical one-year retention. ⚠ But that
  evidence compares *in-app paywall styles*, not paid-vs-free listings, so it is weaker for this
  choice than it first looks. Cost: billing libraries, their network calls, the privacy rewording,
  paywall UI and a restore flow. If it is ever chosen, the boundary must be **geographic** (one
  municipality free), never temporal — you must be able to use it on a real walk before paying.
- **Free app, paid souvenir.** Charges at the moment of maximum value, and taxes the only growth
  mechanism the project has: D-013 makes the souvenir *the distribution strategy*. Throttling the
  engine to sell fuel. Revisit only if T-136 shows the souvenir does not drive installs.
- **Tip jar.** Explicitly allowed by Apple, and would plausibly cover the $25 — but a well-made
  object does not ask for change, and it drags in the billing library for the least revenue here.
- **Printed poster (the original OD-4 idea).** ⚠ The research strengthened D-014 rather than
  softening it: print-on-demand base cost is ~$11–16 for a large print before shipping, and selling
  an object makes **us** merchant of record — VAT registration, EU 14-day withdrawal rights,
  shipping, damage, returns — all of which the app stores currently do for free. It is a business,
  not a feature, and the only option here that can lose money.
- **Ads.** Permanently ruled out; they would destroy the position D-001 and D-031 protect.

### The known cost of this decision

⚠ **Neither store offers a trial for a paid app.** OD-10 already names discovery as the largest open
problem, and a price makes a hard problem harder. The mitigation is **promo codes**, which both
stores issue free — turning the weakness into a partner's giveaway (OD-10 option B).

⚠ **The price is the soft part.** A premium instinct says €6.99–€7.99. The argument against is not
revenue: this app's scarcest resource is **real trips recorded**, and every euro of price costs
installs the project needs more than it needs money. Revisit after T-134's ten real trips.

### What is deliberately not decided

Anything about IAP, the video souvenir's price, or the poster. All three depend on facts that do not
exist yet — whether the souvenir drives installs (T-136), what the encoder costs (T-105c), and
whether anybody completes a trip at all.

### D-072 revised, 2026-08-17 — free on Play, and the reason is the store's own rule

**The recommendation above is withdrawn before it was ever confirmed.** Replaced by: **ship v1 free
on Google Play with no in-app purchases at all**, and make the first paid thing the souvenir *video*,
which does not exist yet and therefore takes nothing away.

#### The fact that decides it, quoted from Google

> *"Once your app has been offered for free, the app can't be changed to paid."*
> *"You can change your app from paid to free."*
> — [Play Console Help](https://support.google.com/googleplay/android-developer/answer/6334373)

⚠ **So the reversibility runs opposite to the intuition.** "Start free, charge when it is good" is the
one path Play forbids; paid is the *reversible* choice and free is the permanent one. Apple allows
both directions, which is why paid can be *tested* there later.

#### Why free still wins, despite that foreclosure

The project lead supplied two facts that outweigh it:

1. **Installs are the binding constraint, not money.** They can absorb the €25 and they need *proof*
   before spending €99 on iOS. Proof means installs, D1/D7 retention and Android Vitals — and a paid
   launch into a 97%-free store, with no marketing, may produce **none of them**. A model that yields
   neither revenue nor data is worse than one that yields data now and revenue later.
2. **Marketing skill is limited, by their own account.** Paid-up-front is exactly the model that
   *requires* marketing, because it forfeits the organic channel. Recommending it would have been
   recommending a plan that depends on the one thing they said they do not have.

⚠ **And the discovery signal is not about money at all.** Play folds **Android Vitals** and
**uninstall rate** directly into ranking. This app has never run on real hardware. The free launch is
how the OEM-survival and battery evidence (T-053, T-054) arrives — **from the store's own dashboards,
collecting nothing ourselves.**

#### What this costs, stated plainly

- **Paid-up-front on Android is gone forever.** A real, irreversible loss, accepted because by the
  time proof exists IAP is the flexible route anyway.
- **No revenue in v1.** "Some online money" is deferred, which matches the project lead's own
  ordering — proof first.
- ⚠ **A rug-pull risk that must be designed against.** Adding a paywall to something people already
  use free earns the worst reviews there are. So the first paid thing must be **additive**: the
  souvenir video (T-105b-v2), which does not exist yet. The **free still image keeps doing the
  distribution work D-013 depends on** — which is precisely what made charging for the souvenir wrong
  in the original entry and acceptable now.

#### The sequence

1. **v1 — free, complete, no IAP, Android only.** $25 total. **Still zero billing code**, so
   *"nothing leaves your phone"* stays literally true and T-117b/T-127 stay verifiable.
2. **Read the store's free telemetry** — installs, retention, uninstalls, Vitals per device model.
3. **First money: the souvenir video**, one-time purchase, once it exists.
4. **iOS when Android shows retention** — €99/yr against evidence, not hope.

#### What would reverse this again

If the project lead would rather have €200 and 40 users than 2,000 users and €0, the original
paid-up-front entry is the better plan. This turns on their stated ordering, not on arithmetic.

### D-072 FINAL — **Accepted 2026-08-17** by the project lead, after a long debate

⚠ **Superseded in part by D-089, 2026-09-25:** five stamps free instead of ten, and **€5.99**
instead of €4.99. The first-levada guarantee, the ungated recorder and awards, and free on Play all
stand.

> **Free on Google Play. The trace and the recorder are free forever. The first levada is free.
> Ten stamps free. Then €4.99 unlocks the rest, and every stamp already earned stays earned.**

The project lead's words on accepting it: *"after a lot of debate I'm happy with the decision. The
only downside is that it may constrain revenue, but I'm okay with that. Conversion might not be the
best."* ⚠ **Recorded because it is the trade being chosen deliberately, not overlooked.**

#### The rules, precisely

1. **Recording is never gated.** The recorder, the trace, the map filling in, the souvenir still
   image — free forever, for everybody. *Gate the reward, never the recorder.*
2. **Ten stamps free**, any ten, the user's own choice of which.
3. **The first levada stamp is always awarded and shown, in addition to the ten**, whenever it
   happens — even at 10/10. So the free tier is at most **eleven visible stamps, one of which is
   guaranteed to be a levada.**
4. **€4.99** unlocks the remaining places. One purchase, non-consumable, no subscription.
5. **Awards never stop.** Past the paywall the app keeps evaluating and **storing** stamps silently.
   Buying later reveals everything earned in the meantime.

#### Why the first levada is guaranteed (the project lead chose this explicitly)

Sixteen of the sixty places are viewpoints, many of them roadside. **A visitor could collect ten in
a single driving day** — Pico dos Barcelos, Cabo Girão, a few villages — and hit the paywall having
never walked a levada, never seen the trace draw under canopy, never earned a stamp that felt like
work. They would be paying on **pressure rather than delight**, and judging a hiking app they never
hiked with.

The guarantee means **everybody who ever sees a paywall has already had the experience the money is
for.**

#### ⚠⚠ THE IMPLEMENTATION TRAP, and it is the T-145 shape

**Do not gate the geofence set or the award pass. Gate only the display.**

The promise in rule 5 — buy later, get everything — is only true if the app **keeps monitoring all
sixty places and keeps writing awards** while the user is unpaid. An obvious-looking optimisation
("why monitor 60 geofences for a free user who can only see 11?") would **silently break the
retroactive promise**, and nothing would fail: no crash, no test, no error. The user would simply
pay on day six and get less than they were promised, with no way to tell.

That is exactly the shape of **T-145**, where `refreshGeofences` had one caller and 399 passing tests
could not see that no stamp could ever be awarded. Anyone touching `geofenceSelection`,
`stampAwards` or `runAwardPass` for performance reasons must read this paragraph first.

#### The one design question left inside the decision

A free user at the cap may have **earned more than they can see** — say 18, showing 11. Does the app
say so?

- **Saying nothing** is honest but wastes the strongest possible unlock moment.
- **"7 more stamps are waiting"** is true, and it is the moment the sunk-progress argument was built
  for — but repeated, it becomes the nagging the project lead explicitly did not want.

**Leaning:** state it **once, quietly, on the passport**, never as a notification (D-011's cap is
already spent) and never as a repeating banner (design brief §3 and the reference app's failure).
Not settled.

#### What was rejected at the last step, and why

- **A distance cap ("x miles free").** Killed on engineering grounds, not taste: `movementPolicy.ts`
  says *"It never distinguishes walking from driving… Madeira's gradients and Funchal's traffic
  compress driving into walking [speeds]"* — the classification is deferred (T-034a, D-028) and is
  unreliable *here specifically*. So a cap would meter driving too, and a user would burn it on the
  45 km drive to Porto Moniz. Worse, it gates the **recorder**: a wall landing two hours into a
  levada either destroys unrepeatable data or fakes a broken map.
- **Multiple simultaneous limits.** One limit is dignified; three is a maze. A user who cannot tell
  which cap they hit, or how close they were, is frustrated by the *rules*, not the price.
- **The Funchal-only geographic tier.** Measured against the pack: Funchal holds **8 of 60 places
  and zero levadas** — five landmarks, one beach, one viewpoint, one village. It would have given
  away city forts and paywalled the entire reason people come.
- **A time gate.** Recording-continues made it better than a normal trial, but a clock started at
  install punishes the **pre-trip install** OD-10's whole strategy depends on; moving the clock to
  trip start then needs a deadline notification, and **D-011 caps notifications at two per trip**,
  both already spent.
- **Subscriptions.** The audience is a tourist who stays one week and leaves. Near-total month-one
  churn, and the forgot-to-cancel pattern is what earns one-star reviews — as **Komoot is being
  publicly punished for right now**.
- **Paid up front.** ⚠ Still the only option with **zero billing code and zero privacy cost**, and
  the only one Play lets you reverse. Rejected because it forfeits the organic discovery this
  project needs more than it needs early revenue (§12).

#### Consequences to carry forward

⚠ **This puts the stamps back on the critical path, and it is in tension with D-071.** D-071 recorded
the project lead's instruction that *the map is the product and the stamp system is not top
priority*. **All the revenue now rests on the passport being desirable enough to buy.** They spotted
it themselves — *"we'll need then to make the stamps appealing enough to bring more revenue"* — and
parked it. **D-071 should be revisited when that work starts**, because monetising the passport
promotes it whether or not the priority list says so.

⚠ **Open, and deliberately not decided today:** whether the **timelapse video** of your walk sits
behind the same paywall or a separate one. The project lead: *"I'm still considering… I'll decide
that in the future."* It does not exist yet (T-105b-v2), so nothing is blocked.

⚠ **The numbers are guesses.** Ten stamps and €4.99 are in the same class as D-068's 45 minutes: set
by argument, tunable against real trips (T-134), and **not to be defended as if they were measured.**

#### The cost of going free, restated so it is never a surprise

**Google Play forbids free→paid permanently.** *"Once your app has been offered for free, the app
can't be changed to paid."* Charging up front on Android would require a new app with a new package
name. **This decision is one-way on that platform.** Apple allows both directions, so paid-up-front
remains testable on iOS if it ever appeals.

### D-071 reversed, 2026-08-17 — the stamps are a priority again

**The project lead, on being shown the consequence of D-072:** *"Yes, stamps are now a priority."*

D-071 recorded the opposite a few hours earlier — *the map is the product, the stamp system is not
top of the priority list, WalkNYC is successful without a badge system.* That reasoning was sound
**for a free app with no monetisation**. D-072 changed the premise: **the entire revenue model is now
the passport.** Ten stamps free, the first levada free, €4.99 for the rest. If the stamps are not
worth buying, nothing is.

**What stands from D-071:** the map is still the primary screen and still where the product lives.
D-002 was never in doubt, and the map work done under D-071 (T-152, T-153) was right and stays.

**What reverses:** stamp quality moves from *"important, not top of the list"* to **on the critical
path**. T-158 is the work, and it is no longer deferred by default.

⚠ **The lesson worth keeping, because it will recur:** a priority decision made about the *product*
was invalidated within hours by a decision about the *business*. Neither was wrong when made. When a
monetisation boundary moves, the feature it is drawn around inherits its importance — so **check
D-071-class priorities whenever D-072-class boundaries change.**

---

## D-073 — Marketing is ASO on one free listing. Rank honestly, and never claim offline.

**Status:** Provisional · **Date:** 2026-08-17 · **Plan:** [`marketing/archive/marketing-plan.md`](../marketing/archive/marketing-plan.md)

### Context

D-072 made the app free on Google Play. That leaves exactly one channel worth working, it costs
nothing, and the project lead named learning as the upside. **~65% of installs start with a search**,
and Play indexes ~4,110 characters (title 30, short 80, full description 4,000 — the full description
**is** indexed, unlike Apple's).

### The decision

1. **The store listing is the primary channel**, not a formality. No paid acquisition: there is no
   budget, and with no analytics the attribution would be guesswork anyway.
2. **Rank honestly.** Target destination terms — *Madeira*, *levada*, *walk*, *map*, *trip* — and
   **not** navigation intent. ⚠ The app deliberately never navigates (D-018, D-055); ranking for
   *"levada navigation"* buys arrivals who uninstall, and **uninstall rate is Play's most heavily
   weighted negative signal**. Winning that keyword would be worse than losing it.
3. **Differentiate in the pictures, not the keywords.** Keywords get the listing into the pool;
   screenshots and the short description convert. Shot 1 is the trace on the map, shot 2 the passport.
4. ~~**Keep the name "Madeira Explorer."**~~ ⚠ **WRONG, AND SUPERSEDED BY D-074 THE SAME DAY.**
   This was written without reading **design brief §7**, which had argued against that name since
   2026-08-08 on two grounds — it locks the scope, and *Explorer* is generic. The ASO reasoning here
   was not wrong, but it was incomplete: **§7's own premise had also expired** (it assumed the app
   was not search-driven, per D-013, which D-072 reversed by making the app free). The synthesis is
   D-074: **brand plus keyword**, `Proa - Madeira`, which serves the watermark and the search box at
   once.
5. **App localisation precedes listing localisation** (T-160).

### ⚠ The claims that may never be made

- **"Works offline."** False since D-057: the map streams tiles from Google. What *is* true and worth
  saying: **recording needs no network**, so the trip is captured in a levada valley.
- **"Nothing leaves your phone."** Also false since D-057, and **I asserted it twice during the
  monetisation debate before checking.** The policy's exact wording is the ceiling for marketing:
  *"Your trip never leaves the phone"* and *"Google sees which part of the island you are looking at.
  It does not see your trip."*

**A false privacy claim in a store listing is the one lie this project cannot survive**, because the
privacy position is the whole differentiator. The listing copy is therefore a **compliance surface**:
it must agree with `privacyPolicy.ts`, the Data Safety form and D-044, and it must change when T-156
ships billing.

### What was rejected

- **Competing head-on for WalkMe's keywords** — fourteen years, 100,000+ installs, and §2 above:
  winning would hurt.
- **A keyword-loaded title** (*"Madeira Explorer: Levadas"*) — small gain, pulls in navigation intent,
  and Play suspends for stuffing.
- **Paid ads** — no budget, no attribution.
- **Localising the listing now** — the app is English-only, so a German listing would send users to an
  app they cannot read: the exact mismatch that produces uninstalls.

### ⚠ Expect the retention numbers to look bad, and do not chase them

The audience is a tourist who stays a week and leaves. **D30 retention will be poor for everyone**,
permanently, because the product's life is one holiday. The curve is holiday-shaped; Play's metrics
assume daily-forever apps. Optimising against D30 here is optimising against holidays ending.

---

## D-074 — The app is called **Proa**. The store listing is **Proa - Madeira**.

⚠ **SUPERSEDED 2026-09-25 by D-092: the app is Bruma, titled *Bruma: Madeira Walk Tracker*.** Kept
for its availability screen, the two silent consequences of a package change (both apply again),
and the `brand.ts` repair.

**Status:** Accepted 2026-08-17 · **Resolves:** design brief §7, open since 2026-08-08 ·
**Package:** `com.proa.madeira` — ⚠ **permanent once published**

### The two names, and why they differ

| | Value | Where it is set | Changeable? |
|---|---|---|---|
| **On the device**, under the icon | **Proa** | `app.json` → `expo.name`, and `src/brand.ts` | ✅ any time |
| **Store listing title** | **Proa - Madeira** | Play Console | ✅ any time |
| **Package / bundle id** | **`com.proa.madeira`** | `app.json` | ❌ **never, once published** |

A home screen truncates and a search result does not, so the short name goes on the phone and the
keyword goes in the store. **`Madeira` is the word people actually search**, and Play indexes the
title, which is its highest-weighted field.

⚠ **The title cannot be A/B tested.** Play's store listing experiments cover the icon, feature
graphic, screenshots, short description and full description — **not the title**. So this was decided
on principle rather than deferred to data. Everything else in the listing stays testable (T-163).

### Why Proa

*Proa* is the prow of a ship. It satisfies every constraint design brief §7.2 set in August:

- **Short enough for the souvenir watermark**, which §7.2 calls the primary distribution surface.
- **Spellable by a UK, German or Nordic visitor who heard it once** — no `lh`, no `ã`, no `-eiro`.
- **No surveillance connotation**, which §7.2 banned because the app faces a manual Google Play
  background-location review (T-123).
- **Not a place name**, so an Azores content pack does not need a new identity (Part 3 §16).
- Madeira was the Age of Discovery's launchpad, so the association is the island's own history
  rather than a borrowed metaphor.

### What the availability screen found

| Name | Result |
|---|---|
| **Proa** | ✅ **No travel or maps app on either store.** Only *Fundación Proa* (Buenos Aires art foundation), *Plataforma PROA* (Brazilian education), and *La Proa Beach* in Spain. Also a real English word — a Pacific outrigger — which fits rather than fights |
| **Rasto** | ❌ Three existing apps, including **Rasto Rastreamento, a Brazilian vehicle-tracking app**. ⚠ Disqualified on meaning, not availability: *rasto/rastreamento* reads as **tracking** in Portuguese — the exact connotation §7.2 banned, on an app requesting background location from a Portuguese-speaking market that is 20% of its visitors |
| **Lume** | ❌ Crowded — an existing *Lume* app on Play, a *Lume Apps* developer account, and at least one registered LUME trademark |
| ~~Fanal~~ | ❌ **§7.4's own favourite, disqualified by the content pack.** *Fanal* is one of the curated 60 — a viewpoint. The pack was curated on 2026-08-16, eight days after §7 named it. "You collected Fanal in Fanal" |

⚠ **This was a store-and-web screen, not legal clearance.** EUIPO's TMview and Portugal's INPI were
**not** queried, and no registrar was checked for domains. §7.4 has flagged that work since August and
it is still outstanding. **Proportionality:** registering a trademark for a €4.99 app is likely not
worth it; a conflict *search* is, because renaming after publication costs the listing, the reviews
and the ranking.

### ⚠ Two consequences that bite silently

1. **The Google Maps API key is restricted by package name.** It was restricted to
   `com.madeiraexplorer.app`; after this change it must be re-restricted to `com.proa.madeira` in the
   Google Cloud console. **The symptom of forgetting is a grey grid** — which `app.config.js` warns
   reads as a broken app rather than a stale console setting. The SHA-1 fingerprint does not change.
2. **`app/android/` must be regenerated** (`npx expo prebuild --clean`). It is gitignored and
   generated, but an existing tree still carries the old package.

### The repair this rename exposed

`privacyPolicy.ts` had exported `APP_NAME` since T-124, and **five files hardcoded the string
anyway** — the souvenir card, the settings footnote, the foreground-service notification and two
health-check notification bodies. The two that would have been missed are the ones nobody looks at:
notifications that only appear once recording has already gone wrong.

The name now lives in `src/brand.ts`, above both `legal/` and `souvenir/`, and **`brand.test.ts`
fails the build if any source file hardcodes it again.**

### D-072 addendum, 2026-08-17 — the timelapse video is free

**The project lead:** *"The timelapse video is free, but in the future I might impose some
limitation on it to make people buy."*

So v1's paid boundary is exactly the one already recorded — ten stamps plus your first levada — and
**the souvenir stays free in both its forms**, still image and video. This keeps **D-013** intact:
the souvenir is the distribution strategy, and charging for it would throttle the growth engine to
sell fuel.

⚠⚠ **The stated future option has one hard constraint: any limitation must be ADDITIVE.** D-072's
governing rule is that nothing already given is taken away, and a video that gets shorter,
watermarked or lower-resolution in an update is the rug pull that earns the worst reviews available
— on the exact artefact users share with other people, which is also the growth mechanism.

**Acceptable later:** the free video keeps everything it has today and a paid tier *adds* something
that did not exist — a longer cut, higher resolution, no watermark, more styles.
**Not acceptable:** degrading what shipped free. And existing users keep what they had regardless;
grandfathering here is not a courtesy, it is the difference between a new product and a broken
promise.

## D-075 — A stamp you earned but have not paid to see is **locked**, never "not collected"

⚠ **Amended 2026-10-31, accepted by the lead the same day after seeing it on the P30** (*"we can keep it as it is, I'm liking it"*), name hidden under the frost included. **(A9 of `docs/archive/fix-plan-2026-10-30.md`, T-305): a locked stamp in
the passport is the artwork in colour under frost, with a padlock in its middle**, as the new-stamp
pop-up (E3), the medals and the unlock sheet already drew it; it was the muted drawing of a place
never visited with a 12 dp lock in a corner, and on the P30 the two read the same (the 30 Oct
review). The frost still keeps the artwork from being given away (D-046). **The trade, for the
lead:** under the frost the stamp's own name cannot be read; a screen reader says it and a tap
opens the card. Back to the muted drawing is one line in `PassportView.tsx`.

**Status: Accepted 2026-09-25**, with D-089 (its rule 4). *Before that:* **Provisional.** Raised and implemented 2026-08-18 (T-155). It is the one judgement call
D-072 left open, it changes what the free user's passport *says*, and the project lead should
either confirm it or overrule it with one boolean.

**The decision.** D-072 gives a free user ten stamps plus their first levada. When they have
earned more than that, the passport shows the surplus as a **third state**: the muted drawing —
the same drawing an uncollected place gets — with a small padlock in the corner and a screen
reader label of *"Sé, collected. Unlock your passport to see this stamp."* The row counts and the
hero number keep counting **everything earned**, paid or not.

**What was rejected, and why it was tempting.** The cheap implementation is to render an
earned-but-unpaid stamp exactly as if the place had never been visited. It is fewer lines, it
needs no new artwork state, and the paywall reads as cleaner. It is also **the app telling the
user they did not go somewhere they went**, on the one screen whose entire job is to say where
they went.

This project has refused that trade everywhere else it came up. T-149 will not ask the same
question twice because *being asked twice about a walk you did not do is the app politely calling
you a liar*. D-041 keeps the battery figure `null` rather than print a plausible guess. A passport
that quietly denies eight visits to sell a €4.99 unlock is the same failure with money attached,
and it is the failure that produces the review this product cannot survive: *"it deleted my
stamps"*. What is being sold is the **artwork** (D-046), not the fact of the visit, and the
locked state is what makes that distinction visible instead of merely intended.

**What it costs.** The paywall is softer. A user can see they collected eighteen places while
seeing eleven drawings, so the unlock is an invitation rather than a wall — which is the right
shape for a €4.99 one-off in an app whose recorder, trace and souvenir are free forever anyway
(D-072), and the wrong shape if the passport ever has to carry a harder sell.

**What it largely answers.** T-157 asked whether to say *once* that something is waiting. The
locked stamps say it continuously and without a sentence — no banner, no notification, no
counter. T-157 is now a smaller question: whether a **line of prose** should also appear, and the
answer is probably no.

**Where it lives.** `app/src/ui/PassportView.tsx` — `PassportStamp.locked` and `LockBadge`.
⚠ **Deliberately not in `stampArt.ts`.** That module owns the stamp *design* and has a second
renderer (`tools/preview-stamps.mjs`) so that the artwork approved by eye is the artwork that
ships. A paywall marker is not artwork the user earned; it is chrome the app puts on top, and it
should vanish the moment T-156 takes the money. Keeping it out of `stampArt.ts` makes that a
deletion of six lines rather than a change to the drawing.

**How to overrule it.** Delete `locked` from `PassportStamp` and drop the `locked` set in
`PassportScreen`; the surplus stamps then render as uncollected and nothing else changes. The
arithmetic in `freeTier.ts` is untouched either way — it already reports `visible` and `locked`
separately, and it does not care what a screen does with them.

⚠ **What has NOT been looked at.** The padlock's geometry and colours were measured in the
workbench — a 12 dp white glyph on a 16 dp disc of `colors.background`, in the top-trailing corner
of the 96 dp cell, clear of the name band. **Nobody has looked at it.** The scenario is
*"23 stamps — free tier (T-155)"* in the design workbench (`npm --prefix app run web`), and the
question it is there to answer is the one a test cannot: **is a locked sticker obviously
different from one that was never collected?** If those two read the same at arm's length, this
decision has failed at the only thing it was for.

## D-076 — The souvenir film **is the map, played back**

**Status: Accepted** — the project lead's instruction, 2026-08-18, given while looking at the
first version and entirely correct.

**What they said.** *"What's happening with the film? Some lines on a black screen? It is
supposed to have a map behind it to know where you've been. The video / replay / timelapse should
be a video of the already existing map, as if someone was screen-recording while you were walking
but just adding some motion to the video."*

**The decision.** The replay renders **Google's own map** — the same basemap, style preference and
clutter rules as the everyday map screen — with the camera following the walk, the trace growing
behind it, and a stamp landing where each one was earned. There is no second cartography and no
bespoke ground. The film is the map screen, played back with motion added.

**Why the first version was wrong, and it is not a matter of taste.** It drew the trace as white
strokes on a black rectangle. Every geometry test passed. What it could not do was say **where** —
a line with no coastline under it is any walk anywhere, and *Madeira* is the entire subject of
this product. D-057 chose the platform's map because its cartography is better than this project
will ever maintain; D-032 cut everything that competes with the trace. A souvenir that discards
the basemap discards the half those two decisions were protecting.

**What survived, and why the split paid for itself.** All of it except the drawing.
`composition.ts` still plans the film, `frame.ts` still answers *what is on screen at time t*, and
`playback.ts` still answers *what t is*. Only the renderer changed: `ReplayView.tsx` (SVG) was
deleted and `replayMap.ts` took its place, turning the same frame into a camera, some polylines
and some circles. **That is the return on having made `frame.ts` about the film rather than about
the picture** — a rewrite that would otherwise have reached back into the arithmetic touched none
of it.

**What it costs.**

- ⚠ **The camera cannot be driven at 30 fps.** Every assignment to a native map camera restarts
  its own animation, so resetting it every 33 ms turns a pan into a stutter. `cameraMovedEnough`
  throttles it while the trace and marks still update every frame. **The threshold is a guess and
  is the first thing to tune on real hardware.**
- ⚠ **The 9:16 framing problem is gone, and so is the choice that was open about it.** A portrait
  frame was a bad container for an east–west walk when the ground was empty; with a map under it
  there is no empty ground, and the camera follows the route rather than trying to fit all of it.
- ⚠ **The workbench can no longer show the film.** It has no map. `ReplayView` and the workbench's
  replay stage were **deleted rather than kept**, because a preview that draws a picture the app
  does not draw is worse than no preview — that is precisely the misunderstanding this decision
  came out of. `tools/preview-film.mjs` survives as a **geometry** check and now says so, on a
  slate ground rather than black.

### What it does to the exported video (T-105b) — and this is new work, not a detail

**Recording the film now means recording Google's map**, and that is a different problem in two
ways, both researched 2026-08-18.

**Legally, it is allowed, with conditions.** Google's Geo Guidelines permit Maps imagery in online
video for *"educational, instructional, recreational, or entertainment purposes"* without asking
permission — a user posting their own holiday is squarely that. But:

- ⚠⚠ **The attribution must survive the recording.** *"Don't remove, obscure, or crop out the
  attribution information"*, and it must stay next to the imagery rather than be moved to a
  credit. **The encoder may not crop the Google wordmark, and no overlay of ours may sit on top of
  it.** The replay's hero number is centred low on the screen and the wordmark sits bottom-left;
  **nobody has checked whether they collide**, and that check is now part of T-105b.
- ⚠ **Our own marketing video is a different case and needs Google's approval.** Promotional use
  is explicitly not covered by the free-use clause. That lands on T-133/T-161, not on the app.

**Technically it is harder than the old plan.** `docs/archive/video-encoder-research.md` assumed frames
could be drawn by the app and fed to `MediaCodec`. A native map renders on its own surface, which
the app cannot simply photograph frame by frame — `captureRef` over a map view is not reliable,
and the Maps SDK's own `snapshot()` is slow and may not be exposed by `expo-maps`. **The encoder
half of T-105b is therefore less certain than it was**, and the honest ranking of options changed:
the replay ships now, and the exported video is a spike whose feasibility is genuinely open.

### D-076 amended 2026-08-18 — the camera threshold is gone, and it was hiding a worse bug

**The project lead:** *"Solve the camera threshold problem."* Solved by deleting it, not by tuning
it — and solving it exposed something considerably worse.

**The threshold was the wrong shape.** The renderer was interpolating the camera every frame,
discovering it could not hand a native map thirty positions a second, and then throttling *its
own* interpolation with a tuned constant. `expo-maps` exposes
`setCameraPosition({ …, duration })`: the map animates itself. And `composition.ts` had emitted
camera **keyframes** since T-105a — *"a camera target; the renderer eases from one to the next"*.
So the renderer stops easing and hands the platform each keyframe with the gap to the next as its
duration. **Seven instructions for a ten-second film instead of 309, and no tunable number.**

⚠ **Then a measurement found the camera had never moved.** Zero metres of travel across every
keyframe, on both fixture routes. The cause: the window was counted in **fixes**, and the trace
reaching `composition.ts` is the **cleaned** one (D-066). A straight 2.2 km walk arrives as *five
vertices* with its full length intact, so a window of *"15% of the fixes, at least 8"* covered the
entire walk at every keyframe. Six identical boxes. A static film.

**Every test passed and nothing looked wrong**, which is the same shape as T-145 and as the stamp
mark that rendered as a crosshair. It was found only by asking *how far does the camera actually
travel* and getting zero — the project's own rule about distrusting a result that does not move.

**The fix is a change of unit, not of number.** A vertex count describes the *drawing*; ground
distance describes the *walk*, and behaves the same whether the path simplified to five points or
five hundred. `CAMERA_WINDOW_FRACTION` is now a fraction of length and `MIN_CAMERA_WINDOW_FIXES`
became `MIN_CAMERA_WINDOW_M`. Same seafront route: **3.2 km of camera travel**; the VR1 route
17.6 km; a 300-fix walk 41 km — wide for the establish and finale shots, close to follow the pen.
A test now fails if the camera travels less than 500 m on a five-vertex trace.

**Also settled:** the project lead on Google's watermark in an exported video — *"not a problem, I
actually think it gives a bit of credibility."* It stays visible, which is what Google's Geo
Guidelines require anyway. The constraint on T-105b is unchanged in substance and is no longer an
open question of taste.

## D-077 — Real hardware comes from Play's pre-launch report and Test Lab, not from owning a phone

**Status: Provisional.** Raised 2026-08-18, in answer to the project lead: *"Eu quero é criar uma
app decente para Android sem ter que comprar um telemóvel."*

**Full working:** [`docs/testing-without-a-device.md`](testing-without-a-device.md).

**The decision.** This project stops treating *"buy a used Android"* as a prerequisite. Real-device
verification comes from two services it had never examined:

1. **Google Play's pre-launch report** — free and automatic on upload to any test track. Runs the
   app on real devices and returns crashes, ANRs, **screenshots across devices and languages**,
   **accessibility findings including touch-target sizes**, and **frame rates**.
2. **Firebase Test Lab** — five free physical-device runs a day, Robo tests requiring no test
   code, returning video, screenshots and logs. ⚠ **It adds nothing to the app**: you upload an
   APK. No SDK, no dependency, no change to D-001, D-043 or the store declarations.

**Why this was not obvious, and why that is the interesting part.** Every session repeated *"only a
device can answer that"* as though it were established. **It was never checked.** A sentence that
appears in a handover often enough stops being read as a claim and starts being read as a
constraint — which is the same failure as T-145 (399 tests hiding a subsystem that never ran) and
as `-gpu host` (a flag that kept its justification after the thing it justified was deleted).

**What it changes immediately.**

- ⚠⚠ **The map has never been seen on a real GPU.** It has only ever rendered on a
  **swiftshader** emulator whose surface is known to be fragile across restarts, and `-gpu host`
  paints it pure black on this machine. That is the most fragile unknown in the product and a Robo
  test answers it in minutes, today, for nothing.
- **The store screenshots stop being blocked** on owning a phone (T-161/T-162).
- **The German gets seen on a real screen** — the pre-launch report screenshots by language, and
  T-160a's translations have never been looked at anywhere but a file.
- **"Nobody has seen the replay move" becomes partly answerable**, because frame rates are
  reported.
- ⚠ **`hitSlop` stops being invisible.** HANDOFF lists *"the workbench cannot see hitSlop"* as a
  trap; the pre-launch report measures touch targets on the real thing.

**What it does not change.** Battery over a day, surviving in a pocket overnight, OEM battery
killers, GPS under canopy, and one real trip end to end. Those need a phone **in somebody's
pocket** — which is a closed beta (T-129), not a purchase, and a purchase would answer them for
exactly one handset anyway.

**The cost is $25 and it was already being spent.** The Play registration is the same one T-156
needs for license testers and the same one D-072's break-even is calculated against. **One
registration buys billing testing and continuous real-device verification together.**

⚠ **Provisional because none of it has been run.** The quotas, the free tier and the report's
contents are from Google's own documentation, read on 2026-08-18 — not from having used them. The
first person to actually upload a build should correct whatever this gets wrong.

### D-057 amended 2026-08-18 — the MapLibre map moved to the attic

**The project lead, 2026-08-13:** *"Don't delete the map we've created as it might come useful in
the future."* **That instruction stands and nothing was deleted.** What changed is narrower, and
it came out of building the first release APK (T-117a/T-117d):

**Keeping the source and shipping the native library are different things, and only the second
cost anything.** `libmaplibre.so` was a fifth of what a real user downloads, for a screen no code
path could reach — `App.tsx` mentions `MapLibreScreen` only in a comment.

`app/attic/MapLibreScreen.tsx`, excluded from `tsconfig`, dependency out of `package.json` and out
of `app.json`'s plugin list. **48 MB → 35.9 MB** — more than the 10 MB predicted, because the
package's Java classes left the dex along with the `.so`.

⚠ **What did not move, because it was never MapLibre's:** the `tiles/` pipeline (build tooling,
never in the APK), `assets/map/light.json` (the **Google** path reads it for the clutter rules and
the dark fallback), and all of `src/map/`, which the shipping map and the souvenir film share.
**The valuable part of that work was the schema, the styles and the hillshading — data and
decisions, not wiring.**

⚠ **The attic is not type-checked and will rot.** Accepted knowingly: the file had no tests, was
never rendered, and *"still compiles"* was always a weak guarantee that it still works.
`app/attic/README.md` records what reviving it would actually involve — and that the one thing
that would genuinely bring it back is **offline maps**, the single capability Google's map cannot
give this app.

### D-070 amended 2026-08-19 — Google's points of interest go back on

**The project lead settled the question D-070 was left open for.** Its own text recorded them as
*"still considering whether hiding Google's POIs costs too much of the OEM feel"*, and
`HIDE_GOOGLE_POIS` existed as one boolean for exactly this moment. It is now **`false`**: Google's
restaurants, hotels and landmarks are drawn again, on all three style paths together.

**Why this is cheaper than it was when D-070 was written, and it is worth being precise.** D-070
existed because the primary screen said `1 / 60` and **marked nothing on the map**, while Google's
POI layer drew the one earned place identically to five places the user had never been. *"The app's
only achievement was indistinguishable from basemap clutter."*

**That harm was fixed by the other half of the same decision.** T-153 gave the app **its own
marks** — a ring and a disc in the app's palette (`collectedMarks.ts`, `placeStyle.ts`), sized to
hold a constant screen size and tuned for contrast against both grounds. An earned place is now a
mark this app drew, not a Google pin. **Turning Google's layer back on no longer hides the
achievement, because the achievement is no longer drawn by Google.**

⚠ **What it does cost:** the map is busier, and a visitor reading it will see restaurants next to
the places we curated. That is the OEM feel the project lead wanted back, and it is a real trade —
D-032's *"nothing competes with the trace"* is now a little less true than it was.

⚠ **What to watch on real hardware:** whether a collected mark still reads at a glance against a
Google POI pin **at street zoom**, where the pins are densest. Nothing in this repository can
answer that; the pre-launch report's screenshots can.

**A bug this uncovered.** `HIDE_GOOGLE_POIS` was documented as turning it off *"in one line"*, and
`darkMode.test.ts` asserted every style path follows it. But `googleNightStyle.test.ts` — older
than the switch — **pinned the answer** with a hardcoded `deepEqual` instead of following it. The
boolean flip failed a test that was asserting the decision rather than the consistency. That test
now checks the same thing `darkMode.test.ts` does: **all paths agree, whichever way the switch
goes.**

## D-078 — Stamps are collectibles, and the rank comes from how many you have

**Status: Accepted** — the project lead, 2026-08-19. **Resolves T-158.**

**Their words:** *"Os carimbos têm que ser vistos como colectáveis. Algo como os pinos no CS2 ou
items raros noutros jogos. O estilo PlayStation de ter troféus platina e gold também me agradam."*
And: *"O rating de bronze a platina não deve ser por cada lugar mas pela quantidade de lugares e de
carimbos colectados."*

### Two things I had wrong, and they matter

⚠ **I claimed the design brief was against gamification. It is not.** The brief mentions the
reference app's badge system only to note it is vaporware. I invented the prohibition and cited it
as a rule.

⚠ **And the decision that rejected "badges" rejected them *in favour of* collectibility.** Its own
words: *"Passport stamps… is **inherently collectible**, and is complete in itself — a stamp does
not have to be spent to have value."* What that decision actually rejected was **stars**, and for a
reason that still holds: a points currency invites *"what do I spend these on?"*, and the answer is
nothing. **A rank is not a currency.** A platinum trophy is not spent either.

### The decision

Four ranks — **bronze, silver, gold, platinum** — earned by **how many places you have collected**,
never by which ones. Thresholds: 1, 10, 25, and *all of them* for platinum.

⚠ **The project lead's version replaced mine, and theirs is better for a concrete reason.** I
proposed rarity **per place** — Cabo Girão bronze because there is a lift, Pico Ruivo gold because
it is hours of legs. That **ranks places**, which is precisely what killed the stars proposal:
*"stars imply a rating scale, which implies places are ranked."* A rank earned by quantity ranks
the collector's journey and leaves every place worth the same. It also cannot go stale as the pack
grows.

**Ten for silver is not arbitrary.** It is exactly where the free tier ends (D-072). A visitor who
never pays reaches **silver** and can see gold above them — honest about what buying gets you,
rather than a rank invented to sit just out of reach. ⚠ If the free allowance moves, this moves
with it.

**Platinum is everything and only everything**, which means it is rare and may never be earned.
That is the point of it.

### Where it is seen

**On the passport button, which has always been drawn as a stamp** (`StampMark`). The project lead:
*"eu sempre quis que o botão para abrir o passaporte com os carimbos fosse um carimbo também."* The
one control on the map screen now says what rank you are.

⚠ **A failing test moved the metal from the mark to the button, and improved the design.** The
first attempt painted the *mark* in metal on the blue button. Every metal failed contrast — silver
**1.29:1**, platinum **1.15:1**. Metals are pale by nature and none of them survives on `#5AA9FF`.
Since the button *is* the stamp, the metal became the **fill**, with the mark and count staying
near-black. **A test that could only be satisfied by changing the design was the design review.**

⚠ **Nobody has looked at the metals.** `node tools/preview-stamps.mjs` now draws all five ranks at
real size. The questions no test can settle: **does bronze read as bronze or as brown, and is
platinum *colder* than silver rather than merely paler?**

### Still open, and deliberately not decided here

- **Per-place motifs.** The artwork knows the *category* and not the *place*: Pico do Areeiro, Cabo
  Girão and Fanal all carry the same mountain glyph. Agreed with the project lead, not yet built.
- **The date on the stamp.** Agreed, not yet built.
- **3D.** *"No futuro algo 3D agrada-me."* `TIER_METAL` carries an unused `sheen` for exactly that
  reason — a flat fill is the one thing that cannot be lifted later.
- ⚠ **More levadas, and D-002 is loosened to allow it.** *"Podes mudar o D-002, eu estava a jogar
  demasiado seguro para ter um MVP."* Eleven of sixty is thin for what the island is. Madeira's
  walking routes are officially signed and numbered (**PR 1**…**PR 22**) and `levada-routes.mjs`
  already reads those refs from OSM, so the numbering is a ready-made spine — and a levada stamp
  could carry its PR number, which is design and useful information at once. ⚠ Still **draft and
  veto** (D-064): proposed one line at a time, cut by the project lead.

## D-079 — A stamp is a picture of its place, not of its category

**Status: Provisional.** Built 2026-08-19 (T-158), agreed in principle with the project lead. The
part to argue with is named below.

**The problem.** `stampArt.ts` drew one emblem per **category**, so sixty places shared **five
pictures**. Pico do Areeiro, Cabo Girao and Fanal are all *viewpoint* and all carried the same
sun-over-ridges. A place's silhouette, colourway and tilt already vary — what it never had was a
picture of **what it is**. A completed passport read as a colour chart rather than as a collection,
and that is the honest answer to *why would anybody pay for this*.

**The decision.** A place may name a **motif** and the stamp draws that instead of its category's
emblem. Eleven exist: `peak`, `cliff`, `waterfall`, `forest`, `tunnel`, `harbour`, `lighthouse`,
`fort`, `terrace`, `cableCar`, `blackSand`.

### D-017 decided the architecture, not taste

No Madeira knowledge may live in `app/`, absolutely. So:

- **The glyphs live in `app/src/passport/stampMotif.ts`** and are deliberately generic. A sea cliff
  is a sea cliff in the Azores, in Norway and here.
- **Which place gets which motif lives in `content/pois.json`**, beside the coordinates and the
  names, where island knowledge belongs.

**A test fails the build if an islandish word ever appears in a motif id** — including `levada`,
which looks ordinary in this repository and is a Madeiran word for a Madeiran thing. The tempting
mistake is a motif named after one specific walk, and it would put the island in the app one string
at a time with nothing else noticing.

### The part to argue with: the category signal

D-015 gave the emblem the job of carrying the category, and a motif **replaces** the emblem. That
job has to go somewhere, and it already lives somewhere better: the passport is **five fixed rows,
one per category** (D-027), so a sticker is always read under its own heading.

**That reasoning holds only while stickers appear inside the passport.** If a stamp ever has to
stand alone — a widget, a share card, a notification — the motif should become a **second, smaller
mark** rather than a replacement. Recorded here so that the day it happens, this is found rather
than rediscovered.

### What is safe about it

- **A typo cannot blank a stamp.** An unknown motif name falls back to the category emblem rather
  than throwing. Content is hand-edited and a rename must not be able to break a sticker.
- **A motif changes nothing else** — not the silhouette, the colourway, the cut edge or the tilt.
  Adding a motif to a place somebody has already collected does not restyle the sticker they have
  already seen. A test pins that.
- **The category emblem is the fallback, not the failure case.** Sixty places will not all deserve
  a motif, and a place whose motif would be a shrug is better served by its category's picture.

**Nobody has looked at the eleven glyphs.** `node tools/preview-stamps.mjs` draws them all on a
real sticker, at one fixed place id so silhouette and colour are constant and the picture is the
only variable. **Does the cliff read as a cliff or as a wall? Is the waterfall distinguishable from
the tunnel?** No test can say, and the stamp mark once passed every geometry test this project had
and still rendered as a crosshair.

**Next, and not done here:** the per-place assignment for all sixty, one line of justification
each, **draft and veto** (D-064).

## D-080 — The app is light; the passport's album page stays dark

**Status:** Accepted — the project lead, 2026-08-28, having looked at it on a real screen.

**The decision.** Every screen in the app is **light** (`theme.ts`). The passport's stamp
strips and grids are drawn on **`colors.stampPage`, which is dark**, and that is deliberate
rather than a leftover.

**Why the page could not simply follow.** The thirty stamp colourways (D-046) are pale paper
panels drawn to sit on a dark card. Measured against a white one, **all thirty fail** the 3:1
boundary floor — worst **1.07:1**. The border cannot carry the edge either: **8 of 30** fail on
white. Only the name band clears (worst 6.08:1), and a band is not an edge. A sticker with no
edge, on a screen that is mostly stickers since D-058, is the passport failing to be a passport.

**The alternative was rejected on cost, not on taste.** Re-deriving thirty colourways for a
light ground is artwork, D-046 owns it, and nobody on this project can see — that is the whole
reason `contrast.test.ts` exists. Loosening the floor instead would have been the cheap answer
and the wrong one.

**And then it turned out to be the better design.** Looked at on the P30, the dark strips read as
**album pages** — which is what a passport of stamps should look like, and what the light-on-light
version could never have been. The project lead: *"For the stamps and the whole passport page I
want it dark."*

⚠ **What this pins.** `contrast.test.ts` measures every colourway against `colors.stampPage`, not
against `colors.surface`. If the album page is ever lightened, thirty stickers lose their edges
and the test is what says so. Settings, and every other screen, stay light.


## D-081 — The pedometer waits for v2, and the permission goes with it

**Status:** Accepted — the project lead asked for the pedometer on 2026-08-28 and left the timing
to this session. The timing answer is **not now**, and the reason is capability, not appetite.

**The decision.** `ACTIVITY_RECOGNITION` is stripped from release builds
(`plugins/withoutUnusedPermissions.js`). No pedometer work ships in v1. It returns in v2 with the
consumer that needs it.

**Why not now — and this is a hard limit, not a preference.** `sensors.ts`'s `getStepsBetween`
returns `null` on Android **by construction**:

- `Pedometer.getStepCountAsync` is **iOS-only**. expo-sensors exposes no historical step query on
  Android.
- `Pedometer.watchStepCount` counts from the moment you subscribe, not from Android's boot-time
  `TYPE_STEP_COUNTER`. A recorder that is suspended between location batches — the design target,
  CONTEXT §6.3 — therefore loses exactly the steps it is trying to count. On a levada, with the
  phone in a pocket for three hours, that is all of them.

So the honest options are a **native module** reading the cumulative counter, or **Health Connect**
— a new dependency, a separate permission and its own Play declaration. Both are real work and
neither belongs in v1. Building the live watcher instead would ship a number that is wrong most of
the time, which is worse than no number (the D-041 argument, one sensor along).

⚠ **A stale comment had claimed otherwise.** The header of `sensors.ts` described an Android
fallback that "accumulates from a live watcher"; no watcher was ever written. Corrected the same
day. Anybody costing this work from the old comment would have thought it was nearly done.

**Why strip the permission rather than leave it.** Android shows it as **"Physical activity"**, in
the permission list, beside "location, all the time", in an app whose whole positioning is that it
asks for exactly what it needs (D-044, CONTEXT §4.8). Same argument as `SYSTEM_ALERT_WINDOW` in
T-117a, and stronger: that one was merely unused, this one **cannot be used**.

**What it is worth when it returns.** More than it was before 2026-08-28, because of the project
lead's point that Madeira is largely seen from a car. The pedometer is the one signal that
separates walking from driving on an island where speed cannot — `movementPolicy.ts` already says
so: *"The pedometer classifies; it never gates."* Its consumers are **T-090** (sensor-only levada
crediting when GPS is gone under canopy) and **T-034a**. Battery is not the objection: Android's
step counter is a low-power hardware sensor that counts while the CPU sleeps. ⚠ That is the
sensor's documented design, **not a measurement of this app**, and D-041 applies.

⚠ **Consequence, accepted:** trips recorded before v2 have no step data, extending D-050's
trade rather than changing it.


---

## D-082 — The trace is cleaned, weighted honestly, and snapped only to levadas we ship

**Status:** **Superseded by D-093** (2026-09-27): the map now lights matched roads and paths. ⚠ **Provisional** — recommended 2026-09-22, not confirmed by the project lead.
Research and costing: [`docs/archive/trace-fidelity.md`](archive/trace-fidelity.md).

**What prompted it:** the project lead, looking at the running app — *"sometimes the app makes
lines in random places which looks a bit odd. I want the app to only highlight the real roads
which you can on google maps."*

**The finding that reframes the request:** *"the line is not on the road"* has **four** causes, and
only the last is the one D-032 deferred.

**Decision, in three tiers:**

1. **The map draws the cleaned trace.** `NativeMapScreen` calls `splitIntoSegments` — raw — while
   `traceCleanup.ts` (T-150/D-066) is called by the souvenir card and every preview tool but not by
   the map. This is a **bug**, not a scope question. Measured on the seafront route, the phone draws
   **4.49 km for a 2.23 km walk with a 151 m worst error**, against 2.55 km and 20 m cleaned.
2. **The line stops claiming a precision GPS has not got.** A 4 pt hairline draws every metre of
   ordinary GPS error as a visible mistake; a wider, softer, translucent band puts the same error
   *inside* the mark without faking anything. ⚠ Subject to the project lead's eye and to the
   renderer test below.
3. **Snapping, and only to the eleven levada courses already shipped.** Not a road graph.

**Alternatives considered:**

- *General map matching (Phase 4, T-082–T-098).* Rejected — **D-032 stands.** ~51,000 highway ways
  plus 16,066 footways, for something D-002 calls decoration, while the reward rides on geofences.
- *Google Roads API `snapToRoads`.* Rejected, and it is worse here than doing nothing. It snaps to
  the **road** network: Caldeirão Verde's nearest road is the ER-101, several hundred metres away
  and several hundred metres below. It would place the app's signature walks confidently and
  spectacularly wrong — D-032's own rejected alternative wearing a Google logo — and it means
  POSTing the user's trace to an endpoint, against D-001 and CONTEXT §2.5.
- *Dashed bridges* (the open question left in `traceGeoJson.ts:112`). **Not implementable.**
  `expo-maps@57.0.1` never passes `pattern` to the polyline. The nearest available thing is the
  same stroke drawn faint, which is gated on the layering bug below.
- *Smoothing the drawn line with splines.* Rejected for now. It moves points, and unlike snapping it
  moves them toward nothing in particular — prettier, with no more claim to being where the user was.
- *Fog-of-war reveal circles* (D-002's retained fallback). Not taken up: hundreds of circles per
  trip, and it discards the one line the product is about.

**Why snapping to levadas is not the thing D-032 rejected:** D-002's principle is *curate the
canvas*; this applies it to the graph. The geometry is already on the device
(`content/levadas.json`, real OSM ways via `tools/build-levadas.mjs`), so there is no import, no
R-tree and no new storage. And the ambiguity that makes general matching hard does not exist here —
a levada runs a contour on steep ground with no parallel candidate, where T-084's hard case is two
roads vertically stacked. It also fixes the worst-looking case: canopy, where GPS is poorest and the
app's signature walks are.

⚠ **It breaks `traceCleanup.ts`'s one rule** — every surviving point is a position the device
reported. It must therefore live in its **own module**, apply **at draw time only**, and leave
D-010's raw rows untouched. The honest defence is that a polyline already interpolates: the straight
segment between two fixes is a position nobody observed, and the only question is its shape. That is
an argument, not a licence, which is why this is Provisional.

⚠⚠ **Tier 3 is blocked on data and must not be built without it.** `tools/fixtures/` is empty until
T-018. Choosing a corridor width today would be a guess of exactly the kind this project has already
paid for. **One Sensor Logger recording of one levada unblocks it** — and the same fixture is what
T-018, T-019, T-020 and T-021 have all been waiting on.

✅ **Tier 1 shipped 2026-09-22 (T-167)**, on the project lead's go-ahead: the map builds its
trace with `drawableSegments`, and `map/traceDrawn.test.ts` fails the build if that comes unwired
again. Tiers 2 and 3 are untouched and still Provisional.

**Consequence:** tier 1 is a bug fix and needs no approval. Tier 2 changes a design measured under
D-015/D-026 and wants the project lead's eye. Tier 3 needs both a fixture and an explicit decision,
because it edges the boundary D-032 drew.


**Measured 2026-09-26 (T-244), and it changes the weight of this decision.** On the P30's real
fixes the lines the project lead objects to are **not** mostly what tiers 0 to 2 address: they
are GPS drift around a resting phone (smooth, well-reported, indistinguishable from slow walking
by position) and straight strokes across unadmitted holes (the second now fixed). Levada snapping
(tier 2) helps neither. The request, restated on 2026-09-26, is still *only the real streets*.
`docs/field-notes.md` has the numbers.

## D-083 — The passport button is a stamp, and the count leaves it

**Status:** Accepted — the project lead, 2026-09-22, chosen from drawn options.

**Their words:** *"I want it to be just a stamp figure on it."* The button was the seal mark
and `0 / 67` on a pill filled with the rank metal (T-075, D-078).

### The decision

- The button draws **your most recent *visible* stamp** — the real artwork, die-cut and in
  colour. Before the first stamp, a grey placeholder stamp reading *Passport*.
- The rank (D-078) is a **metal rim on the stamp's die-cut edge, with a dark hairline outside
  it**. No rim before the first stamp.
- **The count leaves the button.** It is still read out on the button by a screen reader, and
  still shown in the passport. This overturns T-075's "one hero number on the primary screen".

### Why "visible", and why it matters more than it looks

The eleventh stamp onwards is locked until the unlock is bought (D-072, D-075). Showing the
latest *earned* stamp would hand over, in full colour and on the most-looked-at screen, exactly
the artwork €4.99 sells. `passportButton.ts` takes it from `visibleStamps`, and a test fails
the build if a locked stamp is ever chosen.

### Rejected — all drawn at real size before choosing

- **A rubber-stamp pictogram** and **the old seal, bigger** — the other two of three. The real
  stamp won *"for sure"*.
- For the rank: **no rim** (the rank only inside the passport); **a bare metal rim** — liked,
  but silver measures 1.42:1 and platinum **1.08:1** on Google's light land, so it vanished;
  **a metal coin** behind the stamp; **a corner medal**. The hairline is what makes the pale
  metals legible on the light map (tested: every metal ≥3:1 as drawn).

**Amended the same day — the placeholder's night edge.** The grey placeholder's own border
measured **2.63:1** on the night map, under the 3:1 floor for a control. On the project lead's
yes, it now wears a thin light edge there only — `mapChrome.dark.border` (4.10:1), the edge the
night map's other controls already use. On the light map it needed nothing (4.42:1).

## D-084 — Public v1 ships with Play Billing working; the closed beta runs unlocked

**Status:** Accepted — the project lead, 2026-09-23 (T-182, option A). ⚠ The *beta runs unlocked*
half came with the recommendation and was not confirmed separately. Treat that half as Provisional.

⚠ **Amended 2026-10-09 by the project lead: the closed test runs the normal build, with the
purchase.** Google requires 12 opted-in testers for 14 days before production, and the lead is
hiring them; they will not be in Madeira, so they never reach a paid stamp and an unlocked build
would test nothing the normal one does not. The normal build is what Google reviews and what ships,
it matches the reviewer note (*Settings > Unlock the passport*, a row the beta build hides), and the
purchase matrix (T-239) runs on the same track. `EXPO_PUBLIC_PROA_BETA` stays for a beta with real
visitors, if one is ever run.

**The problem.** The build locks stamp 11 onward (T-155, D-075), and nothing lets a user pay
(T-156). A padlock with no purchase screen reads as a broken reward
(`docs/archive/app-review-2026-09-22.md`, P0-3).

**The decision.** No public release until billing works end to end: purchase, restore (offline
after the first sync), and refunds. Closed-beta builds carry the entitlement open, so testers
never meet a lock they cannot open, and their trips produce complete data.

**Rejected.**
- **Launch unlocked, add billing later.** D-075 never takes a visible stamp away, so every early
  user would have to be grandfathered for good. They are the keenest users, and they would never
  pay. The flag is local and is lost on reinstall. And the update that adds the lock draws "the
  update made it worse" reviews.
- **Drop the stamp paywall.** It reopens D-072.

**Why not the cheap path.** Break-even is $25 (D-072), so revenue is not urgent. What billing at
launch buys is *learning whether anyone pays*, without spending the early users to get there.

**Cost, already on record in T-156.** It is the app's first network call of its own. The privacy
wording, the Data Safety answers (T-122) and T-117b/T-127 all have to be restated before release.

## D-085 — The home map shows the places still to collect (amends D-070)

**Status:** Accepted — the project lead, 2026-09-23 (T-184, option A with the recommendation).

**The problem.** Under D-070, a new user at 0 stamps sees Google's map, Google's own pins and a
button. Nothing shows the 80 places, even though they are what the product sells
(review P1-1).

**The decision.** Every place in the pack is drawn as a **faint mark**. The **nearest one to
three** not yet collected are called out. Collected places keep D-070's ring-and-disc mark.
⚠ **The one hard rule: a faint mark must never be mistakable for a collected one, or for a
Google pin.** Three marks on one map, judged by eye at street zoom and island zoom, on both map
styles. Contrast is measured the way D-070's marks were.

**What of D-070 stands.** Collected places are the app's own marks; the chrome follows the map;
Google's POI layer stays on (its 2026-08-19 amendment).

**Rejected.** Only the nearest 1–3 (hides how big the collection is); nothing on the map with a
list in the passport (the home screen still sells nothing); a toggle (a setting, and a default
still to choose).

⚠ **It also reverses D-052 revised (2026-08-13)**, where the project lead asked for every place
marker to go (*"I would like to delete them"*). That was about eighty equal dots competing with
the trace. This is the same set, but hollow, small, and subordinate to the collected marks, and the
project lead chose it with the review's evidence in hand. Built as T-199 (`placesToCollect.ts`).

⚠ **Amended 2026-09-23, Provisional: a chip names the nearest.** Seen on the P30, a ring alone
was an unlabelled circle beside Google's own named pin for the same beach. The project lead took
*"your recommendation"*. I had offered three options without naming one, so this choice is
mine, and marked Provisional. **One line above the controls, *"Mais perto por visitar:
{nome}"*, which opens that place's card**, with no distance on the chip (placeCard rule 2).
Rejected: map labels (they need `expo-image`, a dependency and a network audit, D-043), and
hiding Google's pin where ours sits (the POI layer is all or nothing).

⚠ **The chip is reversed, 2026-09-24, by the project lead:** *"Remove the 'Mais perto por
visitar:...' lets keep it simple, get inspired on WalkNYC."* WalkNYC's home map carries no text
naming a place: the map, the gear and the one primary button. The rings stay, and so do the
larger nearest three. A ring is named by tapping it, which opens the same card. ⚠ **Confirmed 2026-10-09** when the interim review proposed it back (L4): the lead keeps the home quiet; the next stamp lives on the trophy. The problem the
chip answered — an unlabelled ring next to Google's named pin — is accepted as the price of a
quiet map.

⚠⚠ **The rings are gone too, 2026-09-24, by the project lead**, having seen them on the P30:
*"on the map there are some white dots which explain the location, I don't like that."* The
hollow rings had a near-white fill, so on Google's pale map they read as white dots. **The home
map is back to D-070: only collected places are drawn.** `placesToCollect.ts` and its tests are
deleted (git has them). The review's P1-1, that a new user sees nothing of the 80 places, is
open again; Google's own pins for the same places are what a new user sees instead.

## D-086 — The icon and brand mark are drawn in-house, from the stamp artwork

**Status:** Accepted — the project lead, 2026-09-23 (T-186, option B).

**The decision.** The launcher icon, adaptive icon, splash and notification icon are derived from
the stamp artwork system (D-046, D-079), so the icon and the passport read as one product. They
follow the project's rule for artwork (CLAUDE.md): **the design is a pure module, a second
renderer draws what ships, and it is looked at as well as measured.** Checks: legible at 48 px,
the notification icon as a flat silhouette, and the adaptive icon's safe zone under every mask
shape.

**Order.** The trademark search on "Proa" (D-074, T-187) comes first: a mark drawn for a name
that may change is wasted.

**Rejected.** A paid designer (recommended, declined). AI generation (uniqueness and trademark
risk, and weakest for a mark to be registered).

## D-087 — A walk is a thing you start, and it changes what the recorder does; background recording has its own name

**Status:** Accepted — the project lead, 2026-09-23: *"D-087 confirmed, pause yes, show a short
summary"*. Drafted the same day on their direction for T-183 (*"take inspiration on WalkNYC
recorder"*).

**The problem, measured.** With background recording on, the main button reads *"Começar a
registar"*, and pressing it does **nothing**: `manualWalk.ts` returns `leave-alone`, and only a
flag, a colour and a word change. Settings says *"A registar a sua viagem"* at the same moment
(review P1-2). Proa copied WalkNYC's button on 2026-08-28, but not what the button does.

**What WalkNYC does, seen live on the P30** (`docs/reference-app-teardown.md` item 16).
*Start Walk* starts its own foreground service and moves GPS from 5 s to **1 s**. *Stop Walk*
ends both. The background recorder, *Always Gathering*, is a separate thing with a separate name,
in Settings. The button can be the main control because pressing it has a consequence.

### The proposal

1. **Two names, never shared.** A **walk** (*passeio*, *Spaziergang*) is what the main button
   starts. **Automatic recording** (*registo automático*) is the background recorder, and it lives
   in Settings. The verb *registar* leaves the main button.
2. **A walk changes the recorder.** ⚠ *Amended by D-108 (25 Oct 2026): an outing records the
   same way as the rest of the day; it only never drops to the stationary profile.* For its
   duration the recorder samples at the finest setting
   the app has, then drops back to the user's own level. ⚠ The walk interval is a tuning
   question: today's floor is 10 s (`trackingPreference.ts`). Going lower is a battery cost
   nobody has measured (T-054), so any number waits for a measurement. **Stamps are awarded the
   same with or without a walk**: a walk buys a finer trace, never a stamp.
3. **One button, three states, read from the real recorder** (not `isRecording()`, T-174):
   no location permission → *Permitir localização* · idle → *Começar passeio*, green · walking →
   *Terminar passeio*, red.
4. ⚠ **Amended 2026-09-27 by D-095:** a status line now says when it works, and the notice is WalkNYC's amber banner. **Automatic recording speaks only when something is wrong.** Missing background permission, or
   a recorder found dead, shows a **dismissible** banner naming the exact OS wording (teardown
   item 4). When it works, the map adds nothing, as WalkNYC's does.
5. **Two notification channels** (teardown item 3). A walk shows *"Proa · Passeio em curso"* with
   elapsed time, silent. Automatic recording keeps its own silent notification. D-011's two trip
   messages go on a channel that makes a sound.

6. ⚠ **Reversed 2026-09-25: no pause.** The project lead: *"what's the purpose of pausing for an
   hour? Can't you just press the toggle?"* The switch already stops recording; the pause only
   differed by switching itself back on, and WalkNYC has none. Removed from Settings, the map's
   notice, the recorder's sink and `trackingSettings`. The original text follows.
   **Pause: yes.** Automatic recording can be paused for a stretch (*"not the next hour"*). Nothing
   is recorded while paused, and the pause ends on its own.
7. **Stopping a walk shows a short summary.** Here WalkNYC is not followed (it shows nothing).

**Built 2026-09-23 (T-198). ✅ The three choices below were ACCEPTED 2026-09-24** by the project
lead (*"I'll take your recommendation on what to show, keep a WalkNYC type mindset"*): the summary
stays WalkNYC-lean, with time, distance and new stamps and nothing else. The three choices:
- **The noun.** *Passeio*, as confirmed. English and German say **outing / Ausflug**, not *walk /
  Spaziergang*. Those two are on foot only, and `strings.ts` records why that failed before
  (2026-08-28): most of the places are driven to. *Passeio* covers both.
- **The pause** is one hour, from Settings → *Registo automático*, repeatable, and cancellable
  from the map's notice. *"Not the next hour"* was the project lead's own example.
- **The summary** shows duration, the recorded distance (or *"distância não medida"*), and the
  stamps collected during the outing, by name, in a plain alert.

**Still open:** anything beyond those three. And a user without background
permission gets the same button, which is their only way to record, as D-008 intends.

**Rejected.** The button as it is (a flag with no consequence). Hiding the button when automatic
recording is on: then nobody could say "I'm walking now", and WalkNYC shows it to everyone. One
single mode (review option A): simpler, but it throws away the only thing the main button can
usefully do for someone whose recorder is already running.

**Amended 2026-10-18 (Provisional), the project lead: "do it like WalkNYC".** Switching automatic
recording off in Settings is immediate, and the map then asks *Registar em segundo plano?* with two
answers, as WalkNYC's does once *Always Gathering* is off (`recorderControls.offerAutomatic`,
`ui/ChoiceDialog`). A no holds until the app is closed. §4's "only when something is wrong" stays
true of the notices; this is a question about the user's own choice, not a warning. Rejected: a
confirmation in Settings before switching off (built the same day, then removed: two questions
for one choice), and a status line saying recording is off (WalkNYC asks instead, and a line would
sit there for good for someone who chose outings only).

## D-088 — A trip ends three ways: the airport, three days of silence, or the user's own "End trip"

**2026-09-24. Accepted** (T-185, the project lead: *"T185 I take your recommendation"*). Review P1-7:
residents, long stays and a phone that is off on the flight never reach a departure geofence.

**Decision.** Both answers, not one:
- **Silence.** A trip with no evidence for three days ends (`INACTIVITY_END_MS`, `tripEnd.ts`). It
  existed, but could not fire once recording resumed after a gap. T-195 fixed that
  (`closeLapsedTrip`).
- **A button.** *Terminar viagem*, at the bottom of the passport, behind a confirmation. (*Moved to the trip viewer's sheet, D-120.*) It judges
  stamps, closes the trip as `manual` and sends **no** reveal notification: the reveal exists to
  get somebody to open the app, and they are already in it.

⚠ **Provisional (my call inside the decision): "End trip" also turns automatic recording off.**
The recorder opens a trip on the first in-bounds fix. So ending a trip in the departure lounge
while recording ran on would open a new, empty trip seconds later, and the finished passport
would be replaced by 0 / 80. The next trip starts the next time the user records: an outing,
or automatic recording turned back on in Settings. The confirmation says so.

**Found with it and fixed:** the passport and the map's progress read only the *open* trip, so
after **any** end (the airport included) they showed 0 / 80. That is exactly when the reveal had
just sent the user in to look. The screens now show the open trip or else the last one
(`tripDao.getTripOnShow`). Writers still use the open trip only.

**Rejected.** Only the button: a phone off on the flight never presses it. Only silence: a resident
waits three days for a souvenir. Ending the trip and leaving the recorder running: it replaces the
trip the user just finished.

**Amended 2026-11-22: silence no longer ends a trip** (the lead: "Yes, do that too", choice B
of `docs/archive/trip-ending-question.md`). On 21 Nov the P30's first fix after nine quiet days ended
the lead's seven-week trip; the map and passport showed one day and they read it as all their
data lost. `INACTIVITY_END_MS` is null; `detectTripEnd` and `tripHasLapsed` skip the silence
rule, which stays in the code for when a silence comes back. A trip now ends at the airport, on
leaving the archipelago, or by *Terminar viagem*. Cost, accepted: a visitor whose phone misses the
departure geofence and the bounds keeps one trip until they end it. Whether trips should end at
all (choice C) is open, T-314.

## D-089 — The free tier: the map unlimited, five stamps plus the first levada, €5.99 once

**Status: Accepted 2026-09-25** by the project lead. **Read "D-089 FINAL" at the end of this entry
first**; the text between here and there is the Provisional hypothesis of 2026-09-24, kept because
the final version answers it point by point. It **supersedes D-072 in part** (the allowance and the
price) and **supersedes T-159** (the video is no longer entirely free). The study behind it is
`docs/archive/monetization-study-plan.md`.

*As written on 2026-09-24:* **Status: Provisional.** This is the project lead's working hypothesis,
and it is being studied, not built. D-072 and T-159 stay in force until this entry is Accepted.

**The direction, in the project lead's words:** *"Very limited stamp collection and a timelapse with
huge watermarks. For the map walked/been places I would keep it unlimited."*

**What it would change.**
- The allowance drops from D-072's *10 + first levada* to a small N. The number is not chosen:
  study Q1/Q2 set it from how many stamps a real visitor collects each day.
- The exported video becomes free with a large mark, and clean (small brand mark only) when paid.
  That reverses T-159.
- The map of where you have been stays free and unlimited, which is research §4's rule.

**Why it is not a rug pull:** nothing has shipped. No user ever had 10 free stamps or a clean
exported video, so drawing the line lower before the first public release takes nothing away.
After that release, the same change would be a rug pull. **So the study's deadline is D-084's public
release.**

**Open inside it**, each a study question:
- **N**, and what the user sees at stamp N+1 (Q2, Q3).
- **The tension with D-013** (Q4). The watermark is the distribution strategy, and a huge one may
  stop people posting. Paid still carries a small mark.
- **Video export (T-105b-v2) is an open spike** (Q5). The recommended path is that v1 sells stamps
  only and the video paywall arrives with export, which is additive.
- **Price** (Q6): €4.99 against €5.99–€7.99.
- **Billing library** (Q8): on-device `expo-iap` recommended over RevenueCat, pending four checks.
  ⚠ **Checked 2026-09-24:** SDK 57 validated, Billing Library v9.1, acknowledgement is ours to
  call; refunds cannot be seen without a server and that risk is accepted (study plan Q8).

**Rejected for now.**
- **Keep D-072 unchanged.** Nobody knows whether a visitor ever reaches stamp 11. If they do
  not, the model earns nothing.
- **A geographic gate** (research §14's ✅). It stays the fallback if a count gate reads badly in
  study.

### D-089 FINAL — Accepted 2026-09-25 by the project lead

> **Free on Google Play. The map of where you have been is free, unlimited, forever. The first five
> stamps are free, plus your first levada whenever it comes. One purchase of €5.99 unlocks all of
> Madeira, forever.**

Settled in one conversation, point by point. The project lead's own reading of the risk, recorded
because it shapes the rest: *the stamps on their own are a weak selling point.* That is why the
stamps get a finish and sets (rules 6 and 7) and why the video carries a limit once it exists
(rule 8). D-071's lesson applies again: the boundary moved, so the stamps' quality is on the
critical path.

#### The rules

1. **Free forever, unlimited:** the recorder, trips, the map of where you have been, the in-app
   replay (never marked), the still share image (small brand mark, D-013's free advert), all 80
   places visible with what waits there, and everything about the user's own data and settings.
2. **Five stamps free**: the first five earned, of any kind. `FREE_STAMP_ALLOWANCE` goes from 10
   to 5.
3. **The first levada is still free, whenever it comes** (kept from D-072). So a free user sees at
   most six stamps, one of them a levada. The Q1 model shows the first levada comes on day 3 to 6,
   after the lock: a finished stamp arriving late in the trip, the one that took the most effort,
   and a reminder of what the paid passport looks like.
4. **Past the allowance a stamp is earned, counted and locked** (D-075, Accepted with this entry).
   Geofences and awards stay ungated (T-155's rule).
5. **One non-consumable product, €5.99, "all of Madeira, forever".** Worded as *all of Madeira*,
   not *everything*: a second region (research §16) would be a new product. The price can be
   changed in Play Console at any time, in either direction, and only affects future buyers.
   Regional prices: Play's own conversions.
6. **Paid adds, beyond the stamps:**
   - **Set medals.** Finish a set (every place in a municipality; all the levadas) and earn a
     medal. Paid only; a free user sees the progress towards it. The sets come from `content/`
     (D-017).
   - **The founder stamp.** Anyone who buys within **the first three months after the public
     launch** gets a stamp nobody can earn afterwards. Judged by the **purchase time on Google's
     purchase record**, which the app reads on the phone and which comes back on restore, never by
     the device clock.
7. **Tilt and shine, for every stamp, free and paid alike.** The stamp moves slightly with the
   phone's motion sensor and a metallic sheen crosses it. The free five get the full finish, so
   stamp six is felt. **Real 3D inspect is the long-term goal** (the project lead's reference: the
   medal inspect in CS2), not v1.
   ⚠ **Amended 2026-10-06 (T-236), the project lead's choice: shine only, no tilt.** One still,
   faint band of white light on the stamp, shown only on the trophy card, the one place a collected
   stamp is shown large (OQ-4 named the place card and the unlock sheet's hero; since T-251 and
   D-097 the first is the trophy and the second a frosted fan). No sensor. A tilting version was
   built and set aside: it needed a patch to expo-sensors (which runs the accelerometer at its
   fastest rate on Android 10 and at 5 Hz on Android 12+), and time is better spent on the release.
8. **The video is not in v1 (study Q5, path A).** v1 sells stamps; the video limit arrives with
   the export (T-105b-v2), which is additive because no one ever had a clean exported video. When
   it exists: **free** carries a **medium mark in the lower third** (5.2% of the frame in the
   mock-ups) plus a **2 second "Made with Bruma" end card** (the app's name from `brand.ts`; *Proa* when written, renamed by D-092); **paid** carries the small mark (0.9%)
   and no end card. Google's attribution stays visible in both. The project lead's test: *good
   enough to post online, but with an annoying watermark.*
9. **After the public release the allowance can only go up.** Five to eight is a gift; five to
   three is the rug pull. Starting at the low end is what keeps every later adjustment generous.

**In v1:** rules 1 to 7. **In v1.1:** rule 8.

#### Rejected, and why

- **A monthly subscription.** The app is used for one week of one holiday: a tourist either
  cancels after the trip or forgets and asks for a refund. komoot's move to a subscription is the
  category's warning. It also needs renewal state that "bought or not" does not.
- **€4.99.** Chosen in August to protect installs on a *paid* listing; under freemium the install
  is free at any price. **€7.99** was defensible, but at launch the app has no reviews against an
  incumbent at 4.8 stars. Revisit once reviews exist.
- **Three free stamps** (locks nearly everyone before the first evening), **one per category**
  (locks sooner in practice: the second viewpoint of the first morning), **keeping ten** (a
  hire-car visitor meets it on day 2 to 4, a hiker on day 4, most of the way through the trip).
- **Dropping the first-levada guarantee.** Recommended in the conversation, then reversed by the
  same reasoning: at five the original D-072 argument is stronger, not weaker, and it was already
  built and tested.
- **A huge watermark** (14.3%, tilted across the centre). The project lead's first idea; it risks
  people not posting at all, which stops D-013's distribution.
- **Showing the stamps in the paid video.** It would widen the gap between the two videos, but it
  adds work to the riskiest open spike, and the marks already separate them.
- **Rare stamp variants** (sunrise at Pico do Areeiro, a levada walked end to end). Complexity not
  needed now. Skipped, not ruled out.
- **A printable poster file.** Later, when the app is stable. **Hotel promo codes:** not now.
- **A tip jar, or a second product:** no. One honest price.
- **The study's storyboard review of the paywall moment** (Q3) was dropped by the project lead.

#### Answered 2026-09-25, for the execution plan

The plan (`docs/archive/monetization-execution-plan.md` §3) put nine questions, each with a recommendation;
the project lead accepted all nine:
- **OQ-1** Rank thresholds stay 1 / 10 / 25 / all; the rank counts what was collected, locked
  included, so it needs no link to the allowance.
- **OQ-2** Medals and the founder stamp do **not** count towards the rank or the *de 80* line;
  they have their own section in the passport.
- **OQ-3** One seal per municipality with **at least 3 places** (9 today), plus an **all
  levadas** medal. More category medals may be added later as content.
- **OQ-4** Tilt and shine on the **place card's stamp** and the **unlock screen's hero stamp**;
  the passport grid gets a static sheen.
- **OQ-5** Promo codes and testers' purchases count for the founder stamp, including those before
  launch: *bought before the window closes*.
- **OQ-6** The store listing says *one payment* without a number; Play shows the price.
- **OQ-7** *Apagar tudo* also erases the local copy of the unlock; it comes back from Google at the
  next launch online.
- **OQ-8** The project lead reads the Portuguese of the lock, offer and pending text aloud before
  it ships.
- **OQ-9** Medal and founder art drawn in-house from the stamp system, approved by eye through the
  preview renderer. Founder stamp: **the gold postmark**, chosen 2026-10-06 from three drawn designs
  (T-233); the set medals are still to be drawn (T-235).

**"Ruled out" is not "never"** (the project lead, same day): a subscription, ads, accounts and the
rest are a firm no today and can be reopened by a new decision. Rule 9 is the exception, because
it is a promise to existing users.

## D-090 — A quiet progress line on the home map, after WalkNYC (amends D-083, D-085)

**Status:** Accepted: the project lead asked for it, 2026-09-24: *"add progress on the home screen
like WalkNYC, but very subtle."* ⚠ **The drawing itself is Provisional**: the placement, the
wording, and no percentage are the assistant's choices, and nobody has looked at them on the phone
yet.

**The problem.** The second review (`docs/archive/app-review-2026-09-24.md`, N1) found the home map at 0
stamps saying nothing about what there is to collect. D-083 had taken the count off the passport
button, and D-085's rings came off the map the same day. D-085 wanted the map *"as quiet as
WalkNYC's"*, but WalkNYC's home is not silent: it keeps *"0 / 86 638 blocks · 0,0%"* and a bar
above *Start Walk*. Its quiet means no pins, not no progress.

**The decision.**
- One slim strip directly above *Começar passeio*: *"3 de 80 lugares"* in muted 14 dp type, and a
  3 dp bar under it that fills with the count.
- **Shown at 0 / 80**, because that is who it is for.
- Hidden only when there is nothing to count, or while a place card is open.
- Not tappable. A lighter shadow than the controls, because it is not one.
- Hidden from screen readers: the passport button already says the count, and D-083 keeps it said
  once.
- `progress/homeProgress.ts` is the pure half. `PrimaryOverlay` draws it and exports its height,
  which `NativeMapScreen`'s camera padding now includes.

⚠ **Amended 2026-09-25, the project lead, from drawn options:** *"I want the progress bar to not
be very visual, maybe make it more opaque just like WalkNYC."* WalkNYC's panel, sampled from the
review's screenshot, is a flat `#EEEFF2` on a `#F7F5F5` map with no shadow, its track `#E8DEF8`.
Now: `mapChrome.strip` `#EEEFF2` (1.00:1 against Google's light land), no shadow, the fill grey
(`stripFill` `#7C7C82`) rather than link blue, so the only coloured thing at the bottom is the walk
button. `contrast.test.ts` still requires the caption at body contrast and the fill at 3:1 against
its track and panel; the quietest grey that passes was chosen. Its place, between the stamp row and
the walk button, was already right.

⚠ **Amended again 2026-09-25, round 2:** the line counts **the municipality started and closest to
finished** when there is one (*Santana: 1 de 12 lugares*), and the island otherwise
(`homeProgress`, `suggestNextRegion`). *Centrar* joins its style: flat, the same grey, blue words,
32 dp seen and 60 dp to tap. Both are the project lead's picks from drawn options.

**Rejected.**
- **The count back on the stamp** (T-075's pill). D-083 took it off on the project lead's word.
- **A percentage, as WalkNYC shows.** For 3 of 80, *3,8%* is false precision beside a count a
  person reads at a glance, and the bar already says the proportion.
- **The strip as a tap target that opens the passport.** It would be a third bottom control and a
  mis-tap for the walk button, which is the one design brief §3.1 guards.
- **The rings again.** The project lead removed them the same day.

## D-091 — Billing is `expo-iap`, on the phone; RevenueCat rejected

**Status: Accepted 2026-09-25** by the project lead. Implements D-089's single purchase and D-084's
"public v1 ships with billing". Recommended in study Q8 (2026-09-24), checked there, and confirmed in
conversation after the RevenueCat alternative was laid out in full.

**The decision.** The app talks to **Google Play Billing** directly through `expo-iap`, an
open-source library with no server of ours or anyone else's in between. Payment, VAT and refunds
are Google's, as they must be on Play for a digital unlock. The user needs **no account with us**:
the purchase belongs to the Google account already on the phone, and comes back on reinstall or a
new phone.

**Checked (study Q8):** validated on Expo SDK 57 / React Native 0.86, which is this app; Play Billing
Library v9.1 against Google's floor of v8; active releases.

**What the build must prove, because no service does it for us:**
1. **Acknowledgement.** `finishTransaction` after granting, or Google refunds the purchase after
   3 days. A bug here silently refunds every sale; it is the line to test hardest.
2. **Pending purchases** (cash at a shop, slow cards): unlock only when the state is *purchased*.
3. **Offline.** Buying needs a network; the lock must say *you can unlock this later*, never fail.
   Once bought, the unlock is stored on the phone and holds offline. Query purchases at launch and
   on resume to catch one completed while the app was closed.
4. **Restore**, carrying the purchase time the founder stamp reads (D-089 rule 6).
5. **One exact version**, pinned and updated deliberately: the library releases often and has
   changed its API between versions.

**Accepted risks.** A refund may go unnoticed (Google reports refunds to a server, which we do not
have), and a rooted phone could fake a purchase. Each costs at most one €5.99 unlock. Verify the
refund behaviour with a test refund once the upload key exists (T-187). A small maintaining team:
if it is abandoned, `react-native-iap` or RevenueCat are the exits, and buyers keep their unlock
because it lives in their Google account.

**Rejected: RevenueCat.** A good product and the sensible default for most apps; it would handle
acknowledgement, refunds, fraud checks and library upgrades for us. Rejected because its strengths
fall on what Proa does not have (subscriptions, two stores, accounts) and its costs fall on what it
sells:
- its library **contacts RevenueCat at every launch and resume**, not only at a purchase, so the
  app would talk to a third party every time it opens;
- every buyer's purchase is recorded on their servers, which makes them a data processor to name
  in the privacy policy and the Data Safety form;
- setup gives them a Google Cloud service account with access to Play's financial data;
- dependence on a company's uptime, prices and ownership.
Its fee (free under $2,500 a month, then 1%) played no part.
**Also rejected:** writing a native Play Billing module ourselves (the same work as `expo-iap` with
none of its upkeep shared).

**Revisit if:** a subscription is ever added, or Play Console shows refund abuse that matters.
Switching is a code change, not a store change.

## D-092 — The app is called **Bruma**. The Play title is **Bruma: Madeira Levadas & Roads** (since 2026-12-01; first *Bruma: Madeira Walk Tracker*). (Supersedes D-074)

**Status: Accepted 2026-09-25** by the project lead, at the end of a long naming conversation.
**Not yet in code:** the rename is T-240. **Not yet cleared:** the trademark search (T-187) now
runs on *Bruma*.

**AMENDED 2026-12-01 by the project lead: the Play title is now *Bruma: Madeira Levadas & Roads*.**
They asked for *Bruma: Madeira Levadas & Roads Map* (34), over Play's 30 limit; *Map* was the word
dropped, keeping *Madeira* (the search word, rule 3 below) and adding *Levadas*, the island's other
big search term. This sets aside two things argued below: rule 1's *"the title never calls the app
a map"* is kept only by the cut, and the descriptor no longer says what the app does (where you
have been); the short description now carries that alone. The same day the Portuguese and
German titles were made to match: *Bruma: Levadas e Estradas* (25) and *Bruma: Madeira Levadas &
Wege* (29). Neither fits with both *Madeira* and the full word for roads (*Estradas* 33,
*Straßen* 32). Portuguese drops *Madeira*, since to a Portuguese reader *levadas* already means
the island; German keeps it, the search word for a German visitor, and says *Wege* (ways, paths).
The short descriptions followed in all three languages, naming levadas beside roads, and so did
the website's tagline. The German one lost *zu Fuß oder im Auto* to fit. The reasoning below is the
September choice, kept as history.

| | Value | Changeable? |
|---|---|---|
| **On the device**, under the icon | **Bruma** | ✅ any time |
| **Play title** (30 max) | **Bruma: Madeira Levadas & Roads** (30), since 2026-12-01; was *Bruma: Madeira Walk Tracker* (27) | ✅ any time |
| **Play short description** (80 max) | ✅ *"Every levada and road you travel in Madeira, highlighted. See where you've been."* (80), since 2026-12-01; was *"Every road you walk or drive in Madeira, highlighted. See where you've been."* (76), chosen 2026-09-26 | ✅, and A/B testable |
| **Package id** | **`com.proa.madeira`, kept** (project lead, 2026-09-25) | ❌ never, once published |

**Why Proa went.** It still felt wrong to the project lead five weeks on. It was chosen by
elimination (every argument in D-074 is a constraint it passes); a prow faces forward while the app
is about where you have already been; and English readers see "Pro-A".

**What the project lead set, in this order.**
1. **The core is knowing where you have been on the island, roads highlighted.** Not stamps, not
   navigation, and not "a map": the title never calls the app a map.
2. **The perfect name will not come, so the descriptor carries the meaning,** as WalkNYC's
   *"Track the blocks you've walked"* does. The descriptor must be understood on its own.
3. **The title says *Madeira*.** The app only works here; a title without it invites an install
   from Lisbon or Berlin and an uninstall. (Also the search word, as D-074 argued.)
4. **The name sounds the same in Portuguese and English.** This is what removed *Laurel*: "LOR-ul",
   "lau-RÉL" and "LAU-rel" are three different words for one app.

**Why this descriptor.** The three finalists were read for a second meaning:
*Walk & Map Madeira* reads as *walks and maps of Madeira*, a hiking guide, which is WalkMe's
product; *Track Madeira Walks* reads as *follow the Madeira walks*, the everyday name for the levada
trails. **Only *Madeira Walk Tracker* has one reading.** It is the least charming and the clearest.

**It lifts design brief §7.2's ban on *Track*/*Tracker*.** Google's background-location review
judges the prominent disclosure and the demo video, not the name, and "walk tracker" reads as a
fitness term. The honest cost: this weakens the reasoning that rejected *Rasto* (D-074). The
difference is that *Rasto* would have been the brand, where *Tracker* sits in a plain descriptor
behind *Walk*.

**Known weaknesses, accepted knowingly.**
- **The metaphor is half right.** *Bruma* is mist; the default map is light, with highlighted roads.
  The fog reading only holds in the dark souvenir style (`mapStylePreference.ts`). The project lead
  saw this and chose it anyway.
- **Bruma is also a Portuguese footballer.** Locals may think of him first.
- **Visitors will not know the word.** That is the descriptor's job.
- **"Walk" puts the listing next to WalkMe** in *walk madeira* searches, and driving is not in the
  title. The screenshots must show a record of your own trip, not a trail guide
  (marketing plan §2); the short description names driving.

**How the name was screened.** Play search only, top results, 2026-09-25: *Bruma* had no app of
that name. **Not checked:** the App Store, domains, EUIPO/TMview and INPI (T-187). European
Portuguese sets the pronunciation filter: an initial R is guttural (*Rumo*, *Rota* fail), S before a
consonant is "sh" (*Pista*, *Estrada*, *Vista* fail), a final E is silent (*Lume* fails).

**Rejected, with the reason** (the valuable part, as in D-074):
- *Laurel*: pronounced differently in each language; an app already named "Laurel", and Laurel.ai.
- *Palmo* (*palmo a palmo*, inch by inch): the best meaning, but English speakers drop the L as in "palm".
- *Poncha*: *Poncha da Madeira* is a PGI since 2014, and a drink's name on an app about roads you drove.
- *Tinta*: "Tinta: Private AI Journal" exists, and it means paint in Portugal.
- *Unfog*: "Unfog: a walking fog game" already exists. *Stamped.*, *Waymark*, *Afterglow*,
  *Rearview*, *Contrail* (a flight tracker), *Inroads* (a credit union), *Volta*, *Wend*,
  *Meander*, *Rove*, *Yonder*, *Vela*, *Nimbo*, *Odo* (a mileage tracker), *Fita*, *Bota*, *Tela*:
  taken on Play. *Anda* is Porto's transport app; *Andar*, *Bora!* (bike sharing in Viseu) and
  *Siga* are taken too.
- *Every Road*, *Ground Covered*, *Retrace*, *Landfall*, *Firecrest*, *Keepsake*, *Drawn*,
  *Byways*, *Hairpin*: English only, so they fail rule 4.
- *Walk Madeira* and any *Levada* or *Vereda* name: WalkMe's ground (marketing plan §2).

**Package id: ✅ kept as `com.proa.madeira`** (project lead, 2026-09-25, at the rename). Now that the
brand is Bruma, *proa* is a meaningless word in a web address; changing it would have orphaned the
P30's beta data. (The earlier recommendation was a neutral id that does not carry the brand.) It is invisible except in the Play web address. Changing it repeats
D-074's two silent consequences: re-restrict the Maps API key (the symptom of forgetting is a grey
grid) and `npx expo prebuild --clean`.

**Revisit if** the trademark search finds a conflict, or the five-person test the project lead
was offered (hear it once, write it down) shows locals hearing only the footballer.

### ⚠ Trademark and availability search on Bruma, 2026-09-25 (T-187): a blocking conflict

Run the same day the name was chosen, at the project lead's request. **Sources:** TMview (EUIPO,
INPI Portugal, OEPM, UKIPO, DPMA, WIPO, USPTO and the other EU offices), EUIPO eSearch for the
detail, the App Store in PT/GB/DE, Google Play, and RDAP for domains. Classes 9 (apps), 39 (travel),
41 and 42 (software). **A screen, not legal clearance:** TMview is not an official register.

**1. A live app with the same name and the same idea.** *"Bruma: Fog of War City Map"*, App Store,
by Andrei Fedoseev, released 2026-04-01, Health & Fitness, free with a Pro tier, in EN/FR/DE/PT/RU/ES,
with its own site (bruma.run). *"Walk to reveal it"*, background tracking, coverage percentages,
location kept on the device. Not on Play yet, and no registered mark found for it. ~~This alone
disqualifies the name~~ ⚠ **Overstated, corrected the same day:** it looks close to abandoned. One
version (1.0.1, 2026-04-04) and no update since, **one rating** across six App Stores, and bruma.run
answered 502 on 2026-09-25 (its domain is paid to 2027-03). No legal block from it; the risk is a
name collision if it revives or reaches Play.

**2. An EU word mark BRUMA** (EUTM 006378988), registered 2010, renewed 2017, expires 2027-10-19,
owned by Allegra Europea Holding S.A. (a Madrid real-estate holding). It covers class 39 *travel
arrangement* and class 42 *design and development of computer hardware and software*; no class 9.
Also held as a Spanish and a UK mark. Probably unused for software or travel, which makes it
vulnerable to a non-use action, but it is a word mark identical to ours on the services nearest
an app.

**3. Minor:** *Bruma Viajes* and *Viajes Bruma Travel* (Spain, travel agencies); *Kebruma*
(EU/UK, class 9: GPS apparatus and activity trackers); *Festival Ilhas de Bruma* (PT). In Portugal,
*Ilhas de Bruma* is the Azores, from the song of that name, so the word leans Azorean.

**Domains:** bruma.app and bruma.com are registered; bruma.pt and getbruma.app were free.

**The fallbacks, screened the same way:**
- **Proa: the cleanest.** No EU mark. Portugal's PROA is architecture and design (class 42,
  figurative). Spain's PROA word mark covers software design, owned by the Spanish society of
  infectious diseases (PROA is their antibiotics programme), which is also why the App Store has
  PROA medical and education apps. Germany's is M&A consulting. No travel or walking app.
- **Palmo: weaker.** An EU figurative PALMO in classes 2, 9 and 35 (a Spanish toner supplier; the
  class 9 heading reads wide), and on the App Store a *Palmo* health and fitness app and a *Palmo*
  budget tracker.

**Status:** the name decision is the project lead's to revisit; D-092 stands until they do.

**✅ Kept, 2026-09-25.** Told the app looked abandoned, the project lead asked whether it was a real
problem; on the corrected reading (above) they chose to **keep Bruma**. Accepted risks: the dormant
app reviving or reaching Play, and EUTM 006378988. On that mark: it covers class 42 software design
and class 39 travel arrangement but not class 9, it is over five years old so it must be in genuine
use to be enforced, and a real-estate holding probably has not used it for either. That is an
argument to make if challenged, not a certainty, hence the attorney's view (T-187).

**Registering Bruma: ✅ decided 2026-09-25, not now.** The project lead will not register it before launch; revisit once real downloads show the name is worth protecting. (The question as it was put:) Using an unregistered name is
lawful; registering buys priority over anyone who files later and standing in a store takedown
dispute, and it also makes the filing visible to Allegra. Official fees found 2026-09-25: EUIPO
**EUR 850** for one class online (EUR 50 the second, EUR 150 each after); INPI Portugal about
**EUR 124** for one class online before its fee update of 2026-07-01, so check the current table.
The EUIPO SME Fund's 2026 voucher (75% back, up to EUR 700) is **exhausted** for 2026.

## D-093 — The map lights the roads and paths travelled, matched on the phone (supersedes D-082; reverses D-032's deferral of matching)

**Status:** **Accepted**, the direction: the project lead, 2026-09-27, chosen from the options put
to them (*"Roads and paths travelled"*, and *"Roads, paths and levadas"* for the network). ⚠ **Every
threshold is Provisional:** tuned on synthetic trips over the real network and on the P30's desk
data, never on a real outing on Madeira (T-246 is that outing).

**What prompted it.** Asked three times: *"I want the app to only highlight the real roads which you
can see on Google Maps"* (2026-09-22); *"the highlighted lines are just random and not on the
street"* (2026-09-26). The store listing promises it. `docs/archive/map-lines-problem.md` measured why the
GPS line could not: a phone at rest drifts smoothly 20 to 110 m along lines nobody walked (0.8 km
drawn in one night on the desk), holes are bridged by chords, and a line of fixes is at best as close
to the street as the GPS was. The lead pointed at **WalkNYC**, which is this product for New York:
it ships NYC's streets as 86,638 blocks (an 11.6 MB asset) and, from its matcher's defaults, lights a
block once four fixes lie within 20 m of it and cover 40% of it, on the phone, with a motion gate and
a transit filter.

**Decision.**

1. **The map draws roads, not fixes.** The trip's fixes are matched to OpenStreetMap's road and path
   network and what is drawn is the road's own shape, only the stretches travelled. Nothing is drawn
   where the phone lay still or no road or path matched (a beach, a square): that is the honesty
   contract, in place of D-032's *"the phone's positions"*.
2. **The network ships as content** (`content/roads.json`, D-017): every road, service road, track,
   footway, path, steps and levada channel of the archipelago, 59,216 edges, 6,539 km, 2.7 MB (1.5 MB
   compressed). Built by `tools/build-roads.mjs` from the dated Portugal extract already on disk,
   with a dependency-free PBF reader (checked against the Overpass survey of the same date: 50,943
   highway ways against 50,946, 604 tunnels exactly). Left out on purpose: separately mapped
   **sidewalks and crossings** (a walk along a street lights the street Google draws), parking
   aisles and driveways, areas, private service roads, levada channels inside tunnels.
3. **Matching runs on the phone, offline, from the raw rows** (D-010 untouched): a hidden Markov model
   (Newson and Krumm 2009) with routes between fixes by bounded Dijkstra, so a tunnel is lit from a
   fix at each portal. Four rules on top of the textbook, each added because a measurement or a
   drawing showed the need:
   - **A motion gate from the receiver's own speed** (`motionGate.ts`). GNSS speed is Doppler, not
     derived from positions, and multipath barely moves it: on the desk, drift 20 to 40 m out had a
     median reported speed of 0.14 m/s. The gate takes the median over ±30 s, so a lone wild value
     (measured: 1 to 9 m/s, one at a time) cannot move it. ⚠ Android writes **exactly 0 for "no
     speed"** (243 such fixes, all network, ±12 m or worse): those are not votes.
   - **Routes bounded by the reported speed** (1.5 × the fastest nearby, plus 2 m/s): without it a
     wild fix was reached by a detour out along a side street and back.
   - **A fix that is the only evidence for a 40 m detour is dropped, on foot only.** Tried on drives
     too, it cost automatic drives a third of their length, even scaled to distance.
   - **Motorway and trunk carriageways are one-way.** The VR1 is two one-way roads 15 to 30 m apart;
     undirected, a drive lit the opposite one (precision 92% before, 99.8% after). Streets stay
     two-way: people walk them both ways.
4. **Exports are clipped at the mask circle, geometrically.** The share card and the film are built
   from the masked export trace and then cut exactly where they cross `MASK_RADIUS_M`, because the
   matcher would otherwise route a gap along the very street the mask hides. A test proves the
   unclipped route does cross the circle and the clipped one does not. (The old straight line had a
   small version of the same leak: a chord across the circle.)
5. **Round joints and caps** (`app/patches/expo-maps+57.0.1.patch`; expo-maps is now built from
   source so the patch compiles in). Closes T-168's miter-spike question at the root.

**Measured on synthetic trips over the real network** (`node tools/eval-matching.mjs`, 16 seeds,
time-correlated GPS error with outliers; recall = the true route lit, precision = lit road that is
right): Funchal outing walk 97.8% / 99.5%; automatic 30 s walk 83.8% / 94.7%; noisy old town 85.3% /
91.5%; town drive 96.7% / 98.8%; automatic drive 92.7% / 96.3%; VR1 with tunnels, no fix underground,
97.9% / 99.8%; levada under canopy 98.6% / 98.1%. **On the P30's real desk data the map lights 11 m
and 0 m where the old line drew 0.8 km and 0.3 km.** ⚠ These say the matcher does what it was built
to do on a model of GPS error. They do not say what Madeira's GPS does.

**On the P30, same day** (field build, a probe database of four synthetic trips over real streets
added to the phone's real desk trip, then the real database restored byte for byte):
- **The lines sit on Google's streets at street zoom** in central Funchal (Rua do Pina, Via 25 de
  Abril, Rua João de Deus): OSM's and Google's geometry agree within a few pixels there.
- ⚠ **Tunnels drawn at full strength read as random lines** (straight strokes under Funchal where
  Google shows no street). **They are drawn faded now**, the core colour at about a third opacity, as
  Google draws its own. A straight line that remained is real: *Caminho do Comboio*, the old Monte
  railway, a residential street.
- **Cost, measured:** the network decode is about 800 ms of work (1,241 ms before it was rewritten
  for Hermes), now in 12 ms slices so the screen keeps answering; matching was 1.6 ms a moving fix in
  one block, now about 0.9 ms and sliced. **Chains are kept in `matched_chain`** so a cold start
  matches only what is new: second cold open, 4 chains reused and 1 rematched in 67 ms, the same
  37.7 km lit. Resuming is exact, not approximate: it restarts only where the matcher itself started
  a chain at least a minute before the newest fix (`chainStore.ts`); a test matches a day visit by
  visit against all at once. The first rule tried (keep all but the last chain) was wrong and that
  test caught it.
- `tools/smoke-release.mjs`: every screen opened, the replay included, nothing crashed.

**Alternatives rejected.**
- *Keep the GPS line and tidy harder* (direction A of the brief). No position-only rule separates
  drift from a slow walk, and the lead asked for streets, not a tidier line.
- *Google Roads API.* Sends the trace to Google (D-001, CONTEXT §2.5), costs per call, needs the
  network, and snaps to roads only: a levada walk would be drawn on the ER-101.
- *Snap only to the shipped levada courses* (D-082 tier 3). Does nothing for streets or drift.
- *WalkNYC's rule as it is* (whole block lit from 40% coverage). Right for Manhattan's short
  straight blocks; Madeira's edges run to kilometres of mountain road, where a whole edge lit from
  40% claims road nobody drove, and a coverage count cannot bridge a tunnel. The stretch travelled
  is drawn instead.
- *`ACTIVITY_RECOGNITION` for the motion gate* (direction B). A new permission prompt and a privacy
  line, when the speed already on every fix does the job.
- *A SQLite R-tree* (ARCHITECTURE §4). A 100 m grid over typed arrays is enough at this size and
  needs no schema.
- *Overpass for the network*, as `build-levadas.mjs` does. It changes under you and depends on a
  shared service; the extract on disk is dated and reproducible.

**Still open.**
- ⚠ **The field outing (T-246):** a walk in town (once as an outing, once on automatic recording)
  and a drive through a VR1 tunnel. It answers whether dense fixes sit on the street, and tunes every
  threshold.
- **Automatic recording samples a walk every 30 s at balanced accuracy**, the matcher's weakest case.
  An outing records at 10 s. Whether automatic recording should sample denser is T-034a's question,
  now with a reason.
- **Stacked roads** (VR1 over ER-101) rely on route continuity alone; no barometer is captured.
- **The share card draws tunnels at full strength.** The map and, since the same day, the film fade
  them (the flag travels `TraceSegment.tunnel` → `DrawnSegment.tunnel` → `Frame.tunnels`).
- **A cold start still spends about 1.4 s preparing the network** before the first line appears
  (sliced, so the map answers meanwhile). Keeping the decoded arrays on disk would remove it.
- **ODbL.** The app now credits OpenStreetMap (Licences). Shipping a derived database also asks that
  it, or the means to rebuild it, be offered under the ODbL; the build tool and the dated extract are
  the means. How to publish them is the project lead's call.

**Supersedes** D-082 (cleanup is no longer what the map draws, the line-weight question dissolves on
road geometry, and levadas are in the network). **Reverses D-032 in part:** its v1 scope stands
except that matching is in, as the lead asked. D-002's *"highlighted roads are decoration"* has not
described the product since D-071; this makes the code agree.

## D-094 — The phone's motion sensors are a second witness for the map, and the island's cable cars are in the network

**Status:** **Accepted**, the direction: the project lead, 2026-09-27 (*"Yes, all three uses"*, asked in
onboarding after location), with the standing instruction that **WalkNYC is the minimum, not the
model**, and that Madeira's quirks need flexibility. ⚠ Every number below is Provisional until the
field outing (T-246).

**What prompted it.** The lead pointed out that WalkNYC requests and uses physical activity data as a
redundancy. D-050 had switched our sensor capture off because *"nothing in v1 reads it"*, and
`withoutUnusedPermissions.js` stripped `ACTIVITY_RECOGNITION` *"until v2 has something that reads
it"*. D-093 made v1 that consumer.

**Decision.**

1. **Android's Activity Transition API**, through a local Expo module (`app/modules/activity-transitions`):
   still, walking, running, cycling, in a vehicle, entered or exited. Transitions, not a stream: the
   low-power motion sensors report changes and wake nobody between them. A receiver queues them to a
   file whether or not JavaScript runs; the recorder drains them into `activity_event` (migration 4,
   in erase-all) and labels each fix's `activity_type`. The matcher relabels from the stored events at
   match time, because a transition can arrive after the fixes it applies to.
2. **Three uses, each a weight and never a filter:**
   - *Motion gate* (`motionGate.ts`): **still** vetoes a slow median speed (drift) unless the receiver
     clearly measures motion (≥ 2 m/s: the label lags a car pulling away); with no speed at all, a
     moving label decides before the positions do.
   - *Mode-aware matching* (`mapMatch.ts`): footways, steps and levada paths cost 6× for a car; the
     VR1 and trunk roads cost 6× on foot. A candidate of the wrong kind starts 1.5 log-units less
     likely. A walking label is ignored where the receiver measured over 25 km/h.
   - *Recorder*: **in a vehicle** switches automatic recording to the driving rate at once, instead
     of waiting to prove 25 km/h, which Funchal's traffic never does. Only ever denser, never sparser.
3. **Aerial lifts are in the network** (kind `a`, 7 km, 11 edges: Monte, the Botanical Garden,
   Garajau, the fajãs), drawn faded like tunnels. The Monte cable car crosses Funchal at about 5 m/s;
   without the cable, a ride matched **2.2 km of streets under it**; with it, the 3.1 km cable.
   "Tunnel" became **"faded"** in the code: underground or overhead.
4. **The permission is optional and asked once**: in onboarding right after location, and once on
   the next open for anyone past onboarding. "Not now" is an answer. The privacy policy says what it
   is for (and lost an untrue sentence: it claimed the app records step count and air pressure, which
   D-050 had stopped).

**Measured (synthetic trips over the real network, 16 seeds; recall / precision):**

| | labels off | labels right | labels **wrong** |
|---|---|---|---|
| automatic drive (30 s) | 92.7 / 96.3 | **94.3 / 97.5** | 92.7 / 96.3 |
| town drive (15 s) | 96.7 / 98.8 | 96.9 / 99.1 | 96.7 / 98.8 |
| VR1 with tunnels | 97.9 / 99.8 | 97.9 / 99.8 | 97.9 / 99.8 |
| levada under canopy | 98.5 / 98.1 | 98.5 / 98.1 | 98.2 / 95.5 |
| old town walk, noisy | 85.3 / 91.5 | 85.3 / 91.5 | 76.7 / 85.6 |

⚠ **The wrong-label column is why the design is what it is.** The first version multiplied the cost
into the distance and then checked plausibility (*could you have got there in that time?*) against
that cost, so a dear road became an impossible one: a VR1 drive labelled *walking* lit **0%**, a levada
labelled *driving* 24%. The search is now ordered by cost but bounded by real metres; the rescued
figures are the ones in the table. What still costs is a *driving* label on a walk through the old
town, which speed cannot disprove.

**Alternatives rejected.**
- *A hard mode filter* ("a car is never on a footway"). Perfect until the label is wrong, and then it
  deletes a journey.
- *A periodic activity stream.* A wake-up every interval for a signal that changes a few times a day.
- *The step counter as well.* Same permission, and the levada-under-canopy fallback it would feed
  (ARCHITECTURE §8.4) is real; but reading Android's cumulative counter across suspended batches needs
  more native work. Next, if the outing shows canopy gaps (T-248).
- *Writing to SQLite from the receiver.* expo-sqlite owns the connection; the file queue is the
  pattern T-210 already uses.
- *Ferries in the network.* OSM's ferry lines are approximate and a ship's fixes sit far from them;
  nothing would match.

**Still open.** Whether the transitions arrive reliably on EMUI with the app in the background (the
first real check is the P30 after the lead grants it); the label's lag measured on a real drive;
the German copy (T-160a).

---

## D-095 — The map says when automatic recording works, warns in WalkNYC's banner when it does not, and its controls are drawn at WalkNYC's size

**Status:** **Accepted**, the project lead, 2026-09-27: *"7A and 6B with the rework 8C"*, then *"re-work
the size of things too … WalkNYC size gives a more clever feel"*, and the same for Settings (*"not
the icon, but the text and figures"*). Chosen from drawn options (`tools/out/screen-options-3.html`
and `-4.html`). Amends **D-087 §4** and **D-090**.

**What prompted it.** With automatic recording running, the lead asked *"do I need to click
Começar passeio?"* and found the screen *"a bit confusing"*. D-087 §4 had the map speak about
automatic recording only when something was wrong, as WalkNYC's does, so when it worked nothing
answered the question. WalkNYC has the same blind spot (teardown item 17).

**Decision.**
1. **A status line when it works (6B).** *"● A registar automaticamente"* takes the progress
   line's place while automatic recording is allowed, has "all the time", and fixes are arriving
   (`recordingStatus`, `recorderControls.ts`; evidence only, T-174). The button is unchanged. The
   count stays in the passport and on the passport button's spoken label. A test holds that the
   status line and a notice are never shown together.
2. **The notice in WalkNYC's shape (7A with 8C).** Amber `#FFB300` with near-black ink (9.7:1), a
   warning sign, full width under the settings control. The consequence first, *"O registo
   automático está desligado"*, then *"Toque para escolher “Permitir sempre”"*. The tap goes
   **through Play's prominent disclosure to the phone's own choice** (T-121: a direct ask is not
   allowed), where WalkNYC's opens the app info page and leaves Permissions, Location, Allow all
   the time to find. If the phone will no longer ask, the tap opens the app's settings page.
   *"Nada registado há …"* takes the same banner, with *"Toque para reiniciar o registo"*.
3. **Sizes measured against WalkNYC on the P30, targets unchanged.** Walk button 60 → 52 dp drawn
   (theirs 53), label 17 bold → 16 semibold (theirs 16); settings circle 60 → 44 dp (theirs 40);
   progress line 41 → 37 dp. Settings: row labels 17 → 16, the language value on one line at 14,
   the tier chooser 54 → 44 dp, icons 24 → 22. **Every tap target stays 60 dp** through hitSlop
   (D-015), as *Centrar* already did. New token `fontSize.label` = 16.

**Not done, and why.** WalkNYC's small type is about 12 sp (the progress line, the banner's
second line, Settings' footnotes). Ours stops at **14**, the floor `accessibility.test.ts` holds for
an older reader outdoors (D-015, CONTEXT §6.5). Going below it would reverse part of D-015 and is
the lead's call, not made here.

**Rejected.** 6C (a secondary *Começar passeio* explaining itself) and 6D (no button, automatic
walks): D waits on T-246's measurement of how much of a walk's start automatic recording misses.
8A and 8B wordings: A named the cause, not the consequence; B's tap did no more than WalkNYC's.

**Still open.** The notice's tap is untried on a phone without "all the time" (the P30 has it); the
lead's outing (T-246) decides whether 6D becomes possible.

**Amended 2026-10-31 (T-297, E5 of the 30 Oct review, fix plan A2):** with **no location at all**
(refused or never asked), the banner no longer offers *Permitir sempre*. It says *Nada está a ser
registado* and its tap asks for location while the app is in use, the same ask as the main button
(`needs-location`, `permissionNoticeLines`). Android cannot grant *all the time* before while in
use, so the old tap led nowhere useful. The *Permitir sempre* banner is unchanged for
`while_using`. Both asks open the app's settings page when the phone will no longer ask.

## D-096 — A new stamp is said when it is earned: a quiet notification, and a pop-up on the map

**Status:** Accepted 2026-10-04, on the project lead's instruction. Amends D-011.

**Decision:** The recorder's background batch runs the award pass, at most once a minute, after
everything else it does. A stamp earned since the last pass is announced once:

- **while the app is closed, by a notification on its own channel** (`stamp-messages`, low
  importance: in the shade, no sound, no vibration, no banner), titled *"Novo selo: {local}"*;
- **when the map is next on screen, by a pop-up** with the stamp drawn large on the passport's
  dark page, *Ver no passaporte* and *Fechar*.

Each has its own record (`stamps_notified`, `stamps_shown`), seeded on its first run with every
stamp already earned, so an update never announces a backlog. A stamp the free tier withholds is
named and drawn muted, with the sentence that says it is kept; the award pass itself still never
reads the free tier (`freeTier.ts`).

**Why:** on 2026-10-04 the project lead earned Câmara de Lobos at 16:26 and found it at 16:38,
when they happened to open the app: *"15 min in Câmara de Lobos to get the stamp is a lot"*. The
rule had asked for three minutes; the quarter of an hour was the app not looking. And a stamp
found later in a list *"doesn't feel special"*.

**What it costs D-011.** D-011 capped the app at two notifications per trip and the privacy policy
promised it. Both are changed: the policy (both languages) now says stamps are announced quietly
and can be switched off. The trip's two messages keep their own channel and budget, so silencing
stamps cannot silence the health check (D-087 §5's reason for that channel).

**Alternatives considered:**
- *Keep D-011 and show only the pop-up.* Rejected by the project lead: they want to know at the
  place, not later.
- *A sound, or a heads-up banner.* Rejected: "discreet" was the instruction, and a beep on every
  viewpoint of a driving morning is the nagging D-011 was written against.
- *Run the award pass on every batch.* Rejected for an unmeasured cost every few seconds while
  driving; once a minute adds at most a minute to a three-minute rule.

**Unmeasured:** the award pass's cost in the background batch on a phone.

## D-097 — The paywall asks, and keeps asking where it is useful

⚠ **Amended 2026-10-31 (T-307, the lead's pick E from `tools/out/consistency-options-2.html`):
gold is what you buy or earn, blue is for getting around.** The unlock sheet's buy button becomes
the gold button (`reward.goldButton`, ink 9.44:1) and its ticks gold (`reward.goldInk`), as the
new-stamp pop-up, the medals, the badge and the passport's reminder already were; the violet panel
stays. Links and chevrons stay blue. The lead saw two rounds of recolouring (D-080's dark page and
this violet included) and kept today's grounds; only the accents change.

**Status: Accepted 2026-10-05** by the project lead; the design is chosen from drawn options
(`tools/preview-unlock-options.mjs`, `tools/out/unlock-options.html`). **Supersedes T-157's rule**
(*said once, quietly, never a notification, never a repeating banner*) and the reading of D-089 that
made the Settings row the only standing way in.

**The decision.** After the first real purchase on the P30 the project lead found the unlock
pop-ups *"a bit weak... too boring"* and asked for them to be *"way more appealing"* with *"more
aggressive"* text, for a reminder *"on the main page or the passport page"* after a first *Not
now*, and for the new-stamp pop-up to be *"more extravagant"*: *"We need to step up the game."*
On T-157's rule: *"I don't agree with this anymore."*

**What changes:** the unlock sheet's look and copy; a standing reminder on the passport and the
map while stamps are locked; the new-stamp pop-up becomes a celebration and, for a locked stamp,
offers the unlock there.

**Lines kept, and why each is worth more than the sale it might add:**
- **Nothing false.** No invented countdown, no "only today", no scarcity that is not real. The
  founder window (D-089 rule 6) is real urgency and may be used once it is set. Play rejects
  misleading purchase flows, and a "scammy" review costs more than one sale.
- **No purchase notifications.** Notifications stay for the trip and for stamps (D-011, D-096).
- **The map's roads stay clear.** The lit roads are the product; a reminder there is a mark on the
  passport button, not a banner over the map.

**Alternatives considered:** keeping T-157 (rejected by the project lead); a banner across the
map (rejected for covering the product itself); a purchase notification after N stamps (rejected:
uninstall risk, and D-011's budget).


**Amended 2026-10-31 (the lead's answers of 30 Oct to Q2 and Q3 of `docs/archive/fix-plan-2026-10-30.md`):**
- **R2, the gold count on the map's passport button, is drawn, not a button** (Q3 b, T-301). It was
  its own 31 × 26 dp target opening the unlock sheet, on the corner of the passport button, so a
  tap there was a guess between two things. Now a tap anywhere on the stamp, badge included, opens
  the passport, whose banner (R1) sells, and the button says the count (*Abrir o teu passaporte,
  9 de 81 lugares visitados, 4 carimbos à espera*).
- **Sheet A's button says what it buys and what it costs** (Q2 b, T-302): *Desbloquear o
  passaporte · 5,99 €*, with or without stamps waiting, was *Ver os meus carimbos · 5,99 €*.
  Offline it says *É preciso internet para comprar* and a tap tries again (Q2 c's offline line).
  ⚠ Offline means Play answered with a network code; which code a phone with no network gets
  from the price lookup has not been measured (the mapping was written before any phone ran it).


**Amended 2026-11-23 (T-319), the project lead:** the card with a list "has too much information
and is less visual". Six directions were sketched with the real art (`tools/out/paywall-options.html`);
the lead liked five and dropped today's and the grid, and asked for them together. So the sheet is
**one full screen, swiped**: the bottom never moves (dots, launch price, gold button, *Agora não*,
the X top right), and above it pages of one picture and one line each:

1. **Your stamps.** Opened from a tapped stamp (the passport's card, the new-stamp pop-up): that
   stamp half frosted, half in colour, padlock on the seam. Otherwise one of the user's stamps in
   colour with the others frosted round it; with nothing waiting, a few places in colour.
2. **Your island.** The main island's municipalities, lit where the user has been
   (`passport/islandMapArt.ts`, framed on each municipality's largest polygon).
3. **Your medals.** The five content medals furthest along. ⚠ The first sketch drew five
   *category* sets; content has ten municipality medals and one for levadas, so the page shows
   those. The sketch was wrong, not the content.
4. **Founder**, only while its window is open.

A page exists only for what the app has (no medals in content, no medals page). Copy reuses the
lead's lines where one survived. The button turned gold (was blue) to match the stamps.
*Rejected:* the grid sheet (C), the lead's least favourite; one page only, which cannot show
every feature without a list.
## D-098 — The Portuguese speaks to the user as *tu*

**Status: Accepted 2026-10-06** by the project lead (execution plan, decision L1). Built in T-255.

**The decision.** Every Portuguese string the app shows (`strings.ts`, the notifications, the
privacy policy, the store listing) addresses the user as *tu*. German stays *Sie*; English is
unaffected.

**Why.** The third review (F1) found the app in two voices: first run and the paywall in *tu*,
the passport, Settings and the notices in *você* (*Ver a sua viagem*). *Tu* is the voice of the
newest and best screens, the one the lead wrote the paywall in, and the warmer one for a holiday
app. Two voices read as two authors.

**Alternatives considered:** *você* throughout (rejected: colder, and it would mean rewriting the
screens the lead approved most recently); leaving the split (rejected: a craft and localisation
defect the review scored).

## D-100 — The developer collects no data from users, for now

**Status: Accepted 2026-10-07** by the project lead (*"A, at least for now"*).

**The question.** The lead wants data *"for feedback and to upgrade the app"*. Option A keeps the
promise the listing leads with (the trip never leaves the phone, no account, no server, nothing of
ours collected) and gets feedback without collecting; option B adds anonymous usage analytics.

**The decision: A.** Feedback comes from what needs no collection by us: Play Console's Android
vitals (crashes, freezes, battery, gathered by Google Play for every app), ratings and reviews,
the opt-in *Enviar um registo* (D-069), and *Enviar opinião*, which opens the user's own email
to the developer with the build in the subject.

**Why, and what was rejected.** B would end the headline promise and rewrite the policy, the
listing and the Data safety form in three languages; make the lead a GDPR controller of the users'
data (consent, deletion requests, breach duty); add a service to run and pay for and a new Play
review; and at launch, with few users, give numbers too small to decide anything. **Reopen** when
there are a few hundred users and a question only numbers can answer, and then only as an opt-in,
off by default, with the policy and store forms changed before the build ships.

**Follows from it.** Data safety (T-268): shared **No**, users can request deletion **No** (the only
collected data is the Maps SDK's, held by Google). The listing's *"no analytics of our own"* stays
true.

## D-099 — Watching a trip, WalkNYC's way: a viewer by day, a timelapse, a picture to share

**Status: Accepted 2026-10-07** by the project lead. Built in T-253 and T-253b.

**The decision.** "Ver a tua viagem" opens a **trip viewer** modelled on WalkNYC's walk viewer:
a still map framed on one **day** (the lead's option B of three drawn; a holiday day is the nearest
thing to a WalkNYC walk), that day's roads bright over the rest of the trip pale, a dark time tag
on each stamp earned that day, a round back button, a "Dia 2 de 2" pill, and one card at the
foot with arrows between days and the day's figures. Beside the back button, **▶ opens the
timelapse**, WalkNYC's *Replay* (seen on the lead's iPhone), always on the dark map (⚠ **amended 2026-10-11:** always on the light
map, the lead's choice; the app has no dark mode elsewhere). **Partilhar**
sends one PNG, as WalkNYC's does: the whole trip drawn from the masked roads (D-040), Google's
snapshot of the map under the stamp tags and a card with the dates, the figures and a line about
the app.

**Not copied: S and E.** WalkNYC marks where a walk began and ended. A Bruma day begins and ends at
the hotel, which nothing shared may show, so the tags go on the stamps instead.

**How it was decided.** WalkNYC was studied on a Play Store emulator with a fake Manhattan walk
(`tools/out/walknyc/`), and the options drawn on the lead's real trip
(`tools/preview-trip-viewer-options.mjs`). The Android walk viewer is a still picture; the iOS app
also has the timelapse, which is why the animated film was kept rather than removed.

**Costs taken.** The map's gestures are off in the viewer (the tags are placed by this app's own
projection); a share waits 1.5 s for map tiles rather than a signal, which expo-maps does not give;
`takeSnapshot` is a native addition in the project's expo-maps patch.

**⚠ Amended 2026-11-23 (T-327): the viewer's Partilhar is removed**, on the project lead's word
(*"Yes, remove it"*). On the P30 the picture came out as the roads on black, the map not loaded
when the 1.5 s guess ran out, and Huawei's share sheet offers no way to keep it in the gallery.
The phone's own screenshot does the job better: the real map, straight into the gallery. Lost: the
line about the app, and the hotel mask (a screenshot is the user's own choice of what to show).
*Horas* takes Partilhar's place, top right. **24 Nov: the passport's Partilhar removed too** (the
lead: *"remove the passport share too"*), so no picture of the map leaves the phone any more;
the trophy card's share (a stamp, no map) is hidden, its code kept behind `SHOW_SHARE`. `takeSnapshot` stays in the expo-maps patch, unused, rather than
reopen the patch for it.

## D-101 — One distance: road lit, each road once

**Status:** Accepted — the project lead, 2026-10-09 (L6 in `docs/archive/bruma-score-and-plan-2026-10-09.md`):
*"show only km de estradas acesas"*.

**The problem.** The app showed two distances. The passport said *47 km de estradas acesas* (each
road once); the trip viewer's day said *Percorridos* and the home *14 km hoje*, both trip meters that
counted a road driven twice twice. On the P30 a day read 60 km beside a trip of 47, which looks like
an error, and the interim review (F3) scored it as one.

**The decision.** Every distance is road lit, each stretch once (`roadTrace.onceEachStretch`): the
home's *hoje*, each day in the viewer, and the trip, which is the passport's own figure from the same
calculation. A day is never larger than its trip.

**Rejected.** Keeping travelled distance with a clearer label (*percorridos, contando repetições*): a
second number is a second thing to explain, and the lit roads are the product.

**Cost.** Someone who drives Funchal and back sees half what a trip meter would say. That is the
measure the app is about, and the label says so.

## D-102 — Google's map pins: businesses off, attractions kept

**Status:** Accepted — the project lead, 2026-10-09 (review F6, option B of three drawn on the P30).

**The problem.** Google's points of interest crowded the home and the trip viewer (F6). In August the
lead kept them all for the "Google OEM feel" (D-070 amended 2026-08-19); WalkNYC, the benchmark,
also keeps every pin.

**The decision.** `mapClutter.GOOGLE_POIS = 'attractions'`: shops, restaurants and hotels hidden,
pins and footprints; museums, gardens, viewpoints and parks kept as Google draws them. Transit and
road shields stay hidden as before. One rule list feeds the light map, the authored night style and
Google's own dark map, so the two styles agree.

**Rejected.** All pins (A): closest to WalkNYC, but at street zoom in Funchal the shop pins sit on
the streets the user walked, which are the product. No pins (C): the cleanest, and the least like
Google's map.

**Amended 2026-12-06 (the project lead, T-348): option C, no pins.** The check-up of 6 Dec saw the
kept attractions in the trip viewer beside the day's road (a camera on Cristo Rei do Garajau,
*Quinta Splendida Botanical Garden* in English) reading as Bruma's own places, while Bruma's places
draw no pin there (T-303 open). Told it reversed this decision and its OEM-feel reason, the lead
chose to hide them all. `GOOGLE_POIS = 'none'`: every Google pin and name goes on light and dark
alike; park and attraction shapes keep their green. Seen on the P30's trip viewer.

## D-103 — Buttons stay three colours, each with a reason

**Status:** Accepted — the project lead, 2026-10-09 (review item E), after seeing the home, a place
card and the unlock sheet on the P30 three ways: as today, blue everywhere, green everywhere.

**The decision.** No change: green for *Começar passeio* (red for *Terminar passeio*), blue for every
other main button, gold for the stamp pop-up and the trophy. The review's "one button treatment"
is answered by the rule, not by one colour.

## D-104 — The lit roads are deep orange, and thinner as the camera zooms out (supersedes D-056)

**Status:** **Accepted**, the direction: the project lead, 2026-10-10 (*"Go ahead with step 1"*),
after a session of drawings over the P30's own screenshots and WalkNYC's. ⚠ **The colour and every
width are Provisional** until a walk in a town and three screenshots outdoors (island, town, street).

**What prompted it.** The lead, before walking in Funchal with the app: *"I believe it will be just a
clutter of blue everywhere."* Measured, it would have been. Google draws a polyline at the same pixel
width at every zoom, so the 4 dp line that sits on a street at zoom 16 is about 200 m of ground wide
at the island view; Caniço was already one knot there, and a town centre walked end to end (drawn
from `content/roads.json`) became a solid disc that hid the town's name.

**Decision.**

1. **Width by zoom, in steps** (`map/traceWidth.ts`): 4 dp from zoom 15 (unchanged where *Centrar*
   lands), 3 dp from 13.5, 2.5 dp from 12, 2 dp below. Steps, so the polylines are handed to the map
   again only when a pinch crosses one (T-254). Home map only; the trip viewer, film and share card
   keep their widths.
2. **Deep orange** (`#B33A0A` light, `#FF9A3C` dark, and the share card's trace with it). Blue was
   chosen in D-056 as *"what every maps app draws your path in"*; since D-093 the lines are roads
   covered, not a path, and on Google's map blue collided with Google's own location dot (colour
   difference 15: the dot vanished in the Caniço knot), Google's route line, its sea and its slate
   blue motorways. The orange keeps the blue's contrast margins (5.00:1 land, 3.42:1 water on the
   MapLibre style; 5.56 and 3.81 on Google's) and is 121 from the dot.

**Alternatives rejected.**
- *Keep blue, only thinner.* Fixes the clutter, not the dot or the route reading. The lead, on the
  first sketch: thin ink *"looks like the blue line but grey"*.
- *`#DE6E0A`*: 2.9:1 on forest, 2.1:1 over the sea. *`#C2410C`*: 2.97:1 over the MapLibre style's
  water and quieter than a collected marker there.
- *Magenta, crimson*: red-green colour blindness collapses both into the green levada course.
  *Purple*: Google's transit and place colour, and near the dot for the same readers. *Green*
  (WalkNYC's): the island, the levada course and the start button are green.
- *A highlighter yellow*: reads as Google's own yellow roads. *A washed-out Google map with a glow*
  (the Forza look on the light map): recolours Google's map, which D-057 and `mapClutter.ts` avoid.
- *WalkNYC's kerb-side lines*: most Madeiran roads have no pavement on both sides.
- *Semi-transparent lines*: crossings turn into darker blotches.

**Still open.**
- **Step 2, the road at its real width above zoom 16**, which the lead likes for a reason found
  here: a narrow road driven both ways is two one-way edges in OSM, drawn as two lines; at the
  road's own width they would read as one road. Stepped widths first, shapes in metres only if the
  steps jump visibly.
- The app icon and splash still draw the lit road blue (`ui/splashArt.ts`, `tools/lib/icon-art.mjs`).
- ⚠ Found on the way: `googleNightStyle.test.ts` computed luminance with the blue channel raw (0 to
  255), so the ceiling test passed a blue trace on its blue alone. Fixed.

## D-105 — The offer from the first day

**Status: Accepted 2026-10-10** by the project lead, from four drawn options
(`tools/out/paywall-options.html`, not committed: a mockup page).

**The decision.** On first seeing the paywall with a sixth stamp, the lead asked for it to be *"more
agressive... Show it more times, have it available to buy before you reach the 5 stamps"*. Before
this, a user with five or fewer stamps could buy only from a row in Settings. Now:

- **The passport card shows until the passport is bought.** With stamps locked it is D-097's R1,
  unchanged. Before that it counts the free five down (*Faltam 3 carimbos grátis*, *Desbloqueia todos
  os carimbos de uma vez*), or says they are used, over three places drawn in colour.
- **The pop-ups of the 3rd and 5th stamps offer the unlock**, with *Desbloquear* and *Agora não*, the
  way E3 does for a locked stamp. Each pop-up is shown once, so each offer is.
- **The unlock sheet with nothing waiting shows three random places in colour**, picked anew at each
  opening; it showed no stamp at all before.

**Rejected:** an offer at the end of the first run (it asks for money before a stamp, on the pages that
ask for location, and a refused location is an app that does nothing); the sheet opening by itself
the first time the passport is opened each day (the passport is where people enjoy what they have,
and a daily modal there is the one-star review D-097's lines exist to avoid).

**Kept from D-097:** nothing false, no purchase notifications, nothing over the map's roads. The
countdown leaves out the levada bonus (`freeTier.ts`), so it never promises a sixth free stamp.
Built in `freeTier.ts` (`freeStampsLeft`, `offerWithStamp`), `UnlockNudge`, `StampNewsCard`,
`unlockSheet.ts` (`showcase`).

## D-106 — How Android records with the app closed

**Status: Provisional 2026-10-12.** The stationary profile's provider was the project lead's choice
from three; the rest follows from measurements. Code: `recording/samplingPolicy.forPlatform`,
`recording/movementPolicy.decideProfile`. Evidence: the field log, 11 and 12 Oct.

**The finding.** Every trip until 11 Oct that worked was an outing, which forces Preciso and so the
GPS. F1, the first trip with the app closed, lit nothing. Three causes, each measured on the P30:

1. `expo-location`'s Android task consumer holds background fixes in memory until both
   `deferredUpdatesInterval` and `deferredUpdatesDistance` are reached (15 min and 500 m on the
   stationary profile), so the gate never saw the drive.
2. Android's low-power and balanced priorities give next to nothing with the screen off on the
   P30 while moving: no fix from 15:49 to 17:10 on F1; nothing on the way back from the gym on
   6 Oct (walking at balanced); 29 fixes on Poupança, 6 Oct.
3. The gate compared fixes only inside its 12-minute window, so the first fix of a ride, far from
   an older fix at home and labelled driving, waited five minutes for a second.

**The rules.**

- **The moving profiles ask for the GPS in every tier** on Android. The tiers keep their
  intervals and distances. Poupança no longer means coarse accuracy there, and its battery is no
  longer what was measured with it.
- **The stationary profile asks for the balanced provider and keeps no hold.** For one day it
  asked for the GPS: the retest passed (94.5% once awake), but the GPS started 38 times overnight
  on a still phone and Huawei's phone manager warned of excessive consumption, with *Forçar
  paragem*. Rejected with it: the GPS every 15 minutes (up to 15 minutes of each trip lost).
- **While stationary, the first sign of movement switches at once:** a moving label from the motion
  sensors (walking, running, cycling, driving), or a fix more than 100 m, and more than both fixes'
  error, from the last one however old. After the in-window check, so a fast move still goes
  straight to driving.

⚠ **Amended 2026-10-13: the balanced provider at home was overturned the first evening.** A drive
to Funchal and back went unseen for 75 minutes; only the last kilometre home was recorded. The
phone's significant-motion sensor had fired at the start of that trip and of both F1 rides. Now:
- **Stopgap:** the stationary profile asks for the GPS at most every 10 minutes (half the starts
  that drew Huawei's warning), no hold.
- **The fix, being built:** a motion wake. While stationary, the significant-motion sensor (a
  hardware wake-up sensor, no permission) and Google's activity updates (with the motion
  permission) each trigger one GPS check; a fix 100 m from the last, or moving, switches to
  recording. The stationary location request then drops back to Wi-Fi and cell as a safety net.
  The lead asked for a solid fix with redundancy and efficiency; this follows Google's battery
  guide and the standard background-tracking library's design.

⚠ **Amended 2026-10-16: the motion wake proved itself; no GPS at home on phones it serves.** It
woke every departure on 13, 15 and 16 Oct (97.7%, 89.6% and 90.1% of the route within 10 m), and
Huawei's warning returned after a full day of tracking. The lead chose: on a phone with the
significant-motion sensor or the motion permission, the stationary profile asks for Wi-Fi and
cell only, as a safety net; without either it keeps the GPS every 10 minutes
(`samplingPolicy.forPlatform`, rule 4). And the first-run Huawei line now asks users not to tap
*Forçar paragem* if the phone calls Bruma *consumo excessivo*.

⚠ **Amended 2026-10-17: the motion sensors' "still" may shorten a stop** (the lead, for battery).
A moving profile drops to stationary when the trailing fixes are all labelled still over 5 minutes,
within the moving threshold (`STILL_CONFIRM_MS`); without labels the 12-minute window decides as
before. This is the first use of the label towards a sparser rate, which D-094 had ruled out.
Replayed on 17 Oct: 4 of 5 stops earlier, by 1 to 6 minutes, about 11 GPS minutes over the day.
The larger battery factor that day was the P30 itself: with no SIM, its radio searched for a
network all day, about half of Android's estimated drain against about a quarter for Bruma.

⚠ **Amended 2026-10-26 (T-286, Provisional): the sensors' *still* wakes the app too.** On
*driving* the 50 m distance filter lets no fix through while still, and the gate runs only on a
fix, so a stop that begins on driving never slept (a 29 minute sit-down, 26 Oct, Huawei's warning
at 17:28). Google's still (confidence 70 or more, one wake per 10 minutes) now runs the motion
task, which takes a GPS position, waits `STILL_CONFIRM_MS` and takes another; within 100 m, with
no moving label between, the profile drops to stationary (`decideStillCheck`). Rejected: a looser
distance filter on driving, which would cost fixes on every drive to cover a stop. Unseen: whether
the P30 delivers a still activity update at all (its transitions never arrive); the diary's
*still check* lines will say.

**What would overturn it.** A ride with the app closed whose start is lost because the balanced
provider gave no fix and no motion label arrived; then the stationary profile needs the GPS back
at a longer interval, or a wake from the motion sensors that needs no fix. Huawei's warning
returning on the balanced provider. The battery day, carried, deciding the cost.

## D-107 — Porto Santo comes with the €5.99 purchase

**Status: Accepted 2026-10-22** by the project lead: *"Porto Santo will be a feature for the paid
users"*, then *"Porto Santo comes with the one €5.99 purchase."* **Amends D-024** (who it unlocks
for) and **extends D-089** (what the one purchase buys). Not v1 scope: T-067a is still open and no
Porto Santo places are curated.

**The decision.** Porto Santo is part of the paid passport. There is still one purchase and one
price; nothing is sold separately. D-024's gate stays: the island is hidden until the user is there.
What changes is who it opens for.

**Why one purchase and not two.** D-089 is one €5.99 purchase with no subscription. A second
product would mean a second paywall, a second restore path in `expo-iap` (D-091), and a sales
pitch for an island that 90% of visitors never visit (D-024's own figure).

**Unchanged for everyone, paid or not (D-021):** recording works on Porto Santo, the ferry and the
flight keep the trip open, and the sea is never credited as a road.

**The four open points, answered 2026-10-26** by the project lead, each the recommended option
(T-067a was built on them):
1. **A free user who lands on Porto Santo: it opens, with its stamps locked** (D-075). Hiding the
   island the user is standing on would be the app denying where they are, and the arrival itself
   sells the unlock. So the gate (D-024) keys on *been there* alone; payment decides only whether
   the island's stamps are drawn or padlocked.
2. **Their roads there light up for free.** D-089 rule 1 holds everywhere: the map of where you
   have been is free and unlimited. Only stamps are paid.
3. **No Porto Santo stamp is one of the free five.** Every stamp on a hidden-until-visited island
   is paid: it neither uses up nor fills a free slot, and the levada guarantee skips it too.
4. **The paywall names Porto Santo only after arrival.** On Madeira it lists what it always did,
   so the surprise holds; once the user has been there, it adds a line for the island's stamps.
   The name comes from `content/regions.json` (`islandName`), never from `app/` (D-017).

**How the gate is built (T-067a).** Which island is hidden is content: `hiddenIslands` in
`content/pois.json`. Arrival is a recorded fix (accuracy 100 m or better) inside that island's
outline from `content/regions.json`, checked as each batch is stored and once over the fixes
already stored. That is the island-level geofence: a polygon test on the recorder's own fixes
rather than an OS geofence circle, because an OS circle around the island is mostly sea, takes a
slot from the places' monitored set (`geofenceSelection`), and fires only while monitoring is
armed; the recorder is already running on any trip there (D-021). The flag is permanent: the
same `porto_santo_unlocked` row in `app_state`, holding the visited island ids.

## D-110 — A launch price of €2.99 until the founder window closes

**Status: Accepted** 2026-11-23, the project lead: an initial 50% discount on the Madeira passport.
Amends D-089's price for the launch period only.

**Decision.** `passport_madeira` sells at **€2.99** from launch until **2027-02-21**, the day the
founder window (`content/pois.json`, `founderWindow`, 2026-11-21 + 3 months) closes, then goes to
**€5.99**. Early buyers get half price and the founder stamp together.

**How.** A Play Console price change, nothing else. The app never holds a price
(`storeBilling.fetchPrice` returns Google's `displayPrice`), so the sheet shows 2,99 € without a
build or a review, and 5,99 € again when the console says so.

**Wording.** A *launch price* (*preço de lançamento*, *Einführungspreis*), never "50% off" or a
crossed-out €5.99. Nobody has paid €5.99 yet, and the EU price indication rules (Directive
98/6/EC art. 6a, from the Omnibus directive) measure an announced reduction against the lowest
price applied in the previous 30 days. Not legal advice; the safe wording costs nothing.

**Rejected.** *A Play one-time-product discount offer* (Billing Library 8; `expo-iap` 5.8.2 has
`discountOffers` and `offerToken`): it shows a crossed-out price, but needs the offer read in
`billingSync`, the token passed at purchase (without it Google charges the full price), the sheet
redrawn in three languages, and a new build while version 14 waits for review. Worth revisiting for
a later sale, once €5.99 has been the real price for 30 days.

**Amended 2026-11-23, the same day, the project lead:** a lower price alone does not say it is
temporary. The unlock sheet now carries one line over the button while the founder window is open:
*Launch price until 20 February. Then it doubles.* (PT *Preço de lançamento até 20 de fevereiro.
Depois, o dobro.*, DE *Einführungspreis bis 20. Februar. Danach das Doppelte.*). It names no price
and no percentage, so Google's stays the only price, and "doubles" holds in every currency. The
date is the founder window's last day (`founderWindowEndMs` minus one day), so the line, the
founder stamp and the price all end together. Shown only where the button is. ⚠ The app cannot
see the console: if the price is not lowered, the line is false. Ships in the next build.

**Amended again 2026-11-23, the project lead:** the launch price runs **until the last day of
February (2027-02-28)**, a week past the founder window, which stays 21 Nov + 3 months because
the founder line promises "the first three months". So the two are no longer one date: content
carries `"launchPriceUntil": "2027-02-28"` (`parseLaunchPriceUntil`, a typo dropped and reported),
and the line reads *until 28 February*. The founder stamp still ends on 21 Feb.

**Asked the same day: should it say "50% off"?** No, for now. Nobody has paid €5.99, so a
reduction from it is a reference price never applied (Directive 98/6/EC art. 6a). "Then it
doubles" says the same thing truthfully. A real "50% off" sale is possible later, once €5.99 has
been charged for at least 30 days.

**Open.** Raising the price on 1 March 2027 is a manual console change (T-318). Play may round or
localise other currencies; check them when setting it.

, sold to people on Madeira

**Status: Provisional** — 2026-10-26, the project lead, the same day T-067a was built on D-107's
answers: *"I want to use Porto Santo as a selling point for people in Madeira even though it is
not everybody that goes to Porto Santo. Porto Santo features must be way more limited too."*
Then, point by point. **Amends D-107's answers of the same morning, D-024 and D-089.** Nothing
built on it yet; one point is open.

**Agreed:**
1. **Its own passport, never mixed with Madeira's.** Its own places, its own count ("0 de 6");
   Madeira's headline number (*de 81*) does not include it.
2. **A few places**, about 5 to 8, by draft-and-veto (D-064).
3. **One medal for the whole island**, for collecting every Porto Santo stamp. No region or
   category sets there.
4. **One free stamp on Porto Santo**, apart from Madeira's five and the first levada. Replaces
   D-107 point 3 (none free).
5. **The €5.99 includes everything**, both islands; still one purchase (D-089, D-107).
6. **The paywall names Porto Santo from day one**, as a selling point. Replaces D-107 point 4.
7. **Roads there are free for now.** The lead is still weighing paid roads on Porto Santo. If
   chosen, the trace is still recorded in full and only its drawing is withheld, so buying lights
   up what was already walked; it would break D-089 rule 1 (*the map is free, unlimited,
   forever*), which costs nothing before the public release (D-084) and is a rug pull after it.
   Build it free, with paid roads as a switch to decide before release.

**Visibility, 2026-10-26: B, a card in Madeira's passport, shown from day one** ("we can try B
then, I'll assess it later"). The lead first picked C (hidden until arrival), then kept the
paywall naming Porto Santo from day one, and asked whether that clashed: it did, a purchase
screen selling an island the app hides, so B. A was rejected outright. **D-024's hiding is
switched off, not deleted:** `hiddenIslands` in `pois.json` is empty, and putting the island back
in it restores C with T-067a's arrival check.

**Amended 2026-10-27, the card moves to the foot (the lead):** *"Porto Santo shouldn't have so
much space on that main page... maybe on the bottom of the page. Because statistically just a
really small percentage of tourists will go to Porto Santo. Porto Santo is just another way to
convince the user that the pay version is worth it."* Drawn two ways on the P30
(`tools/out/porto-santo-placement.png`): the same card under the medals, or one compact row
there. **The lead chose the card**, under *Medalhas*, above *Mais recente*. Its last line is no
longer *Incluído no teu passaporte* before buying, which read as "free" just under the unlock
banner (review N22): in the card's grey, *1 carimbo grátis, os outros com o passaporte*, then
*Os outros carimbos com o passaporte* once the free stamp is used; after buying, *Incluído* in
link blue as before (`passport/islandCardLine.ts`). The paywall still names the island (point 6).
Built in T-293. Still B in kind (shown from day one); the lead may assess it again.

**Built 2026-10-26 (T-067a):** `islandPassports` in `pois.json`; `progress/islandPassports.ts`
(which passport a place is in); Madeira's count and medals leave the island out; the island's
page is the same `PassportView` fed its own places, reached from a card under the number and
shown only once the island has places; `freeTier` gives it `ISLAND_FREE_ALLOWANCE` (1) apart from
the five; the unlock sheet names it. The island medal (`region-porto-santo`) waits for the places:
`validate-content` refuses a set under 3.

*As first written:* **Open: is it visible from install?** The lead wants to see it first. Three options drawn in
`tools/out/porto-santo-options.html` (`tools/preview-porto-santo-options.mjs`): **A** two tabs at
the top of the passport; **B** a card in Madeira's passport that opens Porto Santo's at any time
(recommended: it sells without a second number at the top); **C** hidden until arrival, as T-067a
built it. A or B ends D-024's hiding, and the arrival check built in T-067a goes unused.

## D-108 — One way of recording; *Começar passeio* records the same way

**Status: Accepted** — 2026-10-25, the project lead: *"at least two modes, if you can make two
worth it; if not, only one"*, then, after measurement 3, *"record one mode as the decision and
build it, with Começar passeio recording the same way as Settings"*. Supersedes D-060; amends
D-087 §2. The case is `docs/archive/recording-modes-proposal-2026-10-25.md`.

**The decision.** The three tiers (Poupança, Equilibrado, Preciso) go. The app records one way,
today's Equilibrado. Settings keeps the one choice with a real difference: record with the app
closed, yes or no. *Começar passeio* no longer switches to the finest tier; it keeps only that
an outing never samples as stationary (T-246, the start of the 8 Oct ride).

**Why one and not two.** Since D-106 every tier used the GPS while moving, so the tiers differed
only in how far apart the kept points were. Two Preciso outings with the iPhone alongside (4 and
10 Oct), thinned to Equilibrado's spacing, lit the same route within 10 m to within 0 to 2 points
(97.9 and 97.9%, 95.6 and 95.0%), with a quarter of the fixes; the check was made to move (a fix
every 3 minutes gives 85.3%). A second mode would have cost battery (no pause at stops) for a
difference nobody would see. The lead could not tell the three apart.

**Rejected.** *Two modes, Normal and Detalhado*: the lead's preference, rejected by the lead's own
condition on the evidence above. *An automatic step-down in battery saver*: under 1% of a day for
6% of the route. *A stop check between batches*: about 20 GPS minutes, 0.2 to 0.4 battery points
a day (measurements 1 and 2).

**Amended 2026-10-25, the same evening (T-285), the project lead:** *"stay awake at the start of
the outing and then behave the same way as background tracking, with no extra battery for using
the outing"*. Never sleeping at stops kept the GPS on through every stop of an outing, a lunch,
or an outing forgotten overnight, where automatic recording would sleep until the motion wake.
The 8 Oct loss it fixed was at the start, so only the start stays awake: the first 10 minutes
(`OUTING_AWAKE_MS`, a starting point, not measured). After that an outing costs what automatic
recording costs. Two things came with it: the sampling gate re-applies the options when the
window closes (an outing started standing still never changes the gate's profile, so nothing
else would), and an outing arms the motion wake itself, because with automatic off nothing did,
and a stop would have ended the trace. *Rejected:* awake until the first movement, with a cap;
it costs the same (moving samples the same either way) and needs a stored flag. *Unverified:*
an outing with automatic off waking after a stop (motion wake from a while-in-use foreground
service), and the 17 Oct mode-switch fixes on a day with stops.

**What would overturn it.** A levada walk under trees, with the iPhone alongside, drawn visibly
worse than the iPhone's track. The first answer would be denser sampling when walking, for
everyone, not a mode.

## D-111 — Asking for a rating: Google's sheet, at one moment, rarely

**Status: Accepted** 2026-11-23 (T-326), the project lead after a sketch: "I like google's frame". Reviews matter, and the ask
*"can't be an annoying pop-up"*.

**Decision.** The only ask is the Play In-App Review sheet, requested as a stamp's celebration
closes, when every rule in `app/src/review/reviewAsk.ts` holds: three days since install, at least
two stamps (three until 7 Dec 2026: the unlock offer takes the third, so the first ask fell on
the fourth; the lead lowered it), the stamp free and its pop-up not offering the unlock, nothing else about to rise,
not a beta, 120 days since the last ask, fewer than three asks so far, and the store page never
opened from Settings. Settings has *Rate Bruma*, which opens the store page itself (the user asked,
and Google's sheet may silently not appear).

**Rejected.** A dialog of our own first ("Enjoying Bruma?", unhappy answers to email): Google's
policy forbids asking for the user's opinion before the review prompt, and it is one more pop-up.
Asking at launch or after N opens: not tied to anything good having happened. A prompt after a trip
ends: the user is seldom looking at the app when it does.

**What it costs.** The app cannot know whether anyone rated; every ask is counted as spent. D-100
holds: Google collects the review, the app sends nothing.

**What would overturn it.** Ratings that stay thin months after launch with many stamps earned
would argue for a second moment (the film's end), not for asking more often.

## D-112 — The film you keep is drawn on Bruma's own map

**Status: Provisional 2026-11-24.** The project lead, after four rounds of sketches on the real
trip 31 (`tools/preview-video-options.mjs`): *"overall I'm happy with the film thing"*. The
pacing by day and the closer camera are still being judged; the save flow
(`tools/lib/video-save-flow.html`) is drawn, not decided. T-329.

**Why not Google's map.** The Maps SDK's `GoogleMap.snapshot()` reference says images of the map
"must not be transmitted to your servers, or otherwise used outside of the application"; the Maps
Platform Terms (3.2.3 a, *No Scraping*) forbid exporting or resharing Google Maps Content outside
the Services. A video saved to the gallery or posted is outside the app. Asked by the lead
("can't we use google maps?"), and the answer did not change with a paid Google API. D-076 (the
film is the map played back) holds for the film watched inside the app; the old share PNGs
(T-253, T-105d) were outside these terms too, and are gone since T-327.

**The decision.** The exported video renders the project's own map from August (D-035, D-036:
`app/assets/map/`, OSM vector tiles and SRTM terrain, the light style) in a palette near the
app's Google map (pale cyan sea, near-white land, soft greens, gentle relief). Plan and finale are
the app's (`composeSouvenir`, the masked export trace, D-040). *© OpenStreetMap · relevo NASA
SRTM* in every frame. Free: a large white signature (the island's silhouette from content, a
hairline, BRUMA) over the map in the lower third, and a two second end card; paid: the same
signature small in a corner (D-089 rule 8). Info *Discreta* by default (one line under the
date), *Completa* (a card) or *Nenhuma*. Stamp dots off by default. The video is saved to the
gallery (Movies/Bruma) before any share sheet opens: Huawei's share sheet cannot save.
The video is **seen before it is saved**: a preview plays it as it will be, the choices change
it live, and the file is made once; **one video per trip** in the gallery, a new save of the
same trip replacing the one before (the lead, 24 Nov: trying settings must not fill the gallery).

**Rejected.** A flat drawing of the island (options A and C of the first round: not "natural, in
terms of the map"). The app icon as the watermark (*"unprofessional"*). Google's map in the
export (its terms).

**Costs taken.** MapLibre Native left the app with D-057 and has to come back as a renderer for
the export, a native dependency and a store build; the time to render on the P30 is unmeasured,
so no screen promises a duration. Android 7 to 9 ask for storage permission to save.

**Built 25 Nov 2026** (`modules/video-export`, `souvenir/videoJob.ts`, `VideoScreen.tsx`), on the
P30: 20.4 s of video in 79 s, preview at 52 fps on a field build. Measured cost: the APK from
43.8 to 76.9 MB (tiles 19 MB, MapLibre ~13 MB). Android 9 and earlier share rather than save (the
app holds no storage permission). Saving a trip again replaces its video. **Tiles cut to zoom 11
the same day** (the video never asks for more): APK 63.4 MB, the frames unchanged (52.5 dB PSNR).

## D-113 — A short tutorial before the first run's cards, showing, not selling

**Status: Provisional 2026-12-01.** The project lead answered the four open questions of
`docs/archive/first-run-tutorial-idea.md` (T-320): show only, real screens, once plus Settings; no
preference on Porto Santo, so the default (left out).

**The decision.** On a fresh install, before the welcome card, three or four swiped pages, each a
picture and one or two lines: the roads lighting up, a place giving a stamp, the passport with
its free stamps, and, only while the founder window is open, the founder stamp with its date
and the launch price while that lasts. *Saltar* on every page; nothing is asked and nothing is
bought there (D-008, D-041), so Play's prominent disclosure (T-311) still comes first among the
permission cards. Counts come from content and `FREE_STAMP_ALLOWANCE`, dates from the content
pack, the same words as the unlock sheet where it says the same thing.

**Rejected.** A buy button on the founder page: it asks for money before the user has a single
stamp, selling a promise; the unlock sheet sells stamps the user already has and repeats the
founder offer. Drawn animations: they look better but cost more and are judged by eye; crops of
the demo database's screens (T-317, nobody's movements) are honest and match what comes next.
Porto Santo: its own passport is found when the user gets there (D-109).

**Seen again** from a Settings row, any time. Shown on its own once: an install that finished
onboarding before it existed never sees it unless asked.

## D-114 — No counts in public copy

**Status: Accepted 2026-12-02** (the project lead: "we should not disclose the numbers like 84
places, because with new updates that number can change a lot and it can be a hassle to always
change the screenshots, websites and so on").

**The decision.** Nothing outside the app states how many places, levadas, villages, beaches,
landmarks or stamps Bruma has: not the Play listing, the screenshot headlines, bruma.lol, social
posts, press material or print. Use *the island's best places*, *every great levada*. Inside the
app, counts computed from `content/` are fine: they update themselves.

**Why it was not the obvious thing.** A number reads as concrete and was used everywhere (T-317,
T-322). But the count moved 60, 80, 81, 84 in three months, and on 2 December the live listing
and the website both still showed *81* while the app had 84: exactly the stale claim this
project treats as a broken promise.

**Known gap.** The passport capture behind screenshot 3 still shows its own total (*43 / 81*).
Recapture it scrolled below the total, or choose another screen, before the next upload.
**Closed 21 Dec 2026:** `tools/store-shots-prepare.py` paints every place total out of the captures.


## D-115 — The passport page is cream paper, not a dark album

**Status: Accepted 2026-12-06** (the project lead: the stamp page "is too dark", asked for the
cream of the tutorial's passport, then approved a side-by-side mockup: "Yes, build it").
Supersedes the dark ground of T-203 option D.

**The decision.** The passport screen, its stamp rows, the island map and its bubbles, the unlock
banner and the place card opened from it use cream paper: page `#F5EEDC`, cards `#FBF6EA` (the
tutorial's paper, so the first run and the passport are one book), dark warm text, the app's own
blue for links and buttons, and the light pages' deep gold for gold words. Tokens in `album`
(`theme.ts`). The full-screen reward moments (unlock sheet, celebrations) stay dark violet.

**Why it was not the obvious thing.** The page was dark *because of a measurement*: every one of
the pale stamp papers fades to about 1:1 on a light ground, and nobody could judge whether the
coloured border carries the edge instead. The lead judged it by eye on a mockup of all 93 stamps,
earned and grey: it does, and the grey unearned stamps read better on cream than on dark.
`contrast.test.ts` now measures the border on the card: nine colourways sit under 3:1 by
luminance (hue carries them), two of them on no place yet (beach `#F5C518` at 1.51:1, levada
`#8CB369` at 2.22:1); the test holds the floor at 1.5:1 and the count at nine.

## D-116 — Trip totals the user sends in one tap, to an inbox of our own

**Status: Accepted 2026-12-08** (the project lead asked for average km lit and stamps per user,
found "Enviar registo" too many steps for anyone to use, and on the recommendation below said
"Yes, go ahead"). Takes D-069's deferred alternative, *a receive-only endpoint*, for totals only.
D-069's file flow stays as it was.

**The decision.** When a trip has ended, the next time the map is open the app asks once:
share this trip's numbers with Bruma, without the route. **Partilhar** sends one small JSON
object to our own inbox (a Cloudflare Worker, `server/stats-inbox/`) and that is all. **Agora
não** is final for that trip. Nothing is ever sent without that tap.

**What is sent** (`souvenir/tripTotals.ts`, a test holds the exact key list): format version,
app version, the trip's month (`YYYY-MM`), days with something recorded, km of road lit (one
decimal), stamps collected on the trip and per category. **Never** a position, a route, a place
id, a date finer than the month, a device or install id, or anything linking two reports. The
Worker stores the body and the day it arrived; it does not keep the sender's address.

**Why not the obvious things.**
- *The full masked route, one tap.* More useful for tuning, but it is precise location for the
  Data safety form and it ends the line the brand rests on, *we cannot see where you have been*.
  The lead's P30 trips with an iPhone track beside them already answer the tuning question better.
- *Analytics SDK.* Rejected again for D-069's reasons: a third party sees every user, unasked.
- *A button in Settings.* Almost nobody opens Settings. The end of a trip is when the numbers mean
  something to the person.

**What it changes.** The privacy policy no longer says the app never sends anything to us; it
says what this sends, that it is asked each time, and that it cannot be linked to anybody. The
Play Data safety form needs *App activity, other actions* (or equivalent) as **collected,
optional, not shared, not linked to the user**; that is the lead's to fill in. A send that fails
offline is kept and retried at the next opening, once, then dropped.

**Reading the numbers.** Only people who say yes are counted, and they lean keen, so averages run
high. The stats page shows the count of reports beside every average.

## D-117 — Every trip adds up; a trip is a chapter

**Status: Accepted 2026-12-09** (the project lead, on the draft in
`docs/archive/trip-ending-question.md`: "All as recommended"). Amends D-088's consequence that the map
and passport show the current trip only; how a trip ends is unchanged.

**The decision.** The map's lit roads and km, the passport (both islands), the medals, the
progress counts and the unlock sheet read **every trip**, each place once, dated by the first
trip that earned it. The trip list, the trip viewer, the film, sharing and the totals sent
(D-116) still read **one trip**: those are the chapters. Ending a trip closes a chapter and offers
its film; nothing on screen empties.

1. **Show everything, always.** It is what "where you have been" means, and the only answer
   under which nothing looks lost (the lead's trip 31, 21 Nov).
2. **A place earned on an earlier trip is not celebrated again.** The new trip still writes its
   row, so its chapter and film show the stop; no pop-up, no notification, no walk question.
3. **A returning visitor keeps their stamps.** A fresh start can come later as a per-trip view.
4. **Each trip keeps its own free five** (`acrossTrips` in `freeTier.ts`), spent on the places
   new in it. *Five ever* was rejected: a new trip used to start a fresh passport with five free
   stamps, so it would lower the allowance for a returning non-payer, which D-089 rule 9 forbids.
   A place earned and locked on an earlier trip stays locked when earned again.
5. **The end-trip button stays**: it is how a resident gets a film of one holiday.

**Not stored differently.** `stamp_award` is unique per trip and place and every fix carries its
trip, so no migration. The other trips' roads come from `matched_chain` as stored, merged with
the trip on show edge by edge so a road driven twice is one line; a trip never matched in the
current matcher version is matched once when the map first needs it.

---

## D-118 — The relief is the regional government's 5 m terrain model, cut to 32 m

**Status: Accepted 2026-12-15** (the project lead, after a four-way comparison at Seixal: "Ok,
let's go with 32m"). Amends D-035's source and zoom ceiling. The publisher states no licence (its
server: fees and access constraints NONE). Field builds only until **16 Dec 2026**, when the lead
said to treat DROTe's answer as a yes: store builds may carry it. This is the lead's call, not a
licence received; if DROTe ever answers no, the SRTM pack (`git show a671071:app/assets/map/madeira-terrain.pmtiles`)
goes back in and the credit follows the style's metadata.

**The decision.** `madeira-terrain.pmtiles` is built by `tiles/pipeline/build-terrain-regional.py`
from the *Modelo Digital do Terreno* 2018 of Madeira and of Porto Santo (5 m, EPSG:5016, Governo
Regional, served by WCS at `geoservices.madeira.gov.pt`), averaged per pixel to zoom 12, about
32 m a point, over the previous SRTM pack, which still fills the sea and the Desertas. The files
fetched (about 104 MB) stay outside the repository in `../Madeira-fieldwork/dem/`. The maker's
name lives in the style's metadata (`madeira:relief`, D-017) and fills the video's credit and the
licences screen.

**Why.** Raised 1.8 times under the trip video, SRTM's smeared cliffs made the coast road loop
(the lead: the road to Porto Moniz "a bit crooked") and its ravines read as soft folds. Rendered
on the P30 at Seixal at 64 m (SRTM, as shipped), 32, 16 and 5 m
(`tools/out/t367/terrain-levels-seixal.jpg`): 32 m carried most of the gain.

**Cost, measured:** the pack 4.8 MB to 6.7 MB, the APK 39.3 MB to 41.2 MB. The estimate given
the lead beforehand was +14 MB: it priced the sea as land, and the sea's tiles are one repeated
tile. The shipped SRTM pack also turned out to stop at zoom 11 (T-329), not 12 as D-035 says.

**Rejected:** 16 m (hard to tell from 5 m at a video's distance; not measured, estimated larger);
5 m (no visible gain in a video); Copernicus GLO-30 (free with credit, but 30 m like SRTM).

---

## D-119 — The trip video: the island turns under the mist

**Status: Accepted 2026-12-21** (provisional 16 Dec): asked if they were happy with the look, the
lead said yes, prepare the build (T-371). The project lead approved the look and the words on a 15 s
mock-up (`docs/tripvideo/`, the reference frames kept out of git). Answers T-368's open question
(crop, turn, or follow the pen): **the island turns**. Amends D-112's north-up camera, its look and
its words. T-369.

**The decision.** Dark sea (`trip-sea`), satellite ground kept, mist over what the trip has not
reached, cleared by the road; the route glows from its first metre; one continuous turn round the
island, eased, never faster than about 60 degrees a second, ending north up; six scenes in 15 s;
Inter for the words; no dates in the video, its file name or its caption. The camera follows where
the person went, not a fixed tour. The renderer, encoder, save flow and the 300 m mask stay.

**The percentage (the lead, 16 Dec: "Car roads, as you say").** Distinct length of roads for cars
(classes m, p, r and their tunnels) the trip lit, each road once, over the same length on the trip's
island alone; always rounded down. The words say roads, not island (*das estradas da ilha* in
Portuguese), since the number is not the area the mist shows cleared. Below 5% the scene is left out.
Rejected: all roads and paths (smaller still, and walkers would read like drivers); the area of mist
cleared (it moves with the width of the brush, a drawing choice, not a fact); leaving it out always.

**Free and paid (the lead, 16 Dec: "A, same for all", shown mock-ups of three options).** Everyone
gets the approved video: the small mark top right and *Feito com Bruma* on the last card. The free
video's large signature and its Google Play end card go. Amends D-112 and D-089 rule 8: the clean
video is no longer part of what the purchase buys, so the paywall and store text lose that line.
Rejected: a larger *Feito com Bruma* on the free last card only (a second variant for little); the
old large signature and Play card (a card over the map, refused in T-368, and the design system
rules out the Play line).

**The old choices (the lead, 16 Dec: "Remove both").** *Informação* and *Câmara* leave the save
screen: the words are fixed per scene and the camera is the orbit. The screen is the preview and
*Guardar*; the list to leave a stamp out comes later. Rejected: a single words on or off switch (a
variant of every scene to keep right).

**The relief (the lead, 16 Dec: "Yes, option A", after the approved look rendered on both packs).**
Built and judged on D-118's regional relief in field builds. The video does not depend on which
relief is loaded (the credit already comes from the style's metadata). The SRTM fallback for a store
build is no longer needed: the lead said on 16 Dec to treat DROTe's answer as a yes (D-118). At the
video's distance (zoom 10 at closest, mist over the high ground) the two differ little; Seixal up
close is where they differ. Rejected: holding the video from the store until DROTe answers;
Copernicus GLO-30 (30 m, no better than SRTM, a pack to build).

**The credits (the lead, 16 Dec: "Last card only", shown three placements).** On the last card only,
inside the safe area, all three makers from the style's metadata (OpenStreetMap, the relief, the
satellite imagery; the mock-up left EOX out). Amends D-112's credit in every frame. Rejected: every
frame inside the safe area (the island fills that band, so the text lay across the roads); every
frame at the bottom edge, as today (under Instagram's caption, unreadable). Cost: a viewer who stops
before 13 s, or a trimmed video, loses them.

**Confirmed 17 Dec, the lead: last card only.** The OSMF attribution guidelines (read 16 Dec, page
of 10 Sep 2026) ask, for a video where an OSM map is a major part, for a credit "in a corner of the
map, in addition to" the end credits, with openstreetmap.org/copyright in the end credits or the
description. Phase 3 put a corner credit on every frame; the lead took it out again. The last card
carries all three makers and the URL. Known gap against the guidelines: no corner credit.

**Amended 22 Dec (the lead, shown the contact sheet: "Build it"): the video of one day comes closer (T-374).**
On the lead's own 24 days the road filled a median 28% of the frame. The opening and the last card
keep the whole island; between them (in from 2 to 4.8 s, out from 9.6 to 12.5 s) the camera holds the
day, at most 1.8 levels closer, and never so near that the island's far edge rises behind the words:
that is what framing on the trip alone did, and why every frame held the island. A day that needs
less than 1.2 levels keeps the whole island's camera, and so does every whole trip, however small.
The turn and the tilt do not change. Measured on those days: median 28 to 49%, 5 of 24 unchanged,
fastest zoom 0.91 levels a second. Rejected: holding the day with no rule for the words (the mist
stood behind the km); chasing the shortest days all the way in (one goes from 2 to 3%: a day of a few
streets stays a small mark, and the mist and the ground are only drawn for this distance).

**Phase 3 (16 Dec), the words and what was found:**
- The save screen's two choices (words, camera) and "Remove the mark" are gone: every video is the
  approved one. The paywall and store text that still sell "a clean video" are not changed yet.
- The file name is `Bruma <destination>.mp4`, no date; the gallery replaces by URI.
- Privacy: the line was simplified after the 300 m clip, so a chord could cut 0.9 m inside the
  circle (measured, a lane hugging it). Fixed by clipping again after simplifying (`videoRoads.ts`);
  `videoPrivacy.test.ts` checks the line, the job's strokes, the pen and the mist's cleared pieces.
- The camera (16 and 17 Dec), each found on the contact sheets or by `tools/video-motion-check.mjs`:
  - the turn was judged against the trip's own middle, so a day out along one coast and back
    turned a whole circle; now against the island's middle, and a trip under a quarter of its
    island's half-width only swings;
  - every frame holds the trip's whole island (the ellipse in its land box, passed by the app as
    `island`), as the approved frames do. Framed on the trip alone, a walk or a south coast day
    had the island's middle and its mist rise behind the words, and the close cropped the island;
  - the last card's island sits above its "Feito com" mark (1148 of 1920), as in the approved close;
  - a turn never waits where the pen doubles back (a Porto Santo trip stopped and started twice):
    it slows to half its average speed at least; a swing is held to 20 degrees a second (it
    reached 54).
- The words take the design system's shadow for words on the trip map (`.bruma-trip-label`, the
  sea, 2 px down, 8 px blur), not a halo of their own.
- The renderer, found on the way: MapLibre dropped every piece of a short trip's road at island
  scale (a GeoJSON line shorter than its tolerance, about 115 m at zoom 8, is left out; the pieces
  are 15 to 35 m): 0 road pixels, 2,465 with `tolerance: 0`. Two loads at once (the view loads
  again when the job or the style changes) left two maps drawing; loads now run one at a time,
  the latest wins. The place labels' shadow was a third of its size (canvas shadows ignore the
  scale). Two place names close together printed over each other; the second now waits.
- Still for the lead: a levada walk clears little mist, so at island scale it is a short bright
  line on a clouded island. That is what the mist means; the camera does not hide it.

**Found in the spec when checked against the code (16 Dec):**
- The scene table's bearings are not one turn in one direction: 8 to 35 turns one way, 35 to 215
  to 0 the other, and 35 to 215 is exactly 180 degrees (either way round) in 2 s, 90 degrees a
  second, over the 60 cap. Unwrapped as one decreasing turn (8, about -20, -145, -200, -262, -360)
  it holds the cap. The camera is computed per trip anyway; the table is only a starting point.
- "354 km would be about 13%" divides the trip's distance by the road network. A percentage must
  divide the distinct road length lit (each road once, on roads for cars only if that is the
  measure) by the network of the trip's island: Madeira alone has about 2,690 km of roads for cars
  (classes m, p, r with their tunnels), Porto Santo about 135. Recounted from `content/roads.json`.
- The design system's privacy rule is wider than the spec's: it hides the start and end of every
  route by default, not only the place the trip slept. A line that always starts in the same place
  shows where someone lives. The design system wins on looks, not on this; the lead to say.
- The safe area's left edge is 65 px in the design system's tokens (`reel-safe-left`); the spec's
  86 px is the title margin (`card-margin`). Text at 86, nothing readable left of 65.
- The video's length today follows the trip (`pacedFilm`, about 20 s with the free end card); the
  approved one is fixed at 15 s, so a long trip's days get less than a second each.

**Amended 17 Dec, the lead (the fixes before release, T-369):**
- **Privacy: every day's ends are hidden too.** 300 m round the first and last fix of every local
  day (and its first and last fix of usable accuracy) and round every place slept, not only the
  most-slept one; for every trip, with or without overnight fixes. Applies to all that leaves the
  phone: the road, the dot, the mist (both follow the strokes), the stamps and the place names
  (a place with a fence inside a mask is counted, never drawn). Nothing left to draw: refused with
  its own message (`share.refusal.ends`). Answers the question above: the design system's rule now
  holds. The privacy policy says so since 22 Dec (the lead; T-372).
- **The percentage from 10%** (was 5%); below it the full km is held to the last card.
- **The road is whole before the percentage**: the pen draws 2 to 9.6 s, the percentage comes at
  10.6 s (was 10 s, with the pen drawing to 12 s).
- **The camera**: a trip that reaches its island's north coast always turns, so that coast is seen
  from the north; no angle is held over 2 s while the road draws; a trip round the island keeps
  its one turn. A trip with no stamp names the places it passed.

**Amended 23 Dec, the lead ("C for the road and A for the last card", from stills; T-377):**
- **A day's road rests above the Reels caption and fills the width**, and the island runs up behind
  the words, faded into the sea there. This gives up "the island below the words" for a day's video;
  a whole trip keeps it. Rejected: raising the road alone (most days came out smaller) and the
  same camera with no fade (white mist under white words).
  Later the same day ("Build B", from stills of a real day): the road may rise to just under the words,
  so an island seen end on is not small in an empty sea. Rejected: letting it also run down under the
  Reels caption (bigger still, but the caption covers the road, at times where it is being drawn).
- **The camera looks from a side the mountains leave open.** Where under 60% of the road would be in
  sight, it makes one turn past the clearest side, whole trips included. Rejected: always turning
  (a day on the south coast is best seen from the south) and a rule by latitude like the north
  coast's (a levada on a north face lies south of the island's middle).
- **The last card's title is one line.** The two stamps stay. Rejected: no stamps (an empty foot).
- **A landing stamp is 88 pt, just above its place** (it was the last card's 452 px, 42% of the
  width, over the road being drawn). Rejected: big and low in the frame (over the road on a whole
  trip, under the Reels caption) and small beside the words (nothing ties it to its place).
  Its place is the geofence it was earned at, or the drawn road at that moment (a levada is earned
  anywhere along it); where the words leave no room above, it goes beside, on the side with less road.

## D-120 — The passport page is the stamps; the trips and "End trip" live where a trip is watched

**Status: Accepted 2026-12-28** by the project lead, on a sketch (`tools/out/passport-declutter-sketch.png`).
T-382. Reverses parts of T-325 (the five-piece bar), T-261 (the list of trips on the passport), T-204 and
D-088 (*Terminar viagem* at the bottom of the passport). When and how a trip ends does not change.

**The decision.** The passport is the number, *Viagem*, the stamps, the medals and Porto Santo, and nothing
after it. The bar went because the five rows under it repeat its counts. A category opens from its whole
title, 60 dp tall with an arrow, instead of two small words; open, it says *Ver menos* with the arrow up. The
founder stamp is the first medal in the shelf, with its sentence on a tap. Dates on the page are short,
written by hand per language (`shortDate.ts`) because Hermes' own are not reliable.

**The trips.** *Dia X de Y* in the viewer opens a sheet: the trips, a tick on the one shown, and *Terminar
viagem* in red while a trip is open, with the same confirmation. It ends the open trip whichever trip is on
screen; the viewer stays on the page it was on and the button leaves the sheet.

**Two rules that keep trips reachable** (`tripChoices.ts`): *Viagem* opens the trip on show or, when that has
nothing to play, the newest one that has; and the sheet always lists the trip on screen.

**The cost, accepted with the sketch.** The kilometres of all trips together, a line in the old *Viagens*
section, are shown nowhere now. With an open trip that has nothing to show and no older trip, there is no
*Viagem* button, so no *Terminar viagem* either; there is nothing to end yet, and automatic recording can
still be turned off in Settings.

## D-121 — The stamp page is the passport's paper, not a black stage

**Status: Accepted 2026-12-30** by the project lead, on a mockup with the real stamps ("Passport paper").
T-397. Amends D-115, which kept every full-screen reward moment dark. Design:
`docs/superpowers/specs/2026-12-30-stamp-page-cream-design.md`.

**The decision.** The page a collected stamp opens is cream from edge to edge, in the passport's inks and
cards, with a golden glow behind the stamp and a soft shadow under it. *Ver no mapa* stays gold (D-103).
*Partilhar* photographs the page, so its picture is cream too. The new-stamp pop-up and the unlock sheet
stay dark: the pop-up happens once, over the map, and its rays and confetti need the dark.

**Why.** It was the last dark page opened from the passport, and it is one people go back to, not a
celebration that happens once.

**Rejected.** *The stamp's own colour as the glow:* muddy behind green and purple stamps. *The unlock
sheet's violet:* still clashes with the passport, and looks like the paywall. *Keeping the light beam:* pale
light cannot be seen on cream. *The place's one-line fact under the date:* the lead left it out.

**What it pins.** The glow (`album.glow`) is as deep as the date line can stand at 5:1; `contrast.test.ts`
holds it.
