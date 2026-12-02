# Marketing, from launch: what was decided and what exists

The record of the marketing work begun on 2 December 2026, nine days after Bruma went live on
Google Play (23 Nov). The older `docs/marketing-plan.md` (August) covers the listing and ASO
before launch; this file covers the push after it. Keep it current as items close.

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
| Feed calendar, 2 Dec to 26 Feb | `marketing/feed-plan.md` | |
| Instagram Highlights, covers and stories | `marketing/highlights/` | `bash tools/render-highlights.sh` |
| Partner cards (A6, print ready) and their QR page | `marketing/partners/`, `site/get.html` | `python tools/render-partner-cards.py` |

Each folder's README has the captions and the posting notes. Change a design in its generator,
never by editing the output.

## Accounts

- Instagram **@bruma.madeira**: created by the lead. Profile name "Bruma: Madeira Levadas &
  Roads".
- Website: **bruma.lol** on Vercel. bruma.pt was taken; brumamadeira.com is the one to buy.
- Not yet claimed: TikTok, Facebook, YouTube.

## Open, and whose

| Item | Who |
| --- | --- |
| Play Console: paste the listing text, upload screenshot 3, developer name "Bruma", trader status | lead |
| Five honest reviews from people who actually use it | lead |
| ~~Instagram day 1~~ done 2 Dec (posts 1 to 3); then the calendar in `feed-plan.md` | lead |
| Press release: fill the placeholders, send before 12 Dec | lead, then send |
| Buy brumamadeira.com, a business email on it | lead |
| Claim the TikTok, Facebook and YouTube names | lead |
| First ten partners: who, and a tag each in `marketing/partners/partners.json` | draft, then lead |
| Print the partner cards | lead |
| The souvenir video in a Play release; then a reel from a demo trip | build, then lead |
| Launch price post, Mon 22 Feb (made: `marketing/instagram/post-launch-price.png`); change the Play price and the website line on 1 Mar | lead |
