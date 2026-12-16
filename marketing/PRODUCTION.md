# Bruma: how videos are made

**The source of truth for video production**, approved by the lead on 14 Dec 2026
(`archive/PRODUCTION-PLAN-2026-12-14.md`, with the audit of why the old videos looked amateur).
How Bruma looks and speaks is `BRAND.md`; what to film is `SHOOTING.md`.

Constraints from the lead: **free tools only**; **Claude edits fully by code**, the lead approves
or rejects with a reason; **new footage only on trips the lead already makes**; phones are an
iPhone 15 and an iPhone 17.

## 1. The stack

**Phase 0 built on 14 Dec 2026:** ingest and catalogue (28 clips), the studio with `Montage` and
the end card, `qc.py`, the three agents. How to run it: `studio/README.md`. The proof,
`studio/edits/santa-cruz-avioes-v2.json`, passes `qc.py`; the reviewer rated it clearly better
than the old one and still failed it on footage we do not have (nothing proves Santa Cruz, the
app map fills only the top 40% of the frame). Not built yet: the LUT, beat sync, `RoadLightsUp`,
`PhoneInPlace`, `Carousel`, the reference library.

| Layer | Tool | Job |
| --- | --- | --- |
| Ingest | ffmpeg 8 full build + `tools/media/ingest.py` | HDR to SDR tone map, the LUT, vidstab where shaky, 1080x1920 H.264 proxies, a catalogue entry per clip with the place matched from its GPS to `content/pois.json` before the GPS is stripped |
| Catalogue | `marketing/media/catalog.json` + a contact sheet per clip | every usable second searchable by place, shot type, rating. The editor picks from this, never from a folder of IMG_ names |
| Edit | Remotion 4.x in `marketing/studio/` (pinned at 4.x for its licence) | the video is code: deterministic, versioned, reusable |
| The cut | `marketing/studio/edits/<slug>.json`, schema checked | shots with in and out points, text beats, sound cues. A rejected cut is fixed by changing a line, not by writing a new script |
| Templates | `Montage`, `RoadLightsUp`, `PhoneInPlace`, `Carousel` | each series is a template plus an edit list, never a new renderer |
| Grade | one `.cube` LUT with a commercial licence, stored beside its licence | the same look on every clip, applied at ingest after tone mapping |
| Beat | librosa | when the track comes first, cuts land on its beats and phrases |
| QC | `tools/media/qc.py` | fails the render, not just reports (§5) |

Kept from the old tools: `tools/prep-photos.py` (GPS stripping, HLG tone mapping, the crop that
keeps people out), the 360 px review strip and the `--repeats` freshness check in
`tools/render-brand-reels.py`, and `footage/SOURCES.md`.

## 2. Stages and the three gates

Five stages; each leaves a file behind. The lead sees three gates and answers each with a yes or
a line of change.

1. **Brief** (the **strategist**, the Sunday weekly review, or the producer for one-offs;
   `studio/briefs/<slug>.md`, half a page): the ledger line it serves, goal, the one thing the viewer
   should feel or learn, length, language, references, footage available. No words for the screen:
   those are the writer's.
2. **Script** (the **writer** agent, `studio/scripts/<slug>.md`): three scripts that differ in
   idea, each a beat sheet of shots, exact words and sound, with checked facts and sources.
   Added 14 Dec 2026 after the lead rejected words the editor had written for itself
   (*"Descem sobre o mar, rente à costa"*: it said what the picture already showed).
   The writer works from raw material first (the lead's notes in `raw/voice-notes/`: typed, or voice
   notes transcribed).
   Then the **creative director** agent judges the scripts cold (KEEP, KILL or ODD); only KEEP
   and ODD reach the lead. If all die, the writer starts again.
   **Gate 1: the lead picks a script** (or sends it back).
3. **Rough cut:** the producer turns the chosen script into the edit list and renders it at
   preview quality. **The words are the script's, exactly**; a change goes back to the writer.
   Missing shots go on the trip list (`SHOOTING.md`). **Gate 2: story and pacing only.**
4. **Finish:** grade, sound, text, end card, then QC: `qc.py` (numbers), the reviewer agent
   (frames and words), and Gemini (`tools/media/gemini_review.py`,
   watches and hears the video, compares in both orders with the last cut or a reference).
5. **Final.** **Gate 3: the lead watches it on the phone, sound on**, then it goes to the queue
   (`trends/queue.md`).

After posting, the strategist (the weekly review, `metrics/README.md`) records hold at 3 s,
average watch, sends per reach and profile taps, and writes the next briefs: about 70% the best
current bet, 30% tests of one variable, hook tests as Trial Reel pairs. It never ranks single posts:
at a few hundred viewers, hold swings about 6 points by chance.

## 3. Edit rules

- **At least 80% of runtime is real moving footage.** A still appears only with a reason.
- **Open on movement already under way:** a road lighting up, a stamp landing, a car cresting a
  ridge. Never on a title over a photo. The product or the line is visible in the first 2 s.
