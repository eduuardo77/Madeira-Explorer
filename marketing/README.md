# Marketing, from launch: what was decided and what exists

The record of the marketing work begun on 2 December 2026, nine days after Bruma went live on
Google Play (23 Nov). The older `docs/marketing-plan.md` (August) covers the listing and ASO
before launch; this file covers the push after it. Keep it current as items close.

**`BRAND.md` is the standing brand guide** (identity, goals, personality, voice, look, what we
post, the check before posting). Anything made from now on follows it; where an older rule in
this file disagrees, `BRAND.md` wins.

**`content-audit-2026-12-08.md` is the fix plan** (8 Dec): Claude's own work scored 9/20, the
bar is 15, with a quality gate every piece must pass and the order of work to get there.

**`plan-30-dias-2026-12-11.md` is the calendar to 9 Jan** (10 Dec): every booked post labelled by hook source and audience, seven new pieces with scripts (two need the lead on camera), Instagram's empty days filled by TikTok's winners, Story link sets twice a week.

**`STRATEGY.md` is what each post is for** (10 Dec): the business, the audiences, six hook sources that come from them, each pillar judged on its own number. **The weekly review** (`metrics/README.md`) runs every Sunday, writes `metrics/reviews/<Monday>.md` and moves the lines of `metrics/learnings.md`; the Sunday production run follows its decisions. First review: `metrics/reviews/2026-11-30.md`.

**`metrics/hooks.md` is the hook test** (10 Dec): seven short looping videos, one hook type each, two of them A/B pairs on the same footage, read on Thursdays.

**`action-2026-12-10.md` is what to try next** (10 Dec, *"my pages are really quiet"*): useful carousels on TikTok (two made, on the P30), the founder on camera, fifteen minutes a day in TikTok search.

**`downloads-plan-2026-12-09.md` is the install plan** (9 Dec, after *"5 downloads"*): 3,000
Instagram profile visits gave 1 link click and 21 Play page visitors gave 5 installs, so the leak is
social to store, not the store. Ranked actions and ready copy for every channel; every link now goes
through `bruma.lol/get?p=<source>&m=social` so installs are counted by source.

## Where it started

Play Console, 2 to 29 November:

| | |
| --- | --- |
| Store listing impressions | 376 in 28 days, about 50 a day |
| Opened the store page | 25, about 7% of impressions |
| Installed | 0 |

Both halves were failing: few people find the listing, and none of those who do install. So the
first installs have to come from outside the store (Instagram, partners, press), and the listing
has to convert before paid reach is worth anything.

## Progress

**8 December, evening: the gate applied.** After the self-audit (`content-audit-2026-12-08.md`,
9/20) the lead said "apply now": `BRAND.md` rules from today, not 18 Jan. Every scheduled post
was scored; 82 of 92 pulled, 11 remain (5 on TikTok to 17 Dec, 6 on Instagram to 31 Dec, all 16
or 17). The one time tasks for the old Reels of 4 to 17 Jan are disabled. The lead also asked for
a weekly read of what worked on both platforms, built on in the next pieces (audit §11,
`trends/weekly.md`).

**2 December 2026, day 1 on Instagram.** Started two days ahead of the plan.

- **@bruma.madeira is set up:**
  - Profile name *Bruma: Madeira Levadas & Roads*, the agreed bio, and a link to bruma.lol.
  - Posts 1 to 3 are up: app post 1, photo 1 (Vereda do Areeiro), app post 2. Photo 1 was
    first uploaded at 1:1, which cut its text, and was reposted at 4:5.
  - **The four Highlights are up**, with the seal covers (option A). Left to right: *Como
    usar* (renamed from *Como funciona*, which was cut off), *Carimbos*, *Porto Santo*,
    *Privacidade*. Instagram puts the newest Highlight first, so they had to be remade in
    reverse order.
- **End of the day:** 3 posts, 0 followers, 26 following. Nobody outside the lead's contacts
  has seen the account yet. That is expected for a new account, and why the next step is
  outreach, not more posts.
