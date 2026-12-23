# Bruma's trip video: what is worth improving

Written 2026-12-23, after version 21 and the fixes T-373 to T-375. It lists only what is **still open**.
The measurements and sources are in [the review](timelapse-video-review-2026-12-22.md). Scores and sizes
of effort are one reviewer's judgement, not measurements.

**Today: the saved video 14 / 20, the whole feature 15 / 20.** A long drive is about a 16, a short day in
Funchal about a 12.

## The list, in order

| # | Improvement | Why it matters | Effort | Who decides |
|---|---|---|---|---|
| 1 | Release the fixes already made | Version 21 still says "90 dias" for 26 | Small | Lead |
| 2 | Try another Android phone | Only one phone has ever saved a video | Small, needs a phone | Lead |
| 3 | Raise the road in a day's video | The subject sits where Instagram puts its caption | Medium | Lead, from a sheet of stills |
| 4 | Simplify the last card | It is the picture people are left with | Medium | Lead, from the same sheet |
| 5 | Make ▶ lead to the good video | Some people may never find it | Medium | Lead, reverses 7 October |
| 6 | Mark the best moment | The film has no peak | Large | Lead, new idea |
| 7 | Help short days in Funchal | They fill only 20 to 25% of the frame | Medium | Lead, from stills |
| 8 | Small things | See below | Small | Mostly none needed |

## 1. Release the fixes already made

The right number of days, the honest message for a hidden day, the screen staying on while saving, the
closer camera, saving on weaker phones and returning to the right day are all built. None is in a user's
hands until version 22.

**Done when:** version 22 is live on Google Play.

## 2. Try another Android phone

Everything was measured on one Huawei P30. The weaker settings were tested by making that phone refuse the
better ones, which is not the same as a weaker phone.

**Do:** on a borrowed mid-range phone, save one day and one whole trip. Note the time, the size and whether
the colours look right. Then send one through WhatsApp and one through Instagram: neither has been tried.

**Done when:** both videos save and play there, or we know what fails.

## 3. Raise the road in a day's video

While it is being drawn, a typical day has 98% of its road in the bottom 35% of the picture, the part
Instagram can cover. The road is under the caption, not off the screen. It matters less on WhatsApp.

The cause is the view from the south with the island resting low. That was chosen on 17 December to avoid
empty sea below, so raising it brings some sea back. A whole trip can stay as it is.

**Do:** stills of the current height beside one or two higher ones, for a south coast day, a levada, a
Funchal day and a day across the island.

**Done when:** most of the road is above the caption area and no word or stamp covers it.

## 4. Simplify the last card

The title, the figures, the stamps, the island, "Feito com Bruma" and two lines of credits share one
picture. For about 0.3 s the credits lie over the road, then they sit against the south coast.

- The empty bottom third is deliberate, because Instagram covers it. It is **not** spare room.
- The room has to come from a smaller title, a smaller island or fewer things.
- The map credits have to stay.

**Done when:** nothing touches the island or the road, and one thing is clearly the most important.

## 5. Make ▶ lead to the good video

▶ plays the plainer film on the flat map. The 3D one is a text link at the top right of it.

- **Smaller step:** make *Fazer o vídeo* a proper button.
- **Bigger step:** ▶ opens the 3D film directly. This reverses the decision of 7 October to keep the
  animated film. The 3D film also needs about 6 to 11 s to prepare, so the wait must be designed first.

**Recommendation:** the smaller step first.

## 6. Mark the best moment

The line draws and then the card appears. Nothing marks the high point of the day.

**Idea, not yet judged by the lead:** one short moment when the road reaches the day's best place, such as
its highest point or a stamp earned. One only, and still 15 seconds in all. It must never show a place the
app hides for privacy.

**Done when:** the lead has seen it moving and likes it. Stills cannot judge this one.

## 7. Help short days in Funchal

The closer camera helped, but in the invented visitor days that were tested, Funchal on foot fills 20% of
the frame and Monte with the Botanical Garden 25%. Long drives fill 59 to 79%.

Coming closer still has a limit: the base map and the mist are not detailed enough for street level. Try it
in the stills for item 3. If it looks poor, leave it.

## 8. Small things

- **Say which place.** "1 dia. 27 km. Uma ilha." fits every day alike. A place name would make it personal.
  Dates stay out, for privacy. The lead decides.
- **Suggest music.** One line after saving: music can be added in Instagram. Its help page says it shows
  fewer silent reels to strangers.
- **The Bruma mark.** The same page says the same of logos. The mark could stay on the last card only, but
  it is how strangers learn the name. Nobody has measured either side. The lead decides.
- **Wrong wording.** After saving one day, the app says it replaced the video "of this trip". It should say
  "of this day".
- **The store text.** It never mentions a video you can save, and still offers to share a picture of a trip,
  which was removed on 23 November.

## Not worth doing now

- **A longer video.** People complained about long ones in Strava. Fifteen seconds is right.
- **Photos inside the video.** Other apps have them, but they bring permissions, privacy and a lot of work.
- **Music built in.** People can add it in Instagram, and it brings licences.
- **Many options.** They were removed on purpose.
- **iPhone.** It needs its own export, and nothing can be tested without an iPhone build.

## Suggested next step

Items 1 and 2 need no design. Items 3, 4 and 7 can share **one sheet of stills**, so the lead chooses once.
If those work, the saved video should reach about 16 / 20.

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
