# The hook test, from 10 Dec 2026

The lead, 10 Dec: *"Explore all different types of hooks and see what works and what not. We need
more retention on the videos."* Retention is TikTok's *average watch time over length* and
*watched to the end*, read in Studio (`README.md` here). It is the number every other one follows.

## What we know before the test (10 Dec, 19 posts)

- Most viewers leave in the first second. Held on TikTok sits between 12% and 32%.
- The only opener that moved (the plane landing) held best on both platforms: 32%, 6% to the end.
- Questions over a still lost on both (median 17%).
- The app shown first held no better than a 15 s video while being 37 s long.
- Every posted video ended on a 2.5 s static end card: a still at the end is a reason to swipe
  before the video counts as watched to the end.

## The test

Seven videos, each built around **one hook type**, everything else held as alike as the footage
allows: every one opens on footage that moves, runs 8 to 11 s, and has **no end card**, so it
loops (a loop that replays counts as watch time; Bruma goes in the caption). All on TikTok in the
same 13:00 slot, one a day, so time of day is not the difference. Label in `posts.csv`:
`opener=motion`, `hook=` the type below.

| Video | Hook type | Words on screen | A/B pair (same footage) |
| --- | --- | --- | --- |
| `pov-window-seat` | `pov` | *POV: your window seat at Madeira airport.* (English) | `a-pista-da-madeira`, `claim`, 19 Dec |
| `sem-palavras` | `none` | no words until *Madeira.* on the last shot | |
| `liga-o-som` | `sound` | *Liga o som.* Water, waterfall, waves, louder than a bed | |
| `a-madeira-nao-tem-praias` | `contrarian` | *Dizem que a Madeira não tem praias.* | |
| `espera-pelo-ultimo` | `open-loop` | *Três sítios da Madeira. Espera pelo último.* | |
| `580-metros` | `number` | *580 metros.* | `por-baixo-do-cabo-girao`, `place`, 9 Dec |
| `flying-to-madeira` | `address` | *Flying to Madeira this winter? Three things first.* (English, ends on the app) | |

What each one tests, in one line:

- **pov**: put the viewer in the seat. The airport is the one theme with a record.
- **none**: does text in the first second help or hurt? If this one holds as well, the words go
  later.
- **sound**: an instruction, then a payoff for following it. Only works if people listen.
- **contrarian**: a thing people believe, answered with footage. Curiosity, and it is true.
- **open-loop**: a promise held to the last shot, so leaving early costs something.
- **number**: a bare figure with no context; the context is the reason to stay.
- **address**: speak to the one person the app is for. Also tests the app shot at the end of a
  short video.

## Made and where

Rendered 10 Dec by `tools/render-brand-reels.py` (new options: `hook=''`, `end=False`,
`sound_db`), each checked from its 360 px strip; gate scores 15 to 17 in `../trends/queue.md`.
On the P30 in **Movies, Bruma ganchos**, captions in Download, `legendas-ganchos-10-dez.txt`.
Proposed on TikTok at 13:00, one a day: `pov-window-seat` 13 Dec, `sem-palavras` 14,
`liga-o-som` 15, `a-madeira-nao-tem-praias` 16, `espera-pelo-ultimo` 17, `580-metros` 18,
`flying-to-madeira` 19. **Scheduled in TikTok Studio 10 Dec (the lead's yes): the five on 14, 16, 17,
18 and 19 Dec, captions from the file above, each with its own sound.** By hand from the P30:
`pov-window-seat` 13 Dec and `liga-o-som` 15 Dec. Two need care: `pov-window-seat` is silent (the cabin sound was never
cleared), so it goes up by hand with a song; `liga-o-som` must go up with **no** song.

Found while making them: four clips of the lead's never used (IMG_1622, 1680, 2110: a vehicle
on the airport apron and runway, a plane landing ahead; IMG_1697: a beach). The airport ones would
be the strongest footage the account has, but they look like airside filming. Not used until the
lead says they may be posted.

## How it is read

Thursday reading (`README.md`): each piece once it is 48 hours old. For each, held %, watched to
the end %, and the retention curve's drop at 1 s and 3 s (Studio, *Análise*, *Retenção*). Then:

1. **Rank the seven by held.** Do not rank by views: views follow held, and seven single posts
   are noisy.
2. **The two A/B pairs** are the cleanest result: same footage, different words. A gap of more
   than 5 points of held means the hook did it.
3. **What wins gets three more** (rule 1 in `README.md`): the top two types make the next week's
   new pieces. A type that lands below the account median on its one post is not dropped yet;
   one post decides nothing (rule 3), it gets one more try with different footage.
4. **No end card vs the end card**: compare *watched to the end* of these seven against the
   booked pieces of the same days, which all end on the card. If the loop wins clearly, propose a
   `BRAND.md` change: the end card only on conversion pieces.

## Readings

| Date | Result | Next |
| --- | --- | --- |