- **Shot length 1.5 to 3.5 s, varied,** with one held shot of 4 to 6 s as the breath.
- **Cut on action or on the beat.** J-cuts (the next shot's sound 0.5 s early) by default.
- **Transitions:** hard cut, match cut, and a dissolve only for time passing. No zoom punches,
  shakes, stickers, glitches or 3D phone spins.
- **Length:** 10 to 15 s by default; longer only with retention evidence.
- **The product full frame,** never as specks in a small phone.
- **Hook text:** at most two lines and eight words, on screen at least 2 s. The CTA is on screen in
  the last scene, not only in the caption (wording in `BRAND.md` §6).
- **End card 1.2 s,** the same on every video: the green field, the app icon, *Bruma*, the line and the
  CTA (`EndCard` in the design system, `BRAND.md` §7). One shared composition. The studio's
  `EndCard.tsx` still draws the retired one: port it before the next render.
- **Covers:** a `StoreCard` from the design system, colour field and two part headline, with the
  headline inside the central 1080 x 1440 (the grid crops to 3:4).
- **Every frame checked for counts** (x/y badges, totals) and covered or cropped before rendering.

## 4. Sound

- An **ambient bed recorded on location** plus 2 to 4 effects (stamp tap, door, water).
- Mastered to **-14 LUFS integrated, -1 dBTP**, two-pass loudnorm. The file stands on its own.
- The Instagram song is laid on top in the app, following the music rule in `BRAND.md` §8.

## 5. QC thresholds (`tools/media/qc.py`)

A render fails on any of:

| Check | Threshold |
| --- | --- |
| Black or frozen frames | none |
| Loudness | -14 LUFS, -1 dBTP |
| Stills | at most 20% of runtime |
| Length | 10 to 15 s, end card included |
| Shot length | 1.5 to 3.5 s, one held shot of 4 to 6 s allowed (read from the edit list) |
| Opening and hook | the first second moves; the hook is on by 0.5 s, held 2 s, at most 8 words |
| End card | 1.2 s |
| Text safe zone | clear of the top 270 px, bottom 670 px and 65 px each side, from Remotion's layout data |
| Text | no dashes. Contrast is judged by the reviewer (white text gets a soft shade, `ink` text goes over light screens); not measured yet |

It writes a contact sheet and the 360 px strip, which the reviewer and the lead look at.

## 6. Who does what

Claude is no longer one session that researches, writes, edits and grades its own work. Each role
is a Claude Code agent in `.claude/agents/`.

| Role | Does | Why separate |
| --- | --- | --- |
| **Producer** (the marketing chat) | edit lists, assembly, sound and motion, talks to the lead | holds the plan and the brand |
| **Strategist** (the Sunday review task) | reads the numbers honestly, decides at most three things, writes next week's briefs | briefs written from nothing; conclusions drawn from noise |
| **Creative director** | judges briefs and scripts cold against the reference Reels with a seven-point check; never rewrites (`.claude/agents/creative-director.md`) | weak ideas reached the lead; a check on the finished file is too late to rescue an idea |
| **Writer** | the script: the idea, every word on screen, checked facts (`.claude/agents/writer.md`) | the editor writing its own words produced captions that narrated the picture |
| **Footage logger** | runs ingest after every trip, rates and tags clips, flags the unusable, reports what the shot list still lacks | keeps the producer's context free |
| **QC reviewer** | watches the finished render cold: runs `qc.py`, scores against two reference Reels, returns pass or fail with reasons; Gemini is its second critic, the one that hears | it never saw the brief, so it cannot be generous the way the old self-gate was (about 5 points generous) |
| **Scout** (monthly) | refreshes the reference library and trend notes | keeps research out of production |

**No critic is trusted until calibrated:** it scores 20 to 30 pieces the lead has already
judged, blind, and only the checks where it agrees with the lead are kept
(`references/calibration.md`, once the lead has given those verdicts). Critics catch defects;
none of them predicts views.

Team set on 14 Dec 2026 from the research in `archive/agent-team-research-2026-12-14.md`.

A week of Reels can run as separate sessions, one per video, each starting from its approved brief.

## 7. Order of work

- **Phase 0, desk (done 14 Dec):** ffmpeg full build; ingest and catalogue the footage we have, the unused 4K
  stock included; Remotion with `Montage` and the end card; `qc.py`; the agents. Then the proof
  remake (§1).
- **Phase 1:** the team (14 Dec: strategist, creative director, writer upgrade, reference
  library, Gemini critic; local sound models declined by the lead on 14 Dec as
  too big a download, so Gemini is the only critic that hears); then `RoadLightsUp` and `PhoneInPlace`, and one series
  with a countable set and a fixed device.
- **Phase 2, needs trips:** the shot list in use; the first briefs from new footage.
