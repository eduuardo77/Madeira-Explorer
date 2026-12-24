# January 2027, second half: five pieces in English

Made 24 Dec 2026. Three Reels, one carousel, one photo post, for Instagram and TikTok. **Nothing here is scheduled.**
Reels: `<slug>.mp4` with `<slug>-cover.jpg` in this folder (edit lists: `marketing/studio/edits/`). Carousel:
`../../carousels/madeira-by-weather/`. Photo: `../../photography/drive-to-1818/`. In those two, `instagram-NN.jpg` is for the
grid and `tiktok-NN.jpg` for TikTok photo mode. Stills are drawn by `tools/render-posts.mjs`.

The dates are a proposal: Instagram is booked to 13 Jan, and Fridays (stamps), Wed 20 and Wed 27 are taken.

| Piece | Hook | Proposed, 19:00 |
| --- | --- | --- |
| Photo `drive-to-1818` | 1,818 metres up. You can drive there. | Thu 14 Jan |
| Reel `before-you-land` | Save this before you land in Madeira. | Sat 16 Jan |
| Reel `north-in-cloud` | Funchal is sunny. The north is in cloud. Drive anyway. | Tue 19 Jan |
| Carousel `madeira-by-weather` | Cloudy in Madeira? Try the other side. | Sat 23 Jan |
| Reel `one-beach` | The plan: one beach. The day: half the island. | Tue 26 Jan |

**Checks, 24 Dec.** `qc.py` passes on all three Reels. The reviewer failed the first cuts (voices in the Seixal sea, the
*Demo trip.* note over cloud, no plane sound); all three points were fixed. Gemini heard the new north cut: no voices. It has not
heard the final airport cut or the new beach cut, and **no person has listened to any of them**.

**Sound.** The files carry real sea recorded in Madeira and work as they are. If music goes on top, keep it low.
Instagram: Sound Collection only, searching for *acoustic*, *indie* or *chill*, with a light guitar and a steady beat.
TikTok: what its library offers this account, warm and well known, in the spirit of *Lovely Day* (Bill Withers), *Dreams*
(Fleetwood Mac) or *Island in the Sun* (Weezer). Nobody has checked that they are available there. No remixes, no meme sounds.

The trips in the phone are drawn by the app's own code and nobody made them: *Demo trip.* stays in the caption.

## `drive-to-1818`

```
Pico do Areeiro is the island's third-highest peak, and the road goes all the way up.

It is colder at the top than on the coast. Bring a jacket, even if you left Funchal in a T-shirt.

Bruma draws the road up on your map. Free map on Google Play, for Android. Link in bio.

#Madeira #PicoDoAreeiro #MadeiraIsland #MadeiraRoadTrip #VisitMadeira
```

TikTok: `The road goes all the way up. Bring a jacket. Free map on Google Play, for Android. Link in bio. #madeira #picodoareeiro #madeiraisland #traveltok`

## `before-you-land`

```
Flying to Madeira? Install the map at home, before the trip. It draws your roads from the first drive, and it cannot draw the ones from before you had it.

Send this to whoever is driving. Demo trip.

Free map on Google Play, for Android. Link in bio.

#Madeira #MadeiraTravel #MadeiraAirport #MadeiraIsland #MadeiraRoadTrip
```

TikTok: `Install it before you fly. It draws every road from the airport on. Demo trip. Free map on Google Play, for Android. Link in bio. #madeira #madeiraairport #madeiratravel #traveltips`

## `north-in-cloud`

```
Garajau, with Funchal across the bay. Then Porto da Cruz, on the north coast. Two different days, but you can get both in one.

Which side are you staying on? Demo trip on the map.

Free map on Google Play, for Android. Link in bio.

#Madeira #PortoDaCruz #Funchal #MadeiraIsland #MadeiraRoadTrip
```

TikTok: `Sun on one side, cloud on the other. Go and see both. Demo trip. Free map on Google Play, for Android. Link in bio. #madeira #funchal #portodacruz #roadtrip`

## `madeira-by-weather`

```
Save this for the first cloudy morning of your trip.

North in cloud: go south.
Clear up high: Pico do Areeiro first.
Fog at Fanal: go anyway.
Rain in Funchal: Mercado dos Lavradores.
Sun everywhere: Porto Moniz.

Weather changes fast up high, so check before you drive.

Bruma draws the roads you take. Demo trip on the map. Free map on Google Play, for Android. Link in bio.

#Madeira #MadeiraTravel #MadeiraIsland #Fanal #VisitMadeira
```

TikTok: `Save this for the first cloudy morning. Demo trip on the map. Free map on Google Play, for Android. Link in bio. #madeira #madeiratravel #traveltips #fanal`

Sources: the places' own lines in `content/pois.json`; south warmer and drier, visitmadeira.com (*Weather in Madeira*);
clouds building at the peaks through the morning, webcam-madeira.pages.dev (*Madeira weather guide*), one guide only; Fanal
colder than the coast, businessclass.com (*Fanal Forest*).

## `one-beach`

```
Calheta was the plan. Then Porto Moniz, then São Vicente, then back to Funchal.

Who do you know who drives like this? Demo trip.

Free map on Google Play, for Android. Link in bio.

#Madeira #Calheta #PortoMoniz #MadeiraRoadTrip #MadeiraIsland
```

TikTok: `The plan was Calheta. Demo trip. Free map on Google Play, for Android. Link in bio. #madeira #roadtrip #calheta #madeiraisland`
