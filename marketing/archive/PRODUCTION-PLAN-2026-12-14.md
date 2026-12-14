# Bruma video production: the new stack (proposal, 14 Dec 2026)

Status: **approved by the lead on 14 Dec 2026; archived the same day.** Carried into `../PRODUCTION.md` and `../SHOOTING.md`. Original status: proposal, awaiting the lead. Nothing below is built yet. When approved, this file is
split into `marketing/PRODUCTION.md` (the system) and `marketing/studio/README.md` (how to run it),
and the old rules it replaces are archived.

Constraints set by the lead on 14 Dec: **free tools only**, **Claude edits fully by code** (the lead
approves or rejects, with a reason), **new footage only on trips the lead already makes**, phones
are an iPhone 15 and an iPhone 17 (no Apple Log on either, and none needed).

## 1. Why the current videos look amateur (measured, not guessed)

An audit of four recent trend Reels and reel 5 on 14 Dec found:

| # | Problem | Evidence |
| --- | --- | --- |
| 1 | They are slideshows of stills | esta-praia: 8.4 s of 13.9 s is three photos with an 8% push, which reads as a frozen frame |
| 2 | Almost no real footage to cut from | 20 unique iPhone clips (199 s) and 8 stock clips (203 s): 6.7 min of moving image against 175 photos |
| 3 | Near silent | all four measure -30 to -32 LUFS; platforms play at about -14. Reel 5 has no audio track |
| 4 | Same structure every time | hook, two labels, beige end card. The end card runs 2.5 s, 18% of the video (our own rule says 1 to 1.5 s) |
| 5 | Milky grade | lifted blacks plus desaturated greens: Caniço's black level rises from 7 to 15, saturation 17. Flat colour on an island sold on colour |
| 6 | The app is small and pale | phone at 600 px on paper, lit roads as thin specks, an iPhone "9:41" status bar on an Android app |
| 7 | Timid text | thin serif subtitles at 72 px with a faint shadow, over sky and sea |
| 8 | Metronome pacing | every shot 2.6 to 2.8 s, cut to no beat because the song is added later |