- **Made the same day:**
  - Reel 5 (the app's own screens, demo month).
  - The launch price post.
  - Partner cards and their QR page.
  - The photography posts.
  - The feed calendar to 8 January.
- **TikTok's first post, the same evening:** the montage (`trends/madeira-em-15-segundos.mp4`) on
  @bruma.madeira, posted from the P30 at the lead's go. TikTok added its own sound ("Extraordinary
  Moment"). Camera and contacts access declined. Then the profile: the app icon as the photo (not
  posted as a story) and the bio *Cada estrada e levada da Madeira, no teu mapa. Every road and
  levada, mapped.* The name stays "Bruma": TikTok allows one change a week and it was changed
  on 2 Dec, so the longer name waits until 9 Dec.
- **A weekly task, the same evening:** every Sunday at 18:00 a scheduled task on the lead's PC
  prepares the next week's three TikTok videos (Monday, Wednesday, Friday) from
  `trends/queue.md`, writes their captions in `trends/weeks/`, and copies them to the P30 if it
  is plugged in. It never publishes: the lead schedules them in TikTok Studio. How it works:
  `trends/weekly.md`. The queue holds about three weeks; after that it needs new photos.
- **Next** (as of 2 Dec):
  - Friday 4 Dec: reel 4, on Instagram and TikTok.
  - Every day: the growth steps under *Open*.

**3 December 2026: fourteen more videos, and two a day.** The lead asked for volume while
the account is new, controversy included, and a video that sells the app with an AI voice.

- **Nine text videos** in the trend engine, built to start arguments in the comments: *Madeira
  ou Açores*, two *red flags*, two *notas honestas* (scores are a draft for the lead to veto),
  the banana hot take, Porto Santo against the Algarve, *não devia partilhar isto*, and *isto é
  bruma* (expectation against reality, then where the app's name comes from).
- **Four with an AI voice and word by word captions**, a new tool,
  `tools/render-voice-reels.py` (Microsoft neural voices through `edge-tts`): the app sold
  straight in Portuguese and in English, on its own screens with the demo month; *Dia 1*, a
  build in public opener using November's real Play Console numbers (376 shown, 0 installed);
  and five mistakes in Portuguese and English.
- Five new photos in the map (Caniço, a banana tree at Monte, Ponta do Garajau, Ribeira Brava,
  its bananas). Two left out: a shop sign, sunbathers in front.
- **Cadence:** two a day until 13 Dec, then one a day (`trends/queue.md`, `trends/weekly.md`).
  Thursday to Sunday is in `trends/weeks/2026-12-03.md`; all fourteen new files are on the P30
  in `DCIM/Bruma`. Captions and why each works: `trends/README.md`, *Batch 2*.
- *Madeira ou Açores* was toned down the same day: the lead found "A Madeira ganha" too
  offensive. It now names no winner and invites the Azoreans to show their favourite spot.
- **Scheduling, and what TikTok does not allow.** Claude uploaded and scheduled all eight of
  Thursday to Sunday in TikTok Studio from the lead's Chrome. Then the lead wanted a trending
  sound on them, and **a scheduled TikTok cannot be edited**, and the web studio's sounds are
  not the app's trending ones. So the six silent ones were deleted from the schedule and are
  posted by hand from the P30: prepared as drafts with a sound, published at their time (the
  app cannot schedule). Only the two voice videos stay scheduled on the web (*Dia 1* Sat 13:00,
  the app video Sun 19:00, both labelled AI generated). The lead had three drafts ready by the
  afternoon. **The rule from now on:** silent videos go through the phone app with a sound;
  videos with a voice can be scheduled in TikTok Studio. Guide: `trends/weeks/2026-12-03.md`.
  Captions for the phone: `Download/legendas-bruma.txt` on the P30.
- TikTok's upload in Chrome takes 10 MB a file, so web uploads are re-encodes in
  `tools/out/tiktok-upload/` (not in git). The montage of 2 Dec stood at 576 views and 15 likes
  a day later.
- **Instagram, scheduled 3 Dec.** Sixteen grid posts, Fri 4 to Wed 30 Dec, all at 19:00, set by
  Claude in Meta Business Suite: the image posts and reels 1 to 4, each Reel with a sound from
  Business Suite's own music library (it has one; the earlier worry was unfounded). The order was
  reshuffled so no place repeats within a fortnight; the calendar and the reasons are in
  `feed-plan.md`. Business Suite cannot keep a Reel off the grid, so the lead removes each
  **trend video** Reel from the grid once live. At the lead's request (they wanted the account
  current, not waiting three days) those run **one a day at 21:00, Thu 3 to Sun 20 Dec**,
  eighteen Reels, each with a library sound; the list is in `feed-plan.md`.
