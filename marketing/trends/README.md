# Trend formats: videos and carousels from the lead's own photos and videos

Made 2 December 2026 from the photos and videos the lead added that day. Each one is about the
island first; Bruma comes in only on the end shot (the phone on the app's map and the Play button, `tools/render-end-shot.py`). That is what these formats are for:
they reach people who have never heard of the app, so they have to be worth watching on
their own.

Rendered by `python tools/render-trends.py` (after `python tools/prep-photos.py`) from
`tools/preview-trends.mjs`. Change the words or the shots there, never by editing the output.
1080 x 1920, 30 fps, no sound.

## The rules these follow

- Only the clean copies go out: no GPS (the originals carry it) and **no sound from the
  videos**, which can hold voices.
- Nobody recognisable who did not agree. Left out for that reason: the toboggan riders close up
  (IMG_7509, IMG_7513), the woman in the boat, the festival crowd, the sunbathers close by at
  Garajau, Reis Magos and Porto Moniz. The toboggan video is cut before cars and their plates
  come close. Also left out: a ship's and a hotel's branding, and a beer.
- Only what the photo plainly shows. No "only in Madeira" claims, no distances, prices or
  timetables. The day in Funchal gives times as a suggested plan, nothing more.
- The text is drawn like TikTok's own text tool, so it reads as a post rather than an ad.
  It stays out of the bottom 420 px and the right 180 px.
- No counts of the app's places (D-114). "5 coisas" counts things in the video, not the app.

## Sound: this is what makes them trend

The videos are silent. **Add a trending sound in the app when you post**: in TikTok, *Adicionar
som* and pick from *Em destaque* or *Tendências*; in Instagram, the music note when you edit
the Reel. Those sounds are licensed for use there. The montage is cut at about 0.6 s a shot, so
it suits a fast beat. The lists and the day plan suit something calm. Never add music from
outside the app.

## Where to post

- **TikTok first**: it shows new accounts' videos to strangers far more than Instagram does.
  About three a week.
- **Instagram as Reels**, a day or two after TikTok. When sharing, switch off *Mostrar na grelha
  do perfil* (show in profile grid), so the feed's checkerboard (`feed-plan.md`) is not
  disturbed. They still reach people through the Reels tab and hashtags. If you would rather
  have them in the grid, treat them as photo posts in the alternation.
- **Carousels** go in the Instagram feed as photo posts. They are made to be saved, and saves
  are what Instagram rewards most.

Suggested order: the montage, the landing, *Qual escolhes?*, *Isto não é o Japão*, the hidden
gems, the five things, Porto Santo, the day in Funchal. Lead with the fast and visual ones.
Lists do better once a few people follow.

## The videos

### `madeira-em-15-segundos.mp4`: the montage, 18.4 s

```
A Madeira em 15 segundos 🌋 Qual destes sítios já conheces?

Madeira in 15 seconds. Which of these have you been to?

#Madeira #MadeiraIsland #VisitMadeira #Portugal #TravelTok
```

### `a-aterragem.mp4`: the airport landing, 19.0 s

```
A aterragem de que toda a gente fala ✈️ Já aterraste na Madeira?

The landing everyone talks about. Have you landed in Madeira?

#Madeira #MadeiraAirport #AvGeek #VisitMadeira #Portugal
```

### `qual-escolhes.mp4`: this or that, 16.8 s

Comment bait on purpose: replying to every comment is what makes it travel.

```
Qual escolhes? Diz nos comentários 👇 Areeiro ou Prainha, Fanal ou Porto Santo, Monte Palace ou Câmara de Lobos, Santana ou Paul do Mar, o teleférico ou o Guindaste.

Which one would you pick? Tell us in the comments.

#Madeira #MadeiraIsland #ThisOrThat #VisitMadeira
```

### `nao-e-o-japao.mp4`: "Isto não é o Japão", 14.3 s

```
Isto não é o Japão. É o Jardim Tropical Monte Palace, no Monte, Funchal 🌿

This isn't Japan. It's Monte Palace Tropical Garden, in Monte, Funchal.

#Madeira #Funchal #MontePalace #VisitMadeira #Portugal
```

### `joias-escondidas.mp4`: hidden gems, 19.3 s

```
Joias escondidas da Madeira 💎 Prainha, o túnel da Praia Formosa, o teleférico do Garajau, o baloiço da Ribeira da Janela, a cascata do Paul do Mar e o Miradouro do Guindaste. Guarda para a tua viagem.

Madeira's hidden gems. Save it for your trip.

#Madeira #HiddenGems #MadeiraIsland #VisitMadeira #Portugal
```

### `5-coisas-para-fazer.mp4`: five things to do, 17.3 s

```
5 coisas para fazer na Madeira. Qual falta na lista? 👇

5 things to do in Madeira. What is missing from the list?

#Madeira #MadeiraIsland #Levadas #VisitMadeira #Portugal
```

### `porto-santo.mp4`: the other island, 13.3 s

```
A Madeira também é isto 🏝️ Porto Santo.

Madeira is this too. Porto Santo.

#PortoSanto #Madeira #VisitMadeira #Portugal
```

### `um-dia-no-funchal.mp4`: a day in Funchal, 20.1 s

```
Um dia no Funchal, do forte ao teatro. Guarda para a tua viagem 📌

A day in Funchal, from the fort to the theatre. Save it for your trip.

#Funchal #Madeira #VisitMadeira #Portugal #TravelTips
```

## The carousels (Instagram feed, 1080 x 1350)

Each is the list from its video, one place per slide, a cover first and Bruma last. Upload
the slides in their numbered order.

| Folder | Slides | Caption |
| --- | --- | --- |
| `carousel-joias-escondidas/` | 8 | the hidden gems caption above |
| `carousel-5-coisas-para-fazer/` | 7 | the five things caption above |
| `carousel-um-dia-no-funchal/` | 9 | the day in Funchal caption above |

## The weekly task

Every Sunday at 18:00 a scheduled task readies the next three from `queue.md` (Monday,
Wednesday, Friday) with a caption sheet in `weeks/`, and makes new ones from unused photos when
the queue runs dry. It never posts. How it works: `weekly.md`.

## More of these

The engine takes any photo or video in `marketing/photos-map.json` (`trends`, `trendVideos`).
A new format is a new entry in `REELS` in `tools/preview-trends.mjs`. Good next ones when there
is material: a levada walk filmed as you go, a sunrise at Pico do Areeiro above the clouds, and
"what Madeira costs in a day", once there are prices you have checked yourself.