And the process behind it: about 25 one-off render scripts (each new idea got a new renderer),
`chrome()` copied into 3 files and `ease()` into 4, slow zoom done three different ways, and a
self-scoring gate that its own author says ran 5 points generous. Several of these problems are
caused by rules we wrote (BRAND.md §7 and §8: "one transition only, the mist dissolve", "blacks
lifted, a little less saturated", thin serif everywhere, ambient at 20%).

What is worth keeping: `tools/prep-photos.py` (GPS stripping, correct HLG tone mapping, the crop
that keeps people out), the frame tools in `render-brand-reels.py` (360 px review strip,
`--repeats` freshness check, hook shade), `footage/SOURCES.md`, the 4K stock copies nobody uses,
the orange line, and the map reel idea.

## 2. The stack (all free)

| Layer | Tool | What it does for us |
| --- | --- | --- |
| Capture | iPhone 15 / 17, Camera app | settings in §4, one card the lead keeps on the phone |
| Ingest | **ffmpeg 8 full build** (gyan, via winget) + one Python script `tools/media/ingest.py` | HDR to SDR tone map (libplacebo), one LUT, vidstab where shaky, H.264 1080x1920 proxies, a catalogue entry per clip: duration, fps, sharpness, motion, and **the place from the clip's GPS matched to `content/pois.json`** before the GPS is stripped |
| Catalogue | `marketing/media/catalog.json` (+ contact sheet per clip) | every usable second searchable by place, shot type, rating. The editor picks from this, never from a folder of IMG_ names |
| Edit | **Remotion 4.x** (React + TypeScript) in `marketing/studio/` | the video is code: deterministic, versioned, reusable. Spring motion for text, real transitions, audio mixing, captions. Free for teams of 3 or fewer; pin 4.x (5.0 changes the licence wording) |
| The cut | one **edit decision list per video**, `marketing/studio/edits/<slug>.json`, validated by a schema | shots with source in and out, text beats, sound cues. Diffable, reviewable, and a rejected cut is fixed by changing a line, not by writing a new script |
| Templates | a few Remotion compositions: `Montage`, `RoadLightsUp` (full-frame map, the product), `PhoneInPlace`, `Carousel` | each series is a template plus an edit list, not a renderer |
| Grade | one `.cube` LUT with a commercial licence, stored next to its licence file | the same look on every clip, applied at ingest, after tone mapping |
| Sound | ambient bed recorded on location + 2 to 4 effects (stamp tap, door, water), mastered to **-14 LUFS, -1 dBTP** (two-pass loudnorm) | the file stands on its own. The Instagram song is laid on top in the app, per the music rule |
| Beat | librosa (in a Python 3.12 venv if 3.14 will not install it) | when a track is chosen first, cut points come from its beats and phrases, so cuts land on the music |
| Quality control | `tools/media/qc.py` | fails the render, not just reports: black or frozen frames, loudness, stills share of runtime, longest and shortest shot, end card length, text boxes outside the safe zone (from Remotion's own layout data, top 270 px, bottom 670 px, sides 65 px), text contrast, dashes in on-screen text. Writes a contact sheet and the 360 px strip |
| Optional | RIFE (ncnn-vulkan) for smooth slow motion | runs on the GTX 1060; Topaz does not (needs a newer card); DaVinci Resolve free cannot be scripted, so it stays out |

## 3. Delegation: who does what

Claude stops being one session that researches, writes, edits and then grades its own work. The
work is split into roles, each a Claude Code agent defined in `.claude/agents/`:

| Role | Does | Why separate |
| --- | --- | --- |
| **Producer** (this marketing chat) | briefs, edit lists, assembly, talks to the lead | holds the plan and the brand |
| **Footage logger** | runs ingest on new trips, rates and tags clips, flags what is unusable, reports what the shot list still lacks | runs after every trip without spending the producer's context |
| **QC reviewer** | watches the finished render cold: runs `qc.py`, scores against two reference Reels, returns pass or fail with reasons | **independence**: it never saw the brief's good intentions, so it cannot be generous the way our self-gate was |
| **Scout** (monthly) | refreshes the reference library and trend notes | keeps research out of production sessions |

Larger batches (a week of Reels) can run as separate sessions, one per video, each starting from
its approved brief.

## 4. The production system

Five stages, three gates for the lead. Each stage leaves a file behind.

1. **Brief** (`studio/briefs/<slug>.md`, half a page): goal, the one thing the viewer should
   feel or learn, the hook in the first second, length, references, footage needed.
   **Gate 1: the lead approves the brief** (a yes or a line of change, no more).
2. **Selects**: the producer proposes clips from the catalogue; missing shots go on the trip list.
3. **Rough cut**: edit list rendered at preview quality. **Gate 2: story and pacing only.**
4. **Finish**: grade, sound, text, end card, then QC by the reviewer agent.
5. **Final**: **Gate 3: the lead watches it on the phone, sound on**, then it goes to the queue.

After posting, the weekly review (`metrics/README.md`) records hold at 3 s, average watch,
sends per reach and profile taps, and feeds the next briefs.

Rules for the edit (replacing BRAND §8):
- At least 80% of runtime is real moving footage. A still appears only with a reason.
- Open on movement already under way: a road lighting up, a stamp landing, a car cresting a ridge.
  Never on a title over a photo.
- Shot length 1.5 to 3.5 s, varied, with one held shot of 4 to 6 s as the breath.
- Cut on action or on the beat; J-cuts (next shot's sound 0.5 s early) as the default.
- Allowed transitions: hard cut, match cut, dissolve only for time passing.
- End card 1.2 s. Product shown full frame, not as specks in a small phone.

## 5. Capture card (for the lead's phone)

- **HDR Video off** for Bruma shoots. 4K 30 fps; 4K 60 when it will be slowed down.
- Vertical for anything with the phone or a person; 4K horizontal is fine for wide landscapes.
- Lock exposure (long press), then pull it down a little so the sky keeps its detail.
- Each take 8 to 12 s: hold still 2 s, make one slow move, hold 2 s. Two takes of each move.
- Action mode for walking and the car.
- 30 s of plain sound at every place (water, wind, the village), phone still, nobody talking.
- The ten shots that make Bruma films: road from the windscreen, hands on the wheel, the phone
  coming out of a pocket, the phone held up against the real place, feet on a levada path, water
  in the levada channel, cloud over a ridge (10 s locked off), one village detail, a coffee or
  meal, the light at the end of the day.

## 6. The documents

Today: 37 markdown files in `marketing/`, BRAND.md alone 342 lines, rules spread across BRAND,
STRATEGY, the content audit and dated change notes. Proposed:

| File | Holds | Size |
| --- | --- | --- |
| `BRAND.md` (rewritten) | who Bruma is, voice, colour, type, logo. Identity only, no production rules | about 120 lines |
| `PRODUCTION.md` (new) | stages, gates, edit rules, QC thresholds | about 100 lines |
| `SHOOTING.md` (new) | the capture card above | one screen |
| `studio/README.md` | how to render, add a template, run QC | short |
| `STRATEGY.md` | kept, trimmed | |
| everything else | moved to `archive/` | |

## 7. Order of work

- **Phase 0, desk (2 to 3 sessions):** install ffmpeg full; ingest and catalogue the footage we
  already have (including the unused 4K stock); scaffold Remotion with `Montage` and the end card;
  write `qc.py`; define the three agents. **Proof:** remake *em-santa-cruz-os-avioes* in the new
  stack and put it beside the old one with both QC reports. If the remake is not clearly better,
  we stop and rethink before anything else.
- **Phase 1:** `RoadLightsUp` and `PhoneInPlace` templates; reference library of 15 Reels;
  rewrite the documents (§6).
- **Phase 2, needs trips:** the shot list in use; first briefs made from new footage.

## 8. Decisions this asks of the lead

1. Retire these BRAND rules: mist dissolve as the only transition, the lifted milky grade, thin
   serif for subtitles, ambient at 20%, the 2.5 s end card.
2. Remotion as the editing engine (code, free, licence pinned at 4.x).
3. The three agents and three gates in §3 and §4.
4. HDR off on the phone for Bruma shoots.
5. Rewrite and archive the documents as in §6, after Phase 0 proves the stack.