- **Two new trend videos, 3 Dec, to post at once** on TikTok and as Instagram Reels:
  `nao-e-a-irlanda` (part two of the Japan one) and `levada-ou-vereda`, from photos never used in a
  trend video. Captions in `trends/README.md` and the week sheet.
- **More volume, 4 Dec:** four more new videos (`onde-vais-a-banhos`, `coisas-muito-madeira`,
  `da-nota-a-vista`, `flamingos`), scheduled on Instagram as a second daily Reel at 13:00, Sat 5
  to Tue 8; on TikTok the lead posts them by hand (`trends/weeks/2026-12-04.md`).

**7 December 2026: a brand audit and a new direction, proposed.** `brand-audit-2026-12-07.md`:
the diagnosis (four visual languages on one grid, stills where footage wins, following 867 to 575
followers), the positioning (*Bruma doesn't tell you where to go. It remembers where you went.*),
one visual identity built from the app's own colours with the orange trace as the signature,
five Reels to film, 30 days from 18 Jan, and the path to installs. Nothing scheduled was changed;
four questions for the lead at its end. The lead kept the scheduled Reels to 17 Jan as made; the
new identity starts on 18 Jan.

**7 December, later: the pipeline brought in line with `BRAND.md`** (the lead: "align both").
The five grid posts of 20 Jan to 17 Feb were rebuilt as photo-led carousels in the brand look
(the three photo carousels, and app posts 8 and 9 as `instagram/sem-rede/` and
`instagram/feito-na-madeira/`); their 19 Jan task was rewritten to match. The Sunday TikTok task
now reads `BRAND.md` first and, for any day from 18 Jan, makes only brand-look videos
(`tools/render-brand-reels.py`, first one `trends/ha-dias-de-bruma.mp4`) and carousels, four
videos and a carousel a week. The kit they share: `tools/lib/brand-kit.mjs`.

**7 December, evening: the app recorded again from version 18** (`app-screens/v18/`, its README
says how): five stills and four clips, the demo month on the emulator, built from version 18's
own source. The old captures had an old build's trace, a 43/81 badge and Google's place pins.
Found: the map users see draws lit roads in `#B33A0A`, not the brand guide's `#FF9A3C` (which is
the share picture's line); the lead chose the bright `#FF9A3C` the same evening (`BRAND.md` §7, `app-screens/v18/two-oranges.png`).

**7 December, night: what to film for 18 Jan to 7 Feb** (`shot-list-18jan-7feb.md`). Seven
outings (Pico do Areeiro, the north coast by car, the cloud drive, Caldeirão Verde, the east
end, Levada do Rei, a quiet coast), each shot tied to its Reel, deadlines from 10 to 31 Jan. Open
with the lead: whether the P30's own map may appear in the phone in hand shots, and three driving
tips for *Driving in Madeira*.

## The plan and the press release

Two living docs in Claude Docs, the full text of each:

- **Go to Market Plan:** https://claude.ai/artifact/BMdjyDsgdswP5hqwizD7cA. Audiences
  (visitors and residents), positioning, channels, a 90 day sequence, what we measure, what not
  to do. A foundation check (what was already done) sits inside it.
- **Press release** (Portuguese, with an English version and a fact sheet):
  https://claude.ai/artifact/Q5wZD8DPPzZYTgZk55fZkm. Placeholders to fill before sending:
  contact phone, the lead's quote, a photo of the lead.

## Rules for everything public

- **No counts** of places, levadas or stamps (D-114): they change with every content update.
- **Never** "works offline" or "nothing leaves your phone". Say *"The app never sends your trip
  to us"*, the privacy policy's own line, and *"recording keeps working with no signal"*.
- **No battery figure** until one is measured (D-041).
- **Demo data only**, never someone's real trip (D-016). The lead's photos go out only as the
  metadata-free copies `tools/prep-photos.py` makes; the originals in `marketing/photos/` carry
  GPS and stay out of git. Nobody in a photo who has not agreed to be there.
- **Portuguese first, English after**, German where tourists will read it. No dashes.
- **Music: mainstream but premium** (the lead, 6 Dec). Well-known songs with some class: classics,
  polished pop, piano and film scores, always the original version. Never meme sounds, sped-up or
  DJ remixes, or viral novelty audio: the Banana remix on the banana Reel read as cheap.
- **The launch price** is €2.99 until 28 February 2027, then €5.99. The website says so; the
  line changes on 1 March. Print never mentions a price.

## What exists

| What | Where | Made by |
| --- | --- | --- |
| Website (bruma.lol), price and privacy lines | `site/` | hand, `node tools/build-site.mjs` checks |
| Play listing text, no counts | `store/listing/{en,pt,de}.txt` | hand |
| Store screenshot 3, new headline | `store/screenshots/*/3.png` | `tools/store-shots.html` |
| Instagram profile and nine app posts | `marketing/instagram/` | `bash tools/render-instagram.sh` |
| Stamp of the week, twelve posts | `marketing/stamp-of-the-week/` | `bash tools/render-stamp-week.sh` |
| Photography, eight posts | `marketing/photography/` | `bash tools/render-photo-posts.sh` |
| Four reels for Instagram and TikTok | `marketing/reels/` | `python tools/render-reels.py` |
| Reel 5, the app's own screens recorded on the emulator with the demo month | `marketing/reels/` | `bash tools/record-demo-reel.sh`, then `python tools/render-demo-reel.py` |
| Seventeen trend videos and three carousels from the lead's photos and videos (montage, lists, this or that, the landing, red flags, ratings, hot takes) | `marketing/trends/` | `python tools/prep-photos.py`, then `python tools/render-trends.py` |
| Five voice over videos (AI voice, word by word captions): the app sold in PT and EN, build in public day 1, five mistakes PT and EN | `marketing/trends/vo-*.mp4` | `python tools/render-voice-reels.py` (needs `pip install edge-tts` and the internet) |
| Feed calendar, 2 Dec to 26 Feb | `marketing/feed-plan.md` | |
| Instagram Highlights, covers and stories | `marketing/highlights/` | `bash tools/render-highlights.sh` |
| Partner cards (A6, print ready) and their QR page | `marketing/partners/`, `site/get.html` | `python tools/render-partner-cards.py` |

Each folder's README has the captions and the posting notes. Change a design in its generator,
never by editing the output.

## Accounts

- Instagram **@bruma.madeira**: created by the lead. Profile name "Bruma: Madeira Levadas &
  Roads".
- Website: **bruma.lol** on Vercel. bruma.pt was taken; brumamadeira.com is the one to buy.
- Instagram bio, 147 characters, and the TikTok name, handle (bruma.madeira) and bio: drafted in
  `marketing/instagram/README.md`. The Instagram ones are live.
- TikTok **@bruma.madeira** exists (created by the lead), first video 2 Dec; photo and bio set 2 Dec. Name "Bruma" for now; from 9 Dec it can become
  "Bruma: Madeira Levadas & Roads" (TikTok's once a week limit).
- Not yet claimed: Facebook, YouTube.

**7 December, night: TikTok scheduled to 17 Dec by Claude** (the lead: "schedule and upload all
the videos you have", songs "premium sophisticated aesthetic and not sad nor ratchet"). Seventeen
posts in TikTok Studio from the lead's Chrome, each with an original studio recording from TikTok's
library, faded out over 2 s: two a day to Sun 13 Dec, then one at 19:00, plus the two beach and
town carousels at 13:00 on Wed 9 and 16 Dec. The list, with sounds, heads
`trends/weeks/2026-12-07.md`. Studio takes nothing past ten days ahead, so 18 Dec on is still
open. `notas-honestas` and `notas-honestas-2` were left out (their scores wait for the lead);
`levada-do-rei` and `nao-e-o-japao` took their slots.

**7 December, night: the Instagram duplicates removed by Claude** (the lead: "You can delete
them"). Re-scheduling with a new sound had left two posts in nine slots, and Business Suite shows
"Original audio" for both copies, so the old one could not be told from the new. Both were deleted
in each pair and the new-sound version scheduled once: flamingos and *medo de alturas* (8 Dec),
*Fanal* (10), *céus* (11), *Fajã dos Padres* (14), *Red flags parte 2* (15, Feeling Good),
*Opinião impopular* (16, Sweet Disposition), *Expectativa vs realidade* (17, Midnight City). The
serious cut of *Conduzir na Madeira* (22 Dec) is gone too. A scan afterwards: 58 posts from 8 Dec,
no caption twice. Mon 7 Dec *Qual escolhes* was not checked; it was due before the scan began.

## Open, and whose

| Item | Who |
| --- | --- |
| **Listing in Play review since 9 Dec, as one review of ten changes:** the new short descriptions (EN, PT, DE), the corrected privacy paragraph (EN, PT, DE) and new listings in French, Spanish, Dutch and Polish, pasted from `store/listing/`. Once live, check one of the new languages on the store page | Claude |
| Press email: phone number, a quote and a photo of the lead, then Claude finishes the release and the four emails (§5.5, §5.6 of the plan) | lead, then Claude |
| **A Story a day with a link sticker**, the seven in `stories/link-week/` in order (how: its README) | lead, from 10 Dec |
| Send the Visit Madeira and Startup Madeira emails, and the hosts snippet to hosts you know (plan §8) | lead |
| **Schedule `almoco-em-porto-moniz` on TikTok for Sat 2 Jan 21:00**: TikTok Studio takes it from about 23 Dec; caption in `trends/README.md`, *TikTok volume, 8 Dec night*. (`a-pista-da-madeira` took its 19 Dec slot, scheduled 10 Dec, the airport being the one theme with numbers behind it) | Claude, 23 Dec |
| **The numbers loop** (`metrics/README.md`, 10 Dec): read Monday and Thursday into `metrics/posts.csv`, run `tools/content-scoreboard.py`, and let its rules choose the next unbooked slots. First test: the 10 to 18 Dec TikTok posts, motion against still openers, read Thu 17 Dec | Claude |
| Read again on 16 Dec: Instagram insights for a second week, brand Reels included (`instagram-insights-2026-12-09.md`); the lead reads one retention curve in the app | Claude, the lead |
| **Play: declare trader status by February 2027**, or Google removes the developer profile and its apps (Play Console home, "Declare seu status de comerciante") | lead |
| Google Search Console for bruma.lol, submit `sitemap.xml` (needs a DNS record) | lead |
| **Phase 1 of the content fix**: renderer (legible hook, real sound, the line over the road, app dissolve, 360 px strips), then re-cuts through the gate. Brief: `content-audit-2026-12-08.md` §12 | Claude |
| Delete the held voice video, public on TikTok since 6 Dec | lead |
| Instagram following 1,077 to 621: stop following, unfollow slowly | lead |
| Install numbers since launch, from Play Console | lead |
| Allow the Sunday task to read TikTok and Instagram (update of `bruma-weekly-videos` was blocked by the permission check) | lead |
| Play Console: paste the listing text, upload screenshot 3, developer name "Bruma", trader status | lead |
| Five honest reviews from people who actually use it | lead |
| ~~Instagram day 1~~ done 2 Dec (posts 1 to 3); then the calendar in `feed-plan.md` | lead |
| ~~Instagram Highlights~~ up 2 Dec, in order; add the stamp of the week to *Carimbos* on Fridays (it moves that Highlight to the front) | lead |
| First followers: send the profile to the lead's own contacts, ask them to share Friday's reel in their stories; finish Instagram's setup checklist and post a first story | lead |
| Daily, about 15 minutes: real comments on Madeira hiking, guide and photography accounts; a location tag on every post | lead |
| Reach beyond Instagram: the same reels on TikTok from 4 Dec; one helpful post each in Madeira hiking, expat and travel Facebook groups (rules first) and r/madeira; a Collab post with a local photographer or guide | lead (drafts of the WhatsApp message and the group post offered, declined for now) |
| Measure installs, not followers: Play Console weekly, partner tags by referrer | lead |
| Press release: fill the placeholders, send before 12 Dec | lead, then send |
| Buy brumamadeira.com, a business email on it | lead |
| ~~Claim the TikTok name~~ done; claim Facebook and YouTube | lead |
| TikTok name to "Bruma: Madeira Levadas & Roads", from 9 Dec (once a week limit) | lead |
| Every week: the videos in that Sunday's `trends/weeks/` sheet (two a day to 13 Dec, then one at 19:00). **8 to 17 Dec are scheduled in TikTok Studio** (Claude, 7 Dec); from 18 Dec as before. Silent ones: drafts with a premium, well-known sound in the TikTok app (never a meme or remix), published at their time. Voice ones: held since 5 Dec. Instagram Reels are scheduled by Claude in Business Suite (one a day at 21:00 to 20 Dec). Reply to every comment in the first hour | lead |
| TikTok, the 21:00 Reels of 21 Dec to 10 Jan, one a day, as drafts with the sound named, published at 21:00. Guide doc with calendar and captions: https://claude.ai/artifact/JDFVDCubg5bGBJviximUxw. Videos on the P30 in the Bruma album, captions in Download/legendas-tiktok-21dez-10jan.txt (6 Dec) | lead |
| Photo carousels (`carousels/`), shuffled with the videos at the lead's ask (never a week of one format). Instagram grid at 19:00: Sat 2 Jan (scheduled), Wed 6 Jan (12 Dec task), Wed 20 Jan, 3 Feb, 17 Feb (19 Jan task, with app posts 8 and 9 on 27 Jan and 10 Feb). TikTok photo posts at 13:00 by hand on Wed 9, 16, 23, 30 Dec and 6 Jan (the Sunday task puts each in its week sheet), then one new a week from that task. Steps in the TikTok guide doc | lead, Claude |
| Schedule the January grid posts (from Fri 1 Jan, `feed-plan.md`) in Business Suite | Claude, late December |
| Remove each trend Reel from the Instagram grid once it is live (one a day at 21:00, Thu 3 to Sun 20 Dec, list in `feed-plan.md`) | lead |
| Check the scores in `notas-honestas-2` so it can go out | lead |
| Post `nao-e-a-irlanda` and `levada-ou-vereda` now, TikTok and Instagram Reels (off the grid), with a sound | lead |
| From Mon 18 Jan the Instagram Reels follow `BRAND.md` instead of this row: four a week at 19:00 (Mon, Wed, Fri, Sun), brand look only. Until then: schedule the next trend Reels, daily at 21:00 from Mon 18 Jan, and fill the 13:00 slot from Fri 25 Dec as new videos are made (21:00 filled to Sun 3 Jan on 6 Dec and 13:00 to Thu 24 Dec; three looks, serif, split and boxed, never two of one kind back to back) | Claude |
| Schedule the seven ready Reels for 21:00 Mon 4 to Sun 10 Jan (captions and sounds in trends/README.md): Business Suite takes at most 29 days ahead, so from 21:00 on Sat 12 Dec | Claude |
| Schedule the seven new-look Reels for 21:00 Mon 11 to Sun 17 Jan (quiz, postcards, colours, letter, grid, chat, film; captions and sounds in trends/README.md): Business Suite takes them from 21:00 on Sat 19 Dec; a one-time task does it then (`bruma-schedule-reels-11-to-17-jan`, Sat 19 Dec 21:30) | Claude |
| Post the four of 4 Dec on TikTok by hand (they are already scheduled on Instagram) | lead |
| ~~New photos~~ 95 added 5 Dec; six videos made from them, more to come. Short vertical clips are still welcome | lead |
| New photos and short vertical clips into `marketing/photos/`: the queue lasts to about 21 Dec | lead |
| Delete the two voice videos still scheduled: TikTok Studio, *Dia 1* (Sat 5 Dec 13:00) and *A app que a Madeira* (Sun 6 Dec 19:00), Publicações, the three dots, Eliminar; Business Suite, *A app que a Madeira* (Tue 8 Dec) and *5 erros* (Fri 11 Dec), both showing *Failed to publish* | lead, before 13:00 on 5 Dec |
| Voice over videos (`vo-*.mp4`): on hold since 5 Dec. Re-paced the same day with a new English voice, but the lead finds the AI voices not good enough yet; the Portuguese voice cannot improve in edge-tts. Only revisit if the lead records the lines or a better voice turns up | lead decides |
| First ten partners: who, and a tag each in `marketing/partners/partners.json` | draft, then lead |
| Print the partner cards | lead |
| The souvenir video in a Play release; then a reel from a demo trip, and reel 5 recorded again without its painted out *Fazer o vídeo* | build, then lead |
| Launch price post, Mon 22 Feb (made: `marketing/instagram/post-launch-price.png`); change the Play price and the website line on 1 Mar | lead |
