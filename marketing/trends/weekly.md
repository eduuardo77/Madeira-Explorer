# The weekly task: a week of TikTok videos ready every Sunday

> **14 Dec 2026:** production now follows `../PRODUCTION.md` (briefs, three gates, QC reviewer);
> the 15/20 gate and the `BRAND.md` section numbers below refer to `../archive/BRAND-until-2026-12-14.md`.

> **11 Dec 2026, superseded rhythm.** TikTok is **paused** until the Instagram funnel converts
> (`../archive/shot-list-18jan-7feb.md`, `../archive/CHANGES-2026-12-11.md`). Cadence is at most 1 post a day in total, 2 to 4 strong
> pieces a week, batched in off blocks; no daily quotas. Any "one a day" or "two a day" below is
> history. Instagram music: Sound Collection, original or ambient audio only (`../BRAND.md`).

Set up 2 Dec 2026 at the lead's request. A scheduled task on the lead's PC (Claude app,
*Scheduled*, `bruma-weekly-videos`) runs every **Sunday at 18:00** and follows this file. It
prepares; **it never publishes**. (Since 3 Dec: a scheduled TikTok cannot be edited and the web studio lacks the app's trending sounds, so silent videos are posted from the phone as drafts with a sound; only videos with a voice are scheduled in TikTok Studio. The week sheet says which is which.) The lead schedules the week's posts in TikTok Studio
(tiktok.com/tiktokstudio, *Carregar*, *Agendar*). Instagram Reels are scheduled by Claude in Meta
Business Suite, one a day at 21:00 (`../archive/feed-plan.md`); the lead only removes each from the grid once live. Change the procedure here, not in the task.

## From 16 Dec 2026: the Play Store identity

**`marketing/BRAND.md` §7 changed on 16 Dec and wins over the section below.** Wherever this file
says *brand look*, it now means the design system linked there. The tools draw it since the same
day, so new pieces are made as before, with these differences:

- **Carousels:** a new entry in `SETS` (`tools/preview-carousels.mjs`) has a `subject`, which picks the
  colour, and either `places` (opens on their list) or `items` (opens on a photo). There is no `look`.
- **Videos:** no drawn orange line and no rule under the hook. `line=` in an older entry is ignored.
- **Pieces already scheduled go out as they are.** A video or carousel rendered before 16 Dec and not
  scheduled yet is rendered again, and looked at, before it goes in the sheet.

## From 8 Dec 2026: the gate, and the rhythm

**Read `marketing/BRAND.md` first, every run.** It wins over anything below that disagrees. Every
post follows it **from 8 Dec 2026** (the lead brought it forward from 18 Jan). The videos and
carousels made before (old looks: boxed, split, serif, the seven new looks of 11 to 17 Jan) are
not used unless re-cut in the brand look and passed through the gate.

**Every run starts with the weekly review (from 13 Dec 2026).** The review task
(`bruma-weekly-review`, Sundays at 16:00) reads TikTok, Instagram and Play two hours before this
run and writes `marketing/metrics/reviews/<Monday>.md`. **This run does not open those sites.**
Read the newest review's section 5, *Next week*, and `marketing/STRATEGY.md`, then pick and make
the week's pieces so they carry out those decisions: the repeat gets most slots, the one test gets
one slot, and nothing the review stopped goes in. Each new piece is made from a hook source in
`STRATEGY.md` §3, for one audience, and its row in the week sheet names the source, the audience
and the pillar, so the next review can read it. If no review was written this week, say so in
the sheet's first line and follow the newest one there is.

**Every piece goes through the gate** in `../archive/content-audit-2026-12-08.md` §5 (20 points, 15 or more
and no line at 0) before it goes in the sheet. Write its score in `queue.md`. A piece under 15 is
not posted.

- **Rhythm (BRAND.md §9):** four videos a week, Monday, Wednesday, Friday and Sunday at 19:00, and
  one carousel on Tuesday at 13:00. Saturday is the lead's own phone in hand video: the sheet only
  reminds them what to film. **An empty slot is better than a weak post**: if there is not enough
  material, the week has fewer, and the sheet's first line says which shots would fill it.
- **Videos** come only from `tools/render-brand-reels.py`: an entry in its `REELS` (a hook, shots
  with subtitles), rendered with `python tools/render-brand-reels.py <id>`. **At least half of
  each video's time is real clips** (`trendVideos`), photos only between them. One language on
  screen (Portuguese), the English in the caption. Each subtitle says only what its shot shows.
  The hook is an idea, not a list, and never a fight: no rankings, red flags, ratings or hot takes.
- **Carousels** are new sets in `tools/preview-carousels.mjs` (tiktok slides
  on, so leave out `tiktok: false`).
- **Captions:** Portuguese first, English after; no dashes; at most one emoji; one call to action
  from BRAND.md §9, never the same twice in a row; no more than six hashtags.
- **Sound advice:** BRAND.md §8, a premium, well known original song; the sheet names one.
- Look at every new video as a frame strip and every slide full size before it goes in the
  sheet, and run the ten point check of BRAND.md §11 on each.

## What a run does

1. `git pull` on `main`. If the working tree has changes in `marketing/trends/` that are not
   this task's, stop and say so in the week sheet's place (the summary): never overwrite.
2. Read `marketing/trends/queue.md`. Take the next rows that are *queued* **and scored 15 or more**, in order (the rest of this step is the old rhythm; BRAND.md §9 and the gate win): **two a day (13:00 and 19:00) on the run of Sun 6 Dec, so fourteen; one a day from the run of Sun 13 Dec, so seven.** The lead asked for volume while the account is new (3 Dec 2026); it was three a week, Monday, Wednesday and Friday.
   **Shuffle the formats (the lead, 6 Dec 2026): never a week of only one format.** Every week
   also gets **one TikTok photo carousel**, posted by hand on Wednesday at 13:00: the next one in
   `marketing/carousels/README.md` whose TikTok date falls in that week (Wed 9 Dec 2026 to
   Wed 6 Jan 2027), or, from the week of 11 Jan 2027 when those are used, a **new one** (below).
   Its caption is in that README; its slides go in the sheet with the song from the When table. Among the week's videos, never two of the same
   look (boxed, split, serif, map) on consecutive days, and never the same place two days running.
3. **If fewer than the run needs are left, make new ones** (below). If there is not enough material for
   them either, take what there is and say in the sheet, first line, how many are missing and
   that new photos or clips are needed in `marketing/photos/`.
4. Check each chosen file exists and plays: `ffprobe` duration between 8 and 60 s, 1080 x 1920.
5. Write `marketing/trends/weeks/<Monday's date>.md` (template below): for each day the file,
   the caption copied **exactly** from `marketing/trends/README.md` or `marketing/reels/README.md`,
   and the sound advice from those files.
6. Mark the chosen rows *ready week of D Mon* in `queue.md`.
7. If the P30 is connected (`adb devices` lists `XPHDU19C02001808`), copy the week's MP4s to
   `/sdcard/DCIM/Bruma/` and run a media scan on each
   (`am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/DCIM/Bruma/<name>`).
   Then the week's carousel slides (`marketing/carousels/<set>/tiktok-NN.jpg`) to
   `/sdcard/Pictures/Bruma carrosseis/` named `<set>-tiktok-NN.jpg`, a media scan each, unless
   they are already there.
   Nothing else on the phone: no app is opened, nothing is posted, no other file touched.
8. Commit only `queue.md`, the week sheet and any new trend or carousel files it made, message written to a
   file and `git commit -F`, subject `Marketing: week of <date>, TikTok videos ready`,
   ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `origin main`.
9. End the run with three lines: the week's videos, whether they are on the P30, and anything the
   lead must look at.

## Making new ones when the queue runs dry

Material: `marketing/photos-map.json` (`trends`, `trendVideos`) and any file in
`marketing/photos/` not named in the map. `prep-photos.py` only cleans files the map names, so
first look at each new one (a small preview, once) and add it to the map: photos to `trends`
with a `[pt, en]` label of what it plainly shows, clips to `trendVideos`; leave out anything the
rules below reject and say why in the map's `_note`. Then run `python tools/prep-photos.py`.

- A new video is a new entry in `REELS` in `tools/preview-trends.mjs`, rendered with
  `python tools/render-trends.py <id>`. Follow the formats already there; the ideas list is at
  the end of `marketing/trends/README.md`. Write its caption into that README.
- **Never reuse a photo already the hook (first shot) of another video**, and do not make a video
  whose shots are mostly ones already used.
- Look at it before queuing it: a frame strip of every shot, read once. Reject on a recognisable
  face, a readable number plate, a brand, or text over the bottom 420 px or right 180 px.
- New ones go into the sheet marked **NEW, look before scheduling**, and into the queue as
  *ready*, never *posted*.

## Making a new carousel

A new set is a new entry in `SETS` in `tools/preview-carousels.mjs` (a `subject` for
the colour, five or six places, one photo each, a line that says only what the photo
plainly shows), rendered with `python tools/render-carousels.py <set>`. Prefer photos not used
as a hook elsewhere. Look at every rendered slide full size before queuing it (faces, plates,
brands, signs of a business). Add its caption, Portuguese first, to `marketing/carousels/README.md`
and its row to the When table with a premium, well known original song (never a remix or meme
sound). In the week sheet, mark it **NEW, look before posting**.

## Rules that never bend (from the marketing record)

- Only the clean copies in `tools/out/photos/` go out: no GPS, no sound from the lead's videos.
- Nobody recognisable who has not agreed. No counts of the app's places (D-114). Never "works
  offline" or "nothing leaves your phone". Only what the photo plainly shows: no prices,
  distances or timetables.
- Portuguese first, English after. **No dash (— or –) in any caption or sheet.**
- Never a real trip from the lead's phone (D-016). Never footage from other creators.
- Never publish, schedule, comment or message on any platform. Never open TikTok or Instagram.

## Week sheet template

```
# Semana de 7 Dez 2026

Mudos: rascunho no telemóvel com um som em tendência, publicar à hora. Com voz: podem ser agendados em TikTok Studio. Instagram (Reel, sem grelha) um ou dois dias depois, agendado na app do Instagram com o áudio dela.

## Segunda 7 Dez: `trends/a-aterragem.mp4` (19.0 s)

Som: um que esteja em Tendências, calmo ou épico.

    <caption, exactly as in the README>

## Terça 8 Dez: ...
## Quarta 9 Dez: ... (and so on to Sunday)

Na P30: sim, em DCIM/Bruma.
```
