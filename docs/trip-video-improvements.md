# Bruma's trip video: what is worth improving

Written 2026-12-23, brought up to date 2026-12-28. It lists what is **still open**. The measurements and
sources are in [the review](archive/timelapse-video-review-2026-12-22.md).

**Scored 23 December, before most of the fixes: the saved video 14 / 20, the whole feature 15 / 20.** One
reviewer's judgement, not a measurement, and not scored again since.

## Done

- **In version 22, live since 24 December:** the right number of days, the honest message for a hidden day,
  the screen on while saving, saving on weaker phones (T-373 to T-375); the road higher and closer, seen from
  the side that shows it, and a calmer last card (T-377).
- **On `main`, for the next version (T-383):** *Fazer o vídeo* is a proper button, a larger preview, a clear
  way to cancel a save, the right words when a day's video replaces an older one, no "0 carimbos".

## Open

| # | Improvement | Why it matters | Effort | Who decides |
|---|---|---|---|---|
| 1 | Try another Android phone | Only one phone has ever saved a video | Small, needs a phone | Lead |
| 2 | ▶ opens the 3D film directly | The flat film comes first, and some people may stop there | Medium | Lead, reverses 7 October |
| 3 | Mark the best moment | The film has no peak | Large | Lead, new idea |
| 4 | Small things | See below | Small | Lead |

**1. Another phone.** Everything was measured on one Huawei P30, and the weaker settings were tested by making
that phone refuse the better ones. On a borrowed mid-range phone, save one day and one whole trip; note the
time, the size and the colours. Then send one through WhatsApp and one through Instagram: neither was tried.

**2. ▶ to the 3D film.** It needs some seconds to prepare, so the wait must be designed first.

**3. The best moment.** One short moment when the road reaches the day's highest point or a stamp. One only,
still 15 seconds in all, and never a place the app hides for privacy. Stills cannot judge it.

**4. Small things.** Say which place ("1 dia. 27 km. Uma ilha." fits every day alike; dates stay out, for
privacy). Suggest adding music in Instagram, after saving. Whether the Bruma mark stays all through or only on
the last card. **The store text** never mentions a video you can save, and still offers to share a picture
of a trip, removed on 23 November (`store/listing/`, all seven languages; the files mirror the live page, so
change both together).

## Not worth doing now

- **A longer video.** People complained about long ones in Strava. Fifteen seconds is right.
- **Photos inside the video.** Permissions, privacy and a lot of work.
- **Music built in.** People can add it in Instagram, and it brings licences.
- **Many options.** They were removed on purpose.
- **iPhone.** It needs its own export, and nothing can be tested without an iPhone build.

## The stills behind T-377

**The stills, 23 December** (`tools/preview-trip-video-choices.mjs`, made-up trips on real roads, nothing in the
app changed): [the road's height](../tools/out/trip-video/options-framing.jpg) and
[the last card](../tools/out/trip-video/options-card.jpg). At the still's moment, 8.2 s, the road's share of
the frame's width:

| | Today | A, higher | B and C, higher and closer |
|---|---|---|---|
| Funchal | 18% | 13% | 45% |
| Levada do Furado | 14% | 11% | 34% |
| South coast | 61% | 40% | 65% |
| Across the island | 44% | 45% | 73% |

A shrinks most days. B puts mist behind the words, which D-119 refused; C fades the top into the sea, so they
can be read. **The lead chose C, and card A, on 23 December: built as T-377, so items 3, 4 and 7 are done.** The lead
also saw that the levada was behind the mountains: the camera now picks the side that shows the road.
