# Instagram feed plan, December 2026 to February 2027

Prepared 2 December 2026. Four kinds of post take turns so the grid never reads as an advert:

| Kind | Where it lives | What it does |
| --- | --- | --- |
| App posts | `marketing/instagram/post-1..9.png` | explain what Bruma does |
| Photography | `marketing/photography/photo-01..08.jpg` | the island itself, a place label, nothing to sell |
| Stamp of the week | `marketing/stamp-of-the-week/week-01..12.jpg` | one place, its photo and its stamp |
| Reels | `marketing/reels/*.mp4` | reach: also posted to TikTok |

`marketing/photography/feed-preview.jpg` shows the grid as it will look on 8 January, newest
first. Render it again with `bash tools/render-photo-posts.sh` after any change to the plan
(the `FEED` list in `tools/preview-photo-posts.mjs`).

## The one rule: alternate

Every post is either a **flat colour** (an app post, or reels 1 to 3 and 5, whose first frame is a
colour) or a **photo** (photography, stamp of the week, reel 4). Post them in turn, colour then
photo then colour. With three columns, that alternation keeps the grid a checkerboard however
many posts follow, so the order of the posts matters and the dates do not.

The trend videos in `marketing/trends/` go to TikTok first and to Instagram as Reels with
*Mostrar na grelha do perfil* off, so they stay out of this grid. Their carousels count as
photo posts. Their TikTok order is `trends/queue.md`, three a week, readied every Sunday by
the weekly task (`trends/weekly.md`).

## The weekly rhythm

**How they go up (3 Dec):** the image posts below are scheduled from the PC in Meta Business
Suite, by Claude once the lead is signed in there. Reels, these and the trend videos, are
scheduled in the Instagram app, which has the trending audio.

All at about 19:00 Madeira time. Four slots a week while there are app posts and reels left:

- **Monday:** a photo.
- **Wednesday:** a reel, or an app post once the reels are used. Reels also go to TikTok.
- **Friday:** the stamp of the week (reel 4 on the first Friday).
- **Saturday:** an app post.

Missing a day is fine, as long as the next post keeps the alternation. Posting something weak to
fill a slot is not.

## The calendar

Started on Wednesday 2 December, two days early; the dates below follow from that.

| # | Date | Post | Kind |
| --- | --- | --- | --- |
| 1 to 3 | Wed 2 Dec | Day 1: app post 1, photo 1 (Vereda do Areeiro), app post 2. **Posted.** | colour, photo, colour |
| 4 | Fri 4 Dec | Reel 4, "Quantos destes já conheces?" | photo |
| 5 | Sat 5 Dec | App post 3 | colour |
| 6 | Mon 7 Dec | Photo 2, north coast, Santana | photo |
| 7 | Wed 9 Dec | Reel 1, "Quanto da Madeira já viste mesmo?" | colour |
| 8 | Fri 11 Dec | Stamp 1, Pico do Areeiro | photo |
| 9 | Sat 12 Dec | App post 4 | colour |
| 10 | Mon 14 Dec | Photo 3, Rabaçal | photo |
| 11 | Wed 16 Dec | Reel 2, "Coleciona a Madeira" | colour |
| 12 | Fri 18 Dec | Stamp 2, Santana | photo |
| 13 | Sat 19 Dec | App post 5 | colour |
| 14 | Mon 21 Dec | Photo 4, Ponta do Rosto | photo |
| 15 | Wed 23 Dec | Reel 3, "Numa levada, sem rede?" | colour |
| 16 | Fri 25 Dec | Stamp 3, Levada do Alecrim | photo |
| 17 | Sat 26 Dec | App post 6 | colour |
| 18 | Mon 28 Dec | Photo 8, Funchal Christmas lights (kept for the New Year week) | photo |
| 19 | Wed 30 Dec | App post 7 | colour |
| 20 | Fri 1 Jan | Stamp 4, Piscinas Naturais do Porto Moniz | photo |
| 21 | Sat 2 Jan | App post 8 | colour |
| 22 | Mon 4 Jan | Photo 6, Funchal | photo |
| 23 | Wed 6 Jan | App post 9 | colour |
| 24 | Fri 8 Jan | Stamp 5, Praia do Garajau | photo |
| 25 | Wed 13 Jan | Reel 5, "O Bruma, como ele é" (the app's own screens) | colour |

After that the flat colour posts run out; reel 5 is the first colour item to sit between the photos. The stamps carry on every Friday (stamps 6 to 12,
15 Jan to 26 Feb), and photos 5 (Levada do Alecrim) and 7 (Prainha) wait for colour posts to sit
between them, so the checkerboard holds: the souvenir video once it is in Play, and **the launch
price post** (`marketing/instagram/post-launch-price.png`, caption in that folder's README) on
Monday 22 February. The price in Play and the website line change on 1 March.

## Photography captions

Short, the place first, one question to start a conversation. No sales line: the bio has the link.

```
1  Vereda do Areeiro. Qual é o teu trilho preferido na serra? / The Pico do Areeiro trail. Which mountain path is your favourite?
2  A costa norte, em Santana. / The north coast at Santana.
3  Rabaçal. Verde até onde a vista alcança. / Rabaçal. Green as far as you can see.
4  Ponta do Rosto, num dia de nuvens. / Ponta do Rosto on a cloudy day.
5  Levada do Alecrim. Quem já a fez? / Levada do Alecrim. Who has walked it?
6  Funchal, de frente para o mar. / Funchal, facing the sea.
7  Prainha, no Caniçal. Uma das poucas praias de areia escura da ilha. / Prainha in Caniçal, one of the island's few dark sand beaches.
8  As luzes de Natal acenderam no Funchal. Boas festas! / The Christmas lights are on in Funchal. Happy holidays!
```

Hashtags for all eight: `#Madeira #MadeiraIsland #VisitMadeira` plus one for the place
(`#Levadas`, `#Funchal`, `#Santana`).

**Check before posting:** the labels were matched from each photo's position and by eye, not by
the lead. Photo 8 was enlarged from its top edge so the crowd and the performers on stage are out
of frame; photos with people in them stay out unless those people agree.
