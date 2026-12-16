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
  do perfil* (show in profile grid), so the feed's checkerboard (`../archive/feed-plan.md`) is not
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

## Batch 2, 3 December: built to start arguments

The lead asked for more volume while the account is new, and for formats that get people
commenting, controversy included. Nine text videos, same engine as above (`REELS` in
`tools/preview-trends.mjs`), and five with an AI voice (`tools/render-voice-reels.py`, below).

**Why these work:** every one ends on something people want to answer: a rivalry (Madeira or
the Azores), a score they disagree with, a list they can count themselves against. The
comments are the reach. **Reply to every comment in the first hour**, and to the angry ones
best of all, kindly and with a joke. A good reply can become a *Responder com vídeo* (Reply
with video), which is a free next video.

**The lead decides before posting:**

- **The scores in *notas-honestas* are a draft.** Change any you do not believe; Marina do
  Funchal at 6/10 is there on purpose as the one people will argue with.
- *madeira-ou-acores* invites Azoreans into the comments, friendly: no winner is declared
  (the lead found the first cut, "Madeira wins", too offensive). Reply warmly.

### `madeira-ou-acores.mp4`: Madeira or the Azores, 15.4 s

Toned down on 3 Dec at the lead's word: the first cut declared Madeira the winner, which read
as offensive. Now it names no winner and invites the Azoreans to show their own places.

```
Madeira ou Açores? Não é preciso escolher 💚💙 Açorianos, mostrem-nos o vosso sítio preferido 👇

Madeira or the Azores? No need to choose. Azoreans, show us your favourite spot.

#Madeira #Acores #Azores #MadeiraIsland #Portugal
```

### `red-flags.mp4`: red flags on a Madeira trip, 17.4 s

```
Red flags numa viagem à Madeira 🚩 Quantas tens? Sê honesto 👇

Red flags on a Madeira trip. How many do you have? Be honest.

#Madeira #RedFlags #VisitMadeira #MadeiraIsland #Levadas
```

### `notas-honestas.mp4`: honest ratings, 17.3 s

```
Dei nota a sítios da Madeira, sem filtro. Concordas? Qual merecia mais? 👇

Rating Madeira spots, no filter. Agree? Which one deserves more?

#Madeira #MadeiraIsland #VisitMadeira #Portugal #Rating
```

### `banana.mp4`: one hot take, 9.8 s

Short on purpose: it loops, and loops count as watch time.

```
A banana da Madeira é mais pequena. E é a melhor do mundo. Mudem-me a opinião 🍌

Madeira bananas are smaller. And the best in the world. Change my mind.

#Madeira #Banana #BananaDaMadeira #MadeiraIsland #Portugal
```

### `nao-devia-partilhar.mp4`: "I shouldn't be sharing this", 15.4 s

```
Eu não devia partilhar isto 🤫 Ponta do Garajau, Caniço, Curral das Freiras, Jardim do Mar, Ribeira Brava, Garajau, Câmara de Lobos. Guarda antes que eu apague.

I shouldn't be sharing this. Save it before I delete it.

#Madeira #HiddenGems #MadeiraIsland #VisitMadeira #Portugal
```

### `isto-e-bruma.mp4`: expectation, reality, and the app's name, 11.6 s

```
Expectativa vs realidade na serra 😅 Isto tem nome: bruma. E foi daí que veio o nome da nossa app.

Expectation vs reality in the mountains. This has a name: bruma, the mist. It's where our app got its name.

#Madeira #ExpectationVsReality #MadeiraIsland #Levadas #Portugal
```

## Batch 3, 3 December: two to post at once

The lead asked for two videos to go up straight away on TikTok and Instagram. Both are made
only from photos never used in a trend video before (stamp and photography photos), so neither
repeats a shot the account has already shown.

### `nao-e-a-irlanda.mp4`: part two of "Isto não é o Japão", 15.8 s

Places that look like somewhere else, each pinned to where it really is: Ponta do Rosto, the
north coast at Santana, Vereda do Areeiro, Fanal, Porto Santo, then Rocha do Navio. The
comparisons are said as looks, not facts. Sound: something epic or dreamy that builds.

```
Isto não é a Irlanda. Nem o Havai, nem os Dolomitas, nem as Caraíbas. É tudo a Madeira 💚 Qual te enganou? 👇

This isn't Ireland. Or Hawaii, the Dolomites or the Caribbean. It's all Madeira. Which one fooled you?

#Madeira #MadeiraIsland #VisitMadeira #Portugal #TravelTok
```

### `levada-ou-vereda.mp4`: a two word explainer, 14.8 s

A levada is a water channel with the path beside it (Levada do Alecrim); a vereda is a footpath
over the mountains (Vereda do Areeiro). Ends on Rabaçal asking which one you are. Sound:
something calm, acoustic.

```
Levada ou vereda? Muita gente confunde 👀 A levada é um canal de água com o caminho ao lado. A vereda é um trilho a pé pela serra. E tu, és mais de qual? 👇 O Bruma desenha as duas no teu mapa.

Levada or vereda? A levada is a water channel with the path beside it; a vereda is a footpath over the mountains. Which one are you? Bruma draws both on your map.

#Madeira #Levadas #MadeiraIsland #Hiking #VisitMadeira
```

## Batch 4, 4 December: more volume

The lead asked for more posts on both platforms. Four more, again from photos new to these
videos (the radar on Pico do Areeiro, the flamingos at Monte Palace, the bananas at Fajã dos
Padres, Garajau beach, Pico do Facho). On Instagram they are a second daily Reel at 13:00.

### `onde-vais-a-banhos.mp4`: 15.4 s

The kinds of shore, numbered: Garajau pebbles, Prainha's dark sand, Funchal's sea pools, Porto Santo's golden sand. Sound on Instagram: Sunroof, Nicky Youre.

```
Praias na Madeira: calhau, areia escura, piscinas no mar ou areia dourada? Qual é a tua? 👇

Beaches in Madeira: pebbles, dark sand, sea pools or golden sand? Which is yours?

#Madeira #MadeiraIsland #PortoSanto #Praia #VisitMadeira
```

### `coisas-muito-madeira.mp4`: 15.3 s

A list of what the island is like, said as that and not as a claim that it is alone in it. Sound on Instagram: Walking On Sunshine, Katrina and The Waves.

```
Coisas típicas da Madeira 🍌 Casas de colmo em Santana, caminhar ao lado de uma levada, descer o Monte num cesto, subir ao Pico do Areeiro. O que falta? 👇

Typical Madeira things. What is missing?

#Madeira #MadeiraIsland #VisitMadeira #Levadas #Portugal
```

### `da-nota-a-vista.mp4`: 14.2 s

Four views with no score given: the comments give them. Sound on Instagram: Comptine d'un autre été, Yann Tiersen.

```
Dá nota de 0 a 10 a cada vista 👇 Pico do Facho, Penha d'Águia, Ponta do Rosto e Caniço. Qual levou 10?

Rate each view from 0 to 10. Which one got a 10?

#Madeira #MadeiraIsland #Miradouro #VisitMadeira #Portugal
```

### `flamingos.mp4`: 8.6 s

A short loop, the surprise first. Sound on Instagram: Isn't She Lovely, Stevie Wonder (Flamingo until 7 Dec).

```
Não sabia que havia flamingos na Madeira 🦩 Estão no Jardim Tropical Monte Palace, no Funchal.

Didn't know Madeira had flamingos. They're in Monte Palace Tropical Garden, Funchal.

#Madeira #Funchal #MontePalace #Flamingos #VisitMadeira
```

## Batch 5, 5 December: the two slots the voice videos left

Photos are reused here (only two fresh ones are usable), each in a new angle and kept apart from
the videos of the days around it.

### `medo-de-alturas.mp4`: 15.7 s

Levels of height, each shown as it is: the Monte cable car, the glass viewpoint at Guindaste, the
Garajau cable car down the cliff, the Areeiro ridge path. Sound on Instagram: Mission Impossible
Flute Fail, Kayhin, until 7 Dec; now Don't Stop Me Now, Queen.

```
Madeira para quem tem medo de alturas 😅 Até onde chegavas? 1, 2, 3 ou 4? 👇

Madeira if you're scared of heights. How far would you get?

#Madeira #MadeiraIsland #VisitMadeira #Portugal #TravelTok
```

### `ceus-da-madeira.mp4`: 14.8 s

Skies only. No sunset or sunrise is claimed: a photo cannot tell them apart. Sound on Instagram:
Gymnopédie No. 1 until 7 Dec; now Blue Skies, Ella Fitzgerald.

```
Ninguém fala dos céus da Madeira ☁️ Qual é o teu preferido? 👇

Nobody talks about Madeira's skies. Which one is your favourite?

#Madeira #MadeiraIsland #VisitMadeira #Portugal #TravelTok
```

## Batch 6, 5 December: the lead's new photos

From 95 photos the lead added on 5 Dec. Every shot was looked at full size before scheduling (the lead asked for clean, professional videos), and the formats vary: a list, this or that, one walk, a POV, a village, a reveal.

### `comida-da-madeira.mp4`

A list, each dish named only as what the plate plainly is. The fish photo is cropped from the top so a diner's hand stays out. Sound on Instagram: Put Your Records On, Corinne Bailey Rae.

```
Comida da Madeira que tens de provar 🍽️ Espada com banana, lapas, bolo do caco e fruta do Mercado dos Lavradores. Qual provavas primeiro? 👇

Madeira food you have to try: black scabbard fish with banana, limpets, bolo do caco and fruit from the market. Which would you try first?

#Madeira #MadeiraIsland #MadeiraFood #Funchal #Portugal
```

### `fanal-nevoeiro-ou-sol.mp4`

This or that: a split screen, then each side full. Sound on Instagram: Sunny, Bobby Hebb (Holocene until 7 Dec).

```
Fanal com nevoeiro ou com sol? O mesmo campo, dois dias diferentes. Qual preferes? 👇

Fanal in fog or in sun? The same field on two different days. Which do you prefer?

#Madeira #Fanal #MadeiraIsland #VisitMadeira #Portugal
```

### `levada-do-rei.mp4`

One walk, in the order it was walked. Sound on Instagram: Bloom, The Paper Kites.

```
Levada do Rei 🌿 Segue a placa e entras na floresta. Já fizeste esta levada? 👇

Levada do Rei: follow the sign into the forest. Have you walked it?

#Madeira #Levadas #LevadaDoRei #Hiking #VisitMadeira
```

### `cabo-girao.mp4`

POV, the straight down view first. Sound on Instagram: Cornfield Chase, Hans Zimmer.

```
POV: olhas para baixo no Cabo Girão 😳 Tinhas coragem? 👇

POV: you look down at Cabo Girão. Would you dare?

#Madeira #CaboGirao #MadeiraIsland #VisitMadeira #Portugal
```

### `porto-da-cruz.mp4`

One village, a save for later ending. The big cliff is not named: which rock it is was not checked. Sound on Instagram: Riptide, Vance Joy.

```
Já foste ao Porto da Cruz? 🌊 Calhau, piscinas no mar e falésias enormes. Guarda para a próxima volta 📌

Have you been to Porto da Cruz? Pebbles, sea pools and huge cliffs. Save it for your next drive.

#Madeira #PortoDaCruz #MadeiraIsland #VisitMadeira #Portugal
```

### `faja-dos-padres.mp4`

A reveal: the cliff from the top, then what sits at its foot. Sound on Instagram: La Mer, Charles Trenet (ocean eyes until 7 Dec).

```
Lá em baixo, ao pé desta falésia, fica a Fajã dos Padres 🌊 Já desceste? 👇

Down there, at the foot of this cliff, is Fajã dos Padres. Have you been down?

#Madeira #FajaDosPadres #MadeiraIsland #VisitMadeira #Portugal
```

## Batch 7, 5 December: more of the lead's photos

Every shot looked at full size. Formats: a quiz, a road trip in numbered stops, one place at three hours, and three place pieces. Found and fixed in review: two emojis that wrapped onto a line of their own, two near identical Areeiro shots, an end shot with a sign and posts across it, and English lines that only repeated a place name (now left out by the renderer).

### `onde-e-isto-curral.mp4`

A quiz: the view first, then the answer. Ends on the opening view, not on the wooden sign at the stream. Sound on Instagram: Experience, Ludovico Einaudi.

```
Sabes onde é isto? 🤔 Uma aldeia no fundo de um vale, rodeada de montanhas. Diz nos comentários se acertaste 👇

Do you know where this is? A village at the bottom of a valley, ringed by mountains. Tell us in the comments if you got it.

#Madeira #CurralDasFreiras #MadeiraIsland #VisitMadeira #Portugal
```

### `costa-norte-de-carro.mp4`

A road trip, west to east, the stops numbered in the order you reach them. Sound on Instagram: Dreams, Fleetwood Mac.

```
Costa norte de carro, em 4 paragens: Miradouro do Véu da Noiva, São Vicente, São Jorge e Rocha do Navio. Que paragem juntavas? 👇

The north coast by car, in 4 stops: the Véu da Noiva viewpoint, São Vicente, São Jorge and Rocha do Navio. Which stop would you add?

#Madeira #MadeiraRoadTrip #SaoVicente #Santana #Portugal
```

### `canico-a-qualquer-hora.mp4`

The same coast at three hours of the day; the times on screen are the photos' own (EXIF). Sound on Instagram: Here Comes The Sun, The Beatles.

```
Caniço às 11h45, às 19h15 e às 20h26. A mesma costa, três luzes diferentes. A que horas preferes? 👇

Caniço at 11:45 am, 7:15 pm and 8:26 pm. The same coast, three different lights. Which time do you prefer?

#Madeira #Canico #MadeiraIsland #VisitMadeira #Portugal
```

### `acima-das-nuvens.mp4`

Pico do Areeiro above the clouds, then the railed path and the valley. Sound on Instagram: Nuvole Bianche, Ludovico Einaudi.

```
Acima das nuvens no Pico do Areeiro ☁️ Já subiste? 👇

Above the clouds at Pico do Areeiro. Have you been up?

#Madeira #PicoDoAreeiro #MadeiraIsland #MadeiraHiking #Portugal
```

### `costa-oeste.mp4`

Paul do Mar, Jardim do Mar and Calheta, opened and closed on a street of coloured houses. Sound on Instagram: Sunset Lover, Petit Biscuit.

```
A costa oeste da Madeira tem outras cores: Paul do Mar, Jardim do Mar e Calheta. Já foste? 👇

Madeira's west coast has other colours: Paul do Mar, Jardim do Mar and Calheta. Have you been?

#Madeira #Calheta #JardimDoMar #PaulDoMar #Portugal
```

### `sao-jorge.mp4`

One village, three views: the stone house, the sea arch, the house again. Sound on Instagram: Banana Pancakes, Jack Johnson.

```
São Jorge, na costa norte. Já paraste aqui? Guarda para a próxima volta 📌

São Jorge, on the north coast. Have you stopped here? Save it for your next drive.

#Madeira #SaoJorge #Santana #MadeiraIsland #Portugal
```

## The map Reel, 5 December: `mapa-72-dias.mp4`

The lead's own 72 days (24 Sep to 4 Dec): the island lighting up road by road. First cut was the
video the app makes; the lead: the idea is nice but that timelapse "is a bit weird", needs polish.
Redrawn for the Reel: the whole island still and centred, only the roads move, paced by new ground,
a date running under it, serif type in the style of @madeirafunapp, no counters (D-114), the home
area masked as every export is (D-040). `node tools/map-reel-data.mjs --db <copy> --trip 31 --until
2026-12-04`, then `python tools/render-map-reel.py`. Not scheduled yet.

```
72 dias na Madeira, cada estrada desenhada sozinha no mapa. Liga o Bruma uma vez e esquece: as tuas viagens aparecem no mapa. Grátis no Google Play.

72 days in Madeira, every road drawn on the map by itself. Turn Bruma on once and forget it: your trips appear on the map. Free on Google Play.

#Madeira #MadeiraIsland #MadeiraRoadTrip #VisitMadeira #Portugal
```

## The map Reels for real trips, 5 December: `mapa-3-dias.mp4`, `mapa-2-dias.mp4`

The lead: a tourist is not in Madeira for 72 days; make them for realistic trips, the family's own
of four days or less. Two outings in trip 31 read as seeing the island: 16 to 18 Oct and 21 to 22 Nov
(each 116 to 161 km a day, out to both ends of the island). Under the island: Dia 1, Dia 2, then the
dates. `node tools/map-reel-data.mjs --db <copy> --trip 31 --from 2026-10-16 --until 2026-10-18 --out oct16`
(and `--from 2026-11-21 --until 2026-11-22 --out nov21`), then `python tools/render-map-reel.py`.
Not scheduled yet. `mapa-72-dias` stays as made, not for posting.

**Redrawn the same day.** The lead: more appealing colours, real photos of the most famous places,
a professional and clean look. The island is now the app's own map tiles with their relief,
recoloured green on a deep blue sea (`tools/lib/map-reel-basemap.html`, drawn once by headless
Chrome and cut to the coast, since the marine reserves came out as green blobs at sea), white
serif type, an orange line. When the line reaches a famous place the trip passed, it stops for a
moment and the lead's own photo of it comes up under the island, its name on it. Each photo was
taken within metres of that trip's road and checked full size (people at Porto Moniz and Paul do
Mar are specks, nobody recognisable; no business names). 3 dias: Cabo Girão, Porto Moniz, Fanal,
Ponta de São Lourenço, Santana. 2 dias: Ponta de São Lourenço, Santana, Cabo Girão, Paul do Mar.

**Then, the lead: show more of the photos.** Each photo now opens out of its pin on the map to the
whole screen, is held about a second and a half with a slow push in, its name and day above the part
of the screen Instagram's caption covers, then fades back to the map as the line goes on. The
drawing itself is shorter (6 to 6.5 s), so the photos carry more of the Reel: 3 dias about 23 s,
2 dias about 21 s with the end shot.

**Then, the lead: "a bit boring".** What the frames showed: the first seconds were a still map
under a block of text, where most viewers leave; only a thin line moved on a small island; every
photo was a still. Now each opens on the lead's own clip of Penha d'Águia from Portela with the
headline over it, which folds into its pin on the map; a camera follows the line close over the
relief, then pulls back to the whole route with the headline and dates; Paul do Mar plays the
lead's waterfall clip (2 dias); the text on the map is one small line. 3 dias 24 s, 2 dias 22 s,
plus the end shot. `mapa-72-dias` stays as the earlier script made it.

```
3 dias na Madeira, de carro. Cabo Girão, Porto Moniz, Fanal, Ponta de São Lourenço e Santana. Cada estrada desenhada sozinha no mapa, sem tocar no telemóvel. Grátis no Google Play.

3 days in Madeira by car. Cabo Girão, Porto Moniz, Fanal, Ponta de São Lourenço and Santana. Every road drawn on the map by itself, phone in your pocket. Free on Google Play.

#Madeira #MadeiraIsland #MadeiraRoadTrip #VisitMadeira #Portugal
```

```
2 dias na Madeira. Ponta de São Lourenço, Santana, Cabo Girão e Paul do Mar. Cada estrada desenhada sozinha no mapa, sem tocar no telemóvel. Grátis no Google Play.

2 days in Madeira. Ponta de São Lourenço, Santana, Cabo Girão and Paul do Mar. Every road drawn on the map by itself, phone in your pocket. Free on Google Play.

#Madeira #MadeiraIsland #MadeiraRoadTrip #VisitMadeira #Portugal
```

## Quiet Reels, 5 December: `conduzir-na-madeira.mp4`, `inverno-na-madeira.mp4`

A third look, so the 13:00 slot does not run two of a kind back to back (the lead, 5 Dec: the map
Reels shuffled with other formats). Serif type (Sitka, Georgia italic for the English) over the
lead's own photos, no boxes, no map. Made by `tools/render-quiet-reels.py`; both end on the shared
end shot.

- `conduzir-na-madeira.mp4`, first cut: one photo of a coastal road pushed in, four tips held as
  a list. **Replaced the same evening**: the lead found it too serious. The new one, same name, is
  a boxed trend video (`tools/preview-trends.mjs`): the same advice said lightly ("O GPS diz 20
  minutos. As vistas dizem uma hora"), one bright shot per tip, 18.6 s. Tue 22 Dec 13:00, sound
  Riptide (Vance Joy), cover the title. The first cut is still scheduled beside it until the lead
  deletes it (caption opens "Conduzir na Madeira: o que convém saber").
- `inverno-na-madeira.mp4`, 13.3 s: four January photos (Monte cable car, a banana plant at Monte,
  Caniço, Calheta), each with the day its EXIF records, so "this is winter here" is the photos'
  claim. Garajau was dropped (people in shot), Ribeira da Janela too (its date broke the order).
  Wed 23 Dec 13:00, sound It's Beginning to Look a Lot Like Christmas (Michael Bublé), cover the
  title over the cable car.

Upload copies (crf 22) in tools/out/tiktok-upload; Business Suite refuses files over about 10 MB. Business Suite's Reel composer creates its file input only when *Add Video* is clicked (10 Dec): patch `HTMLInputElement.prototype.click` to keep a file input in the page instead of opening the picker, click *Add Video*, then attach the file to that input with the browser's file upload.

```
Conduzir na Madeira, o guia descontraído 🚗

1. O GPS diz 20 minutos. As vistas dizem uma hora.
2. Vês um miradouro? Para. Ninguém tem pressa.
3. A descer, mudança baixa. Os travões agradecem.
4. Nevoeiro na serra? Faz parte do passeio.

E nos túneis, luzes ligadas 😉

Guarda para a viagem. O Bruma desenha no teu mapa cada estrada que fazes, sozinho. Grátis no Google Play.

Driving in Madeira, the relaxed guide: the GPS says 20 minutes, the views say an hour. See a viewpoint? Stop. Downhill, low gear. Fog in the mountains is part of the ride. Save it for your trip.

#Madeira #MadeiraIsland #VisitMadeira #MadeiraRoadTrip #DrivingInMadeira
```

```
Inverno na Madeira. Fotos tiradas entre 3 e 10 de janeiro: Monte, Caniço e Calheta.
Onde passavas o inverno? 👇

O Bruma guarda no teu mapa cada sítio onde estiveste. Grátis no Google Play.

Winter in Madeira. Photos taken between 3 and 10 January: Monte, Caniço and Calheta. Where would you spend the winter?

#Madeira #MadeiraIsland #VisitMadeira #InvernoNaMadeira #WinterInMadeira
```

## The 21:00 week from Mon 21 Dec, made 5 December evening

From photos never used before, checked full size (left out: a knee in a rowing boat, restaurant
terraces, bathers, a resort's sign; the waterfall cropped above a shoe). Three looks, never two of
one kind in a row across both slots: serif (`render-quiet-reels.py`), split "ou" (two photos
stacked), boxed text (both in `preview-trends.mjs`).

| 21:00 | Video | Look | Sound |
| --- | --- | --- | --- |
| Mon 21 | `levada-do-alecrim.mp4`, Rabaçal to the waterfall | serif | Clair de Lune, Debussy |
| Tue 22 | `machico-de-cima-ou-de-baixo.mp4`, Pico do Facho or the beach | split | Upside Down, Jack Johnson |
| Wed 23 | `parque-tematico-santana.mp4`, boats, koi, a peacock | boxed | Better Together, Jack Johnson |
| Thu 24 | `bola-do-areeiro.mp4`, the radar dome and the view beside it | boxed | Fly Me To The Moon, Frank Sinatra and Count Basie |
| Fri 25 | `ponta-do-rosto-dois-dias.mp4`, 18 Oct or 21 Nov, the dates the photos record | split | Last Christmas, Wham! |
| Sat 26 | `um-dia-no-norte.mp4`, Faial, Santana, Levada do Rei | serif | Re: Stacks, Bon Iver |
| Sun 27 | `praias-de-calhau.mp4`, pebbles, and yes, sand at Machico | boxed | Kokomo, The Beach Boys |

Covers are each video's opening frame. Captions:

```
Segue a levada até ao fim. Levada do Alecrim, no Rabaçal.
Já foste até ao fim? 👇

O Bruma desenha no teu mapa cada levada que percorres. Grátis no Google Play.

Follow the levada to the end. Levada do Alecrim, Rabaçal. Have you walked to the end?

#Madeira #MadeiraIsland #VisitMadeira #Levadas #Rabacal
```

```
Machico, de cima ou cá em baixo? Do Pico do Facho vê-se a baía inteira. Lá em baixo, a praia de areia.
Qual preferes? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Machico from above or down below? From Pico do Facho you see the whole bay. Down below, the sandy beach. Which do you prefer?

#Madeira #MadeiraIsland #VisitMadeira #Machico
```

```
Um lago com barcos a remos, peixes que vêm dizer olá e um pavão a passear. Parque Temático da Madeira, em Santana.
Já conhecias? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

A lake with rowing boats, fish that come to say hello and a peacock out for a walk. Madeira Theme Park, Santana. Did you know it?

#Madeira #MadeiraIsland #VisitMadeira #Santana
```

```
No topo do Pico do Areeiro há uma bola gigante. É um radar da Força Aérea, e a placa diz que estás a 1810 metros.
E mesmo ao lado, esta vista.
Sabias o que era? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

On top of Pico do Areeiro there is a giant ball. It is an Air Force radar, and the sign says you are at 1,810 metres. Right next to it, this view. Did you know what it was?

#Madeira #MadeiraIsland #VisitMadeira #PicoDoAreeiro
```

```
Ponta do Rosto, o mesmo sítio em dois dias: 18 de outubro e 21 de novembro.
Outubro ou novembro? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Ponta do Rosto, the same spot on two days: 18 October and 21 November. October or November?

#Madeira #MadeiraIsland #VisitMadeira #Canical
```

```
Um dia no norte: o Faial, as casas de Santana e a vista da Levada do Rei.
Norte ou sul? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

A day up north: Faial, the Santana houses and the view from Levada do Rei. North or south?

#Madeira #MadeiraIsland #VisitMadeira #Santana #LevadaDoRei
```

```
Na Madeira, muitas praias são de calhau: Praia Formosa, Garajau, Reis Magos. E sim, também há areia, em Machico.
Calhau ou areia? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

In Madeira, many beaches are pebbles: Praia Formosa, Garajau, Reis Magos. And yes, there is sand too, in Machico. Pebbles or sand?

#Madeira #MadeiraIsland #VisitMadeira #MadeiraBeaches
```

## The 21:00 week from Mon 28 Dec, made 5 December evening, scheduled 6 December

Same rules as the week before. Swapped on sight: a beach restaurant with diners (IMG_3502) and
recognisable people on Porto Santo (IMG_0145). Sounds follow the music rule of 6 Dec: original
versions of well known songs, never a remix or a cover (the search often offers those first).

| 21:00 | Video | Look | Sound |
| --- | --- | --- | --- |
| Mon 28 | `ver-o-mar.mp4`, Garajau, a sea cave at Praia Formosa, Reis Magos | serif | Sea of Love, Cat Power |
| Tue 29 | `levada-do-rei-agua-ou-vista.mp4`, the water or the valley | split | Rivers and Roads, The Head and the Heart |
| Wed 30 | `um-dia-no-monte.mp4`, cable car, toboggan, Monte Palace flamingos | boxed | Mr. Blue Sky, Electric Light Orchestra |
| Thu 31 | `2026-mes-a-mes.mp4`, one photo a month, closing on Feliz 2027 | serif | Happy New Year, ABBA |
| Fri 1 Jan | `em-2027-na-madeira.mp4`, five things for the new year | boxed | Celebration, Kool and The Gang |
| Sat 2 | `serra-ou-mar.mp4`, Pico do Areeiro or Porto da Cruz | split | Young Folks, Peter Bjorn and John |
| Sun 3 | `domingo-em-porto-santo.mp4`, the beach, Vila Baleira, more beach | serif | Sunday Morning, Maroon 5 |

Covers are each video's opening frame. Captions:

```
Ver o mar. Ponta do Garajau, uma gruta na Praia Formosa e os Reis Magos.
Qual destes? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Watching the sea: Ponta do Garajau, a sea cave at Praia Formosa and Reis Magos. Which one?

#Madeira #MadeiraIsland #VisitMadeira #Funchal #Canico
```

```
Levada do Rei: a água ou a vista? De um lado a levada, do outro o vale.
Qual escolhes? 👇

O Bruma desenha no teu mapa cada levada que percorres. Grátis no Google Play.

Levada do Rei: the water or the view? The levada on one side, the valley on the other. Which do you pick?

#Madeira #MadeiraIsland #VisitMadeira #Levadas #LevadaDoRei
```

```
Um dia no Monte: sobe de teleférico, desce de carro de cesto e, pelo meio, flamingos nos jardins do Monte Palace.
Já fizeste as três? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

A day in Monte: up by cable car, down by toboggan, and flamingos in the Monte Palace gardens along the way. Have you done all three?

#Madeira #MadeiraIsland #VisitMadeira #Monte #Funchal
```

```
2026 na Madeira, mês a mês: uma foto por mês, de janeiro a dezembro.
Que mês foi o teu? 👇

Feliz 2027! O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

2026 in Madeira, month by month: one photo a month, January to December. Which month was yours? Happy 2027!

#Madeira #MadeiraIsland #VisitMadeira #FelizAnoNovo #HappyNewYear
```

```
Em 2027, na Madeira: 5 coisas para fazer.

1. Subir ao Pico do Areeiro.
2. Ver o Fanal no nevoeiro.
3. Ir até ao fim da Ponta de São Lourenço.
4. Nadar no Porto Moniz.
5. Atravessar para o Porto Santo.

Qual fazes primeiro? 👇 Guarda para o ano.

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

In 2027, in Madeira: climb Pico do Areeiro, see Fanal in the fog, walk to the end of Ponta de São Lourenço, swim at Porto Moniz, cross over to Porto Santo. Which one first?

#Madeira #MadeiraIsland #VisitMadeira #Madeira2027
```

```
Sábado: serra ou mar? O Pico do Areeiro ou o Porto da Cruz.
Para onde vais? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Saturday: mountains or sea? Pico do Areeiro or Porto da Cruz. Where are you going?

#Madeira #MadeiraIsland #VisitMadeira #PicoDoAreeiro #PortoDaCruz
```

```
Domingo em Porto Santo: a praia, Vila Baleira e mais praia.
Já atravessaste? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Sunday on Porto Santo: the beach, Vila Baleira and more beach. Have you made the crossing?

#PortoSanto #Madeira #VisitMadeira #VisitPortoSanto
```

## The 21:00 week from Mon 4 Jan, made 6 December, NOT YET SCHEDULED

Business Suite schedules a Reel at most 29 days ahead, so on 6 Dec none of these could go in.
All seven fit in one sitting from 21:00 on Sat 12 Dec (Sun 10 Jan 21:00 is then inside 29 days).
Upload copies in `tools/out/tiktok-upload/`. Six use the clips the lead added on 6 Dec; left out of
those: the Machico parade (faces), Câmara de Lobos bathers, an empty apron, one filmed in Lisbon, two
exact duplicates. Seixal is the full frame (the lead: cropped, it no longer read as Seixal; the two on
the shore are far-off figures) and stops at 6.8 s, before they run close enough for faces to show.
The plane window clip stops before an airline's livery comes close.

| 21:00 | Video | Look | Sound |
| --- | --- | --- | --- |
| Mon 4 | `fogo-de-ano-novo.mp4`, Funchal at midnight on 1 Jan 2026 | boxed | A Sky Full of Stars, Coldplay |
| Tue 5 | `aterrar-ou-ver-aterrar.mp4`, the plane window or Pico do Facho | split | Leaving on a Jet Plane, John Denver |
| Wed 6 | `navio-em-machico.mp4`, an old-style ship off Machico, 6 June | boxed | Sailing, Rod Stewart |
| Thu 7 | `agua-doce-ou-salgada.mp4`, Levada do Rei or the sea at Caniço | split | River, Leon Bridges |
| Fri 8 | `bruma-no-seixal.mp4`, light through the mist over the black sand, 11 Jan | boxed | Intro, The xx |
| Sat 9 | `camara-de-lobos-ou-porto-moniz.mp4`, the bay or the pools | split | Saturday Sun, Vance Joy |
| Sun 10 | `domingo-no-curral.mp4`, the valley and the church | serif | Banana Pancakes, Jack Johnson |

Covers are each video's opening frame. Captions:

```
Passagem de ano no Funchal: à meia-noite, o céu enche-se de fogo de artifício. Este foi o de 2026, filmado no meio da multidão.
Estiveste lá este ano? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

New Year in Funchal: at midnight the sky fills with fireworks. This was the 2026 show, filmed from the crowd. Were you there this year?

#Madeira #Funchal #FimDeAno #NewYear #VisitMadeira
```

```
Aterrar ou ver aterrar? Da janela do avião, ou lá de cima, do Pico do Facho, com a baía de Machico e a pista aos pés.
Qual preferes? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Landing or watching the landings? From the plane window, or from up on Pico do Facho, with Machico bay and the runway below. Which do you prefer?

#Madeira #MadeiraAirport #PicoDoFacho #Machico #VisitMadeira
```

```
Um navio à antiga ao largo de Machico, num dia de junho ⛵
Já tinhas visto? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

An old-style ship off Machico, one day in June. Had you seen it?

#Madeira #Machico #MadeiraIsland #VisitMadeira
```

```
Água doce ou água salgada? A levada a correr para o tanque, na Levada do Rei, ou o mar visto do alto da falésia, no Caniço.
Qual escolhes? 👇

O Bruma desenha no teu mapa cada levada que percorres. Grátis no Google Play.

Fresh water or salt water? The levada running into its tank on Levada do Rei, or the sea from the clifftop at Caniço. Which do you pick?

#Madeira #Levadas #LevadaDoRei #Canico #VisitMadeira
```

```
Seixal, num dia de janeiro: a luz a atravessar a bruma na serra.
Já foste ao Seixal? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Seixal, one January day: light coming through the mist on the mountain. Have you been to Seixal?

#Madeira #Seixal #MadeiraIsland #VisitMadeira
```

```
Sábado: Câmara de Lobos ou Porto Moniz? A baía dos barcos, a sul, ou as piscinas naturais, a norte.
Para onde vais? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Saturday: Câmara de Lobos or Porto Moniz? The bay with the boats in the south, or the natural pools in the north. Where are you going?

#Madeira #CamaraDeLobos #PortoMoniz #VisitMadeira
```

```
Domingo no Curral: o vale e a igreja, lá em baixo, entre as montanhas.
Já desceste ao Curral? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Sunday in Curral das Freiras: the valley and the church, down among the mountains. Have you been down to Curral?

#Madeira #CurralDasFreiras #MadeiraIsland #VisitMadeira
```

## The 21:00 week from Mon 11 Jan, made 6 December, NOT YET SCHEDULED

The lead asked for new things and a free hand with the type, so each of these has its own motion
and its own typeface, none of them the boxed, split or serif looks of the weeks before. Design and
render: `tools/render-formats.py` (Chrome draws the text with Google Fonts, Python moves the
photos, every video ends on the shared end shot). Business Suite takes them from 21:00 on Sat 19 Dec
(Sun 17 Jan 21:00 is then inside 29 days). Upload copies in `tools/out/tiktok-upload/`, the videos
on the P30 in the Bruma album.

Checked full size, 6 Dec. Fixed on sight: two postcard stamps named the wrong place (Rabaçal for
Levada do Alecrim, Santana for Rocha do Navio), a sliding card wrapped round to the top of the
frame, the stamp's perforation drew as a dot grid, and two film subtitles said more than the photo
shows ("o mar lá em baixo" on a photo taken at sea level, "pedras" where no pebbles show).

| 21:00 | Video | Look, typeface | Sound |
| --- | --- | --- | --- |
| Mon 11 | `adivinha-onde.mp4`, guess the place: blurred, 3 2 1, then sharp (Santana, Cabo Girão, Véu da Noiva) | quiz, Anton | The Pink Panther Theme, Henry Mancini |
| Tue 12 | `postais-da-madeira.mp4`, four postcards slide in with a stamp and a handwritten line | postcard, Caveat | La Vie en Rose, Louis Armstrong |
| Wed 13 | `madeira-em-cores.mp4`, one colour word per place | big word, Fraunces italic | Colors, Black Pumas |
| Thu 14 | `carta-a-madeira.mp4`, a letter typed line by line over the levadas, the peaks and the sea | letter, Special Elite | The Way You Look Tonight, Frank Sinatra |
| Fri 15 | `nove-sitios.mp4`, a grid of nine places fills tile by tile | grid, Archivo Black | Dog Days Are Over, Florence + The Machine |
| Sat 16 | `bora-a-levada.mp4`, a chat planning Saturday on Levada do Rei | chat, Inter | Budapest, George Ezra |
| Sun 17 | `domingo-lento.mp4`, a letterboxed film with quiet subtitles | film, Cormorant Garamond | Cheek to Cheek, Ella Fitzgerald and Louis Armstrong |

Covers are each video's opening frame. Captions:

```
Adivinha onde é: três sítios da Madeira, desfocados. Conta até três e vê se acertas.
Quantas acertaste? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Guess where: three places in Madeira, blurred. Count to three and see if you got them. How many did you get?

#Madeira #MadeiraIsland #VisitMadeira #Santana #CaboGirao
```

```
Postais da Madeira: uma cascata na Levada do Alecrim, hortênsias na Rocha do Navio, areia em Porto Santo e um baloiço na Ribeira da Janela.
Para quem mandavas um? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Postcards from Madeira: a waterfall on Levada do Alecrim, hydrangeas at Rocha do Navio, sand on Porto Santo and a swing at Ribeira da Janela. Who would you send one to?

#Madeira #MadeiraIsland #VisitMadeira #PortoSanto #Levadas
```

```
A Madeira em cores: o verde da Levada do Rei, o azul do Garajau, o branco das nuvens no Areeiro, o cinzento do Fanal, o dourado de Porto Santo e o vermelho das casas de Santana.
Qual é a tua? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Madeira in colour: the green of Levada do Rei, the blue of Garajau, the white of the clouds at Areeiro, the grey of Fanal, the gold of Porto Santo and the red of the Santana houses. Which one is yours?

#Madeira #MadeiraIsland #VisitMadeira #Fanal #Santana
```

```
Querida Madeira, obrigado pelas levadas, pelas montanhas e pelo mar em todo o lado. Até já.
E tu, o que lhe escrevias? 👇

O Bruma desenha no teu mapa cada levada que percorres. Grátis no Google Play.

Dear Madeira, thank you for the levadas, the mountains and the sea everywhere. See you soon. What would you write?

#Madeira #MadeiraIsland #VisitMadeira #Levadas #PicoDoAreeiro
```

```
9 sítios, 1 ilha: Rabaçal, Ribeira da Janela, São Jorge, Penha d'Águia, Pico do Areeiro, Porto da Cruz, Câmara de Lobos, Praia Formosa e Pico do Facho.
Quantos já conheces? 👇 Guarda para a próxima volta.

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

9 places, 1 island: Rabaçal, Ribeira da Janela, São Jorge, Penha d'Águia, Pico do Areeiro, Porto da Cruz, Câmara de Lobos, Praia Formosa and Pico do Facho. How many have you been to?

#Madeira #MadeiraIsland #VisitMadeira #PicoDoAreeiro #PortoDaCruz
```

```
Sábado, bora a uma levada? A do Rei: a água vai ao lado do caminho, e no fim há vistas assim 🌿
Quem levavas? 👇

O Bruma desenha no teu mapa cada levada que percorres. Grátis no Google Play.

Saturday, a levada? Levada do Rei: the water runs beside the path, and there are views like this. Who would you bring?

#Madeira #Levadas #LevadaDoRei #Hiking #VisitMadeira
```

```
Domingo lento: Praia Formosa, Câmara de Lobos, Porto da Cruz e Porto Santo. E mais nada.
Qual é o teu domingo ideal? 👇

O Bruma guarda no teu mapa os sítios onde estiveste. Grátis no Google Play.

Slow Sunday: Praia Formosa, Câmara de Lobos, Porto da Cruz and Porto Santo. And nothing else. What is your perfect Sunday?

#Madeira #MadeiraIsland #VisitMadeira #PortoSanto #Domingo
```

## Voice over videos

Made by `python tools/render-voice-reels.py`. The voice is Microsoft's neural text to speech
(the `edge-tts` package, `pip install edge-tts`), Portuguese from Portugal (Raquel, Duarte) and
British English (Sonia). The captions are drawn from the voice's own word timings, a few
words at a time, the way TikTok's auto captions look. Every word is in `VIDEOS` in that script.

**Sound:** these already have the voice. Add a trending sound **at low volume** under it in
TikTok (*Sons*, then *Volume*, the added sound at about 10 to 15%). Never one with lyrics: it
fights the voice. On TikTok, tick the *AI generated content* label in *Mais opções*: TikTok asks
for it on synthetic voices, and it does not hurt reach.

### `vo-app-pt.mp4`: the app, sold straight, 37.3 s

The one that sells: what Bruma does, on its own screens (emulator, demo month, D-016).

```
A app que a Madeira não sabia que precisava. Cada estrada e levada por onde passas, desenhada no teu mapa, e um carimbo em cada sítio que vale a visita. Sem conta.

Bruma draws every road and levada you travel on your own map, with a stamp at every place worth going to. No account.

Gravação do ecrã com dados de demonstração. Para Android, link na bio.

#Madeira #MadeiraIsland #Levadas #VisitMadeira #App
```

### `vo-app-en.mp4`: the same, in English for visitors, 31.6 s

```
Going to Madeira? Save this. Bruma draws every road and levada you travel on your own map, and gives you a stamp at every place worth going to. No account, and your trip is never sent to us.

Screen recording, demo data. Android, link in bio.

#Madeira #MadeiraIsland #Levadas #VisitMadeira #TravelTok
```

### `vo-dia-1.mp4`: build in public, day 1, 28.0 s

The indie maker format: an honest number, a goal, and a reason to follow. **Check before
posting:** the 376 and the zero are Play Console's figures for 2 to 29 November (marketing
README). The video says "em novembro", so it stays true; if someone asks about today, answer
with today's number. If it works, it becomes a series: day 7, day 14, with the real count
each time.

```
Dia 1 de tentar chegar às primeiras 100 pessoas com uma app feita na Madeira 🇵🇹 Diz-me o que falta 👇

Day 1 of trying to reach the first 100 people with an app made in Madeira. Tell me what's missing.

#BuildInPublic #IndieDev #Madeira #App #Portugal
```

### `vo-5-erros.mp4`: five mistakes everyone makes in Madeira, 36.7 s

```
5 erros que toda a gente comete na Madeira. Qual destes já fizeste? 👇

5 mistakes everyone makes in Madeira. Which have you made?

#Madeira #MadeiraIsland #TravelTips #VisitMadeira #Levadas
```

### `vo-5-mistakes-en.mp4`: the five mistakes, in English, 30.9 s

```
5 mistakes everyone makes in Madeira. Which one did you make? 👇

#Madeira #MadeiraIsland #TravelTips #VisitMadeira #Levadas
```

### Part twos, for the first week at two a day

The lead asked for more than one a day in the first week, same formats allowed. A part two
reads as a series, which brings people back for the next one.

`red-flags-2.mp4`, 15.3 s:

```
Red flags numa viagem à Madeira, parte 2 🚩 Quantas tens agora? 👇

Red flags on a Madeira trip, part 2. How many now?

#Madeira #RedFlags #VisitMadeira #MadeiraIsland #Funchal
```

`notas-honestas-2.mp4`, 17.3 s. Santana at 7/10 is the bait; the lead changes any score they
do not believe.

```
Mais notas honestas à Madeira. Santana com 7? Discute comigo 👇

More honest Madeira ratings. Santana a 7? Fight me.

#Madeira #MadeiraIsland #VisitMadeira #Santana #PortoSanto
```

`porto-santo-vs-algarve.mp4`, 9.8 s, a loop like the banana:

```
Opinião impopular: o Porto Santo é melhor que o Algarve. E nem é perto 🏝️ Mudem-me a opinião 👇

Unpopular opinion: Porto Santo beats the Algarve. Not even close. Change my mind.

#PortoSanto #Algarve #Madeira #Portugal #Praia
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

## The serif look, retired 16 Dec: `ha-dias-de-bruma.mp4` (7 Dec)

The first Reel made by `tools/render-brand-reels.py`, the look `../BRAND.md` asked for until 16 Dec. 13.2 s:
Seixal's light through the mist (the lead's clip), clouds in a valley, Fanal's cows in the fog,
then the end card. Hook *Há dias em que a ilha se esconde.*; the last subtitle gives the name's
meaning. For a day from Mon 18 Jan, not before (the lead kept everything made before to 17 Jan).
Sound: *Holocene*, Bon Iver, or *Saman*, Ólafur Arnalds.

```
Há dias em que a ilha se esconde. Os madeirenses chamam-lhe bruma, e foi daí que veio o nome.
O Bruma desenha no teu mapa cada estrada e levada que percorres, com ou sem nevoeiro. Grátis no Google Play.

Some days the island hides. Madeirans call it bruma, and that is where the name comes from.
Bruma draws every road and levada you travel on your map, fog or no fog. Free on Google Play.

#Madeira #MadeiraIsland #Fanal #Seixal #VisitMadeira
```

## More of these

The engine takes any photo or video in `marketing/photos-map.json` (`trends`, `trendVideos`).
A new format is a new entry in `REELS` in `tools/preview-trends.mjs`. Good next ones when there
is material: a levada walk filmed as you go, a sunrise at Pico do Areeiro above the clouds, and
"what Madeira costs in a day", once there are prices you have checked yourself.

## Five with online footage, 8 Dec: `render-brand-reels.py`, serif look (retired 16 Dec)

The first Reels with licensed footage (`../footage/SOURCES.md`): each opens on one stock drone shot
of a named place and goes on with the lead's own photos and clips from the same place, so stock
is never more than half (`../BRAND.md` §8). Cropped upright from the 4K copies by
`tools/prep-stock.py`; checked frame by frame and the first one full size. Not tied to 18 Jan:
they can fill the open slots now (Instagram 13:00 from 25 Dec, TikTok from 18 Dec).

| Reel | Length | Shots | Sound |
| --- | --- | --- | --- |
| `porto-da-cruz-dia-de-mar.mp4` | 14.3 s | Penha d'Águia (stock), the miradouro (clip), waves over the pools (stock), the pools calm | Divenire, Ludovico Einaudi |
| `por-baixo-do-cabo-girao.mp4` | 14.1 s | Câmara de Lobos and Cabo Girão (stock), the boats, the cliff from the sea, the view down from the top | La Valse d'Amélie, Yann Tiersen |
| `quando-a-bruma-desce.mp4` | 12.2 s | São Jorge's cliffs in haze (stock), the pebble beach, the valley | Near Light, Ólafur Arnalds |
| `esta-praia-tem-teleferico.mp4` | 13.9 s | Praia do Garajau (stock, upright), the cable car, the beach, Ponta do Garajau | Dream a Little Dream of Me, Ella Fitzgerald and Louis Armstrong |
| `a-oeste-onde-o-sol-se-poe.mp4` | 17.5 s | Calheta (stock), the marina, Jardim do Mar, the Paul do Mar waterfall (clip), sunset at Calheta | Harvest Moon, Neil Young |

Captions (each call to action different from the one before):

```
Porto da Cruz, num dia de mar. A Penha d'Águia de um lado, as piscinas do outro, e o mar a decidir.
O Bruma desenha no teu mapa cada estrada e levada que fazes. Começa a tua linha.

Porto da Cruz on a rough day: Penha d'Águia on one side, the sea pools on the other. Start your line.
#Madeira #PortoDaCruz #MadeiraIsland #Portugal
```

```
Por baixo do Cabo Girão: os barcos de Câmara de Lobos, a praia ao pé da falésia, e lá em cima o miradouro.
Instala o Bruma antes de voares e cada sítio fica no teu mapa.

Below Cabo Girão: the boats of Câmara de Lobos, the beach under the cliff, the viewpoint 580 m up. Install it before you fly.
#Madeira #CaboGirao #CamaraDeLobos #MadeiraIsland
```

```
A costa norte, quando a bruma desce. São Jorge, num dia cinzento, e ainda assim.
Vê quanto da Madeira já viste mesmo: o Bruma guarda cada caminho no teu mapa.

The north coast when the mist comes down. São Jorge on a grey day. See how much of Madeira you've really seen.
#Madeira #SaoJorge #CostaNorte #MadeiraIsland
```

```
Esta praia tem teleférico. Praia do Garajau, no Caniço, e a Ponta do Garajau ao lado.
Chega lá e o carimbo é teu, no Bruma.

This beach has a cable car. Praia do Garajau, in Caniço, with Ponta do Garajau next to it. Reach it and the stamp is yours.
#Madeira #Garajau #Canico #MadeiraIsland
```

```
A oeste, onde o sol se põe: Calheta, o Jardim do Mar e a cascata do Paul do Mar.
Começa a tua linha: o Bruma desenha no teu mapa cada estrada que fazes.

Out west, where the sun goes down: Calheta, Jardim do Mar and the Paul do Mar waterfall. Start your line.
#Madeira #Calheta #JardimDoMar #PaulDoMar
```

## Phase 1 re-cuts, 8 Dec night: `render-brand-reels.py`, through the gate

Scores and dates: the Gate table in `queue.md`. Scheduled 8 Dec, the lead's yes: the first three on both platforms; Caniço on Instagram too (it had saved; the planner was slow to show it); Caniço on TikTok and Costa norte wait for the platforms' windows.

**Swapped on Instagram only, 8 Dec, the lead's yes:** the old cuts of `porto-da-cruz-dia-de-mar` (25 Dec), `por-baixo-do-cabo-girao` (26 Dec) and `a-oeste-onde-o-sol-se-poe` (29 Dec) deleted and the re-renders with the sound bed scheduled in the same slots, same captions and songs. Upload copies at crf 22 in `tools/out/tiktok-upload/` (two were over Business Suite's 10 MB). The TikTok posts of those three stay as they were: the lead wants volume there. Each caption gives one fact the video does not
say and a call to action different from the one before it on that platform. Songs are original
studio recordings from each platform's library, none used on that platform in the last 30 days.

| Reel | Score | Song | TikTok | Instagram 13:00 |
| --- | --- | --- | --- | --- |
| `levada-do-alecrim.mp4` | 17 | Gymnopédie No. 1, Erik Satie | Thu 10 Dec 21:00 | Fri 11 Dec |
| `fanal-em-dois-dias.mp4` | 16 | Clair de Lune, Claude Debussy | Sat 12 Dec 21:00 | Sun 13 Dec |
| `quando-a-bruma-desce.mp4` | 15 | Near Light, Ólafur Arnalds | Tue 15 Dec 21:00 | Tue 15 Dec |
| `canico-a-qualquer-hora.mp4` | 16 | La Mer, Charles Trenet | Sun 20 Dec 21:00 (from 10 Dec: Studio's 10 day limit) | Sat 19 Dec |
| `costa-norte-de-carro.mp4` | 17 | Holocene, Bon Iver | Sun 10 Jan (from 31 Dec) | Mon 11 Jan (from 13 Dec: Business Suite's 29 days) |

When the song added in the app has its own volume slider, keep the video's own sound up: the
sound bed under it is real sound from the lead's clips.

```
Levada do Alecrim, no Rabaçal. Da primeira à última fotografia, 43 minutos a seguir a água.
O Bruma desenha no teu mapa cada levada que fazes, e o carimbo da tua primeira levada é grátis.

Levada do Alecrim, Rabaçal: 43 minutes from the first photo to the last, following the water. Your first levada stamp is free.
Gravação do ecrã com dados de demonstração. / Screen recording, demo data.
#Madeira #Levada #Rabacal #MadeiraIsland
```

```
O Fanal a 26 de maio, e o mesmo campo a 17 de outubro. As árvores são tis, da Laurissilva.
Vê quanto da Madeira já viste mesmo: o Bruma guarda cada caminho no teu mapa.

Fanal on 26 May, and the same field on 17 October. The trees are tils, from the Laurisilva. See how much of Madeira you've really seen.
#Madeira #Fanal #Laurissilva #MadeiraIsland
```

```
A costa norte, quando a bruma desce. São Jorge, num dia cinzento, e ainda assim.
Instala o Bruma antes de voares: cada caminho fica no teu mapa.

The north coast when the mist comes down. São Jorge on a grey day. Install it before you fly.
#Madeira #SaoJorge #CostaNorte #MadeiraIsland
```

```
Caniço, a qualquer hora. O plano das 20h10 foi filmado do alto da falésia, entre os Reis Magos e o Garajau.
Vê quanto da Madeira já viste mesmo: o Bruma desenha no teu mapa cada estrada que fazes.

Caniço at any hour. The 20:10 shot was filmed from the clifftop between Reis Magos and Garajau. See how much of Madeira you've really seen.
#Madeira #Canico #MadeiraIsland #Portugal
```

```
A costa norte, de carro: o Véu da Noiva, São Vicente e a Rocha do Navio, onde um teleférico desce até ao mar.
Começa a tua linha: o Bruma desenha no teu mapa cada estrada que fazes.

The north coast by car: Véu da Noiva, São Vicente and Rocha do Navio, where a cable car goes down to the sea. Start your line.
Gravação do ecrã com dados de demonstração. / Screen recording, demo data.
#Madeira #CostaNorte #SaoVicente #MadeiraIsland
```

## Phase 4, the app pillar, 8 Dec night: `dia-1-e-dia-7.mp4`

The same map after day 1 and day 7 of a demo week, then day by day, each day's new roads fading
in, cut with the lead's own shots of places that week passes (Cabo Girão, the Seixal clip, Ponta do
Rosto, Pico do Areeiro). 16.5 s. Every map is a real screenshot of version 18 with demo data
(`app-screens/v18/README.md`, `week/`), labelled on screen. Gate 15 (2 2 2 2 2 2 2 1): craft and
real stay at 2 because the maps are stills and the week is modelled. **Scheduled on Instagram Mon 14 Dec 13:00** (the lead's yes, 8 Dec), song Lovely Day, Bill Withers; seen in the scheduled list. TikTok Wed 23 Dec 21:00 can be scheduled from 13 Dec: both at
least 7 days from the other map Reels (`mapa-3-dias`, `mapa-2-dias`), repeat check clean.

The caption must not call it anyone's holiday (brand audit, Reel 3).

```
Uma semana na Madeira, num mapa: o dia 1 e o dia 7. Liga a gravação automática uma vez e cada estrada que fazes fica acesa no mapa, com o telemóvel no bolso.
Guarda isto para a tua viagem.

A week in Madeira on one map: day 1 and day 7. Turn on automatic recording once and every road you drive lights up, phone in your pocket. Save it for your trip.
Gravação do ecrã com dados de demonstração. / Screen recording, demo data.
#Madeira #MadeiraIsland #RoadTrip #Portugal
```

## TikTok volume, 8 Dec night (the lead: "at least for tiktok I need volume")

Eleven new brand cuts from footage not yet posted (`render-brand-reels.py`, the block after
`dia-1-e-dia-7`), one per empty TikTok evening. Each has a different hook shape: a surprise,
a place, a myth put right, food, a number, a date, a question. Facts checked against each file's
GPS and date. Scores and dates in the Gate table of `queue.md`; every one passed the repeat
check for its date. `mapa-2-dias` stays off TikTok until 15 Jan (the 16 Dec piece uses the same
demo map). Still empty on TikTok after these: 27, 28, 29 Dec and 2, 3 Jan.

The planes clip and the Pico do Facho clip play their own sound (spectrogram checked, no
voices). The rest carry the shore beds. No song needed; the lead may add one in the app.

Captions:

```
Em Santa Cruz, os aviões passam assim, mesmo por cima. Parte da pista do aeroporto assenta em 180 colunas, sobre o mar.
Liga o Bruma quando aterras: cada estrada que fazes fica acesa no teu mapa.

In Santa Cruz the planes pass this low. Part of Madeira's runway stands on 180 columns over the sea. Switch Bruma on when you land.
#Madeira #SantaCruz #MadeiraAirport #MadeiraIsland
```

```
Isto não é o Japão. É o Monte Palace, um jardim tropical no Monte, por cima do Funchal: pontes vermelhas, pagodes e lagos.
Sobe de teleférico e guarda o caminho no Bruma.

Not Japan: Monte Palace, a tropical garden above Funchal. Take the cable car up and keep the route in Bruma.
#Madeira #MontePalace #Funchal #MadeiraIsland
```

```
Almoço em Porto Moniz, ao lado das piscinas de lava: lapas com limão, bolo do caco e espada com banana. Parece estranho. Prova.
Chega lá e o carimbo de Porto Moniz é teu, no Bruma.

Lunch in Porto Moniz by the lava pools: limpets, bolo do caco and black scabbard fish with banana. Try it. The stamp is yours when you get there.
#Madeira #PortoMoniz #MadeiraFood #MadeiraIsland
```

```
Uma tarde no Funchal: o Mercado dos Lavradores, o Teatro Baltazar Dias por dentro, a Fortaleza de São Tiago e o mar.
A pé, cada rua fica no teu mapa, no Bruma.

An afternoon in Funchal: the market, the Baltazar Dias theatre, the São Tiago fort and the sea. On foot, every street stays on your map.
#Madeira #Funchal #MadeiraIsland #Portugal
```

```
Parece uma cratera, mas o Curral das Freiras é um vale, cavado pela água ao longo de muito tempo.
Vê quanto da Madeira já viste mesmo: o Bruma guarda cada caminho no teu mapa.

It looks like a crater. Curral das Freiras is a valley, carved by water. See how much of Madeira you've really seen.
#Madeira #CurralDasFreiras #MadeiraIsland #Portugal
```

```
Onde a Madeira começou: Machico, visto do Pico do Facho. Foi aqui que os navegadores portugueses desembarcaram, em 1419.
Começa a tua linha: o Bruma desenha no teu mapa cada estrada que fazes.

Where Madeira began: Machico, seen from Pico do Facho. The Portuguese navigators landed here in 1419. Start your line.
#Madeira #Machico #MadeiraIsland #Portugal
```

```
Em Santana, as casas são assim: triangulares, com telhado de colmo quase até ao chão.
Instala o Bruma antes de voares e cada sítio fica no teu mapa.

In Santana the houses look like this: triangles, thatched almost to the ground. Install it before you fly.
#Madeira #Santana #MadeiraIsland #Portugal
```

```
Nove quilómetros de areia, no Porto Santo, a ilha ao lado, a pouco mais de duas horas de barco do Funchal.
No Bruma, o Porto Santo tem passaporte próprio, com os seus carimbos.

Nine kilometres of sand on Porto Santo, Madeira's neighbour, just over two hours by ferry. In Bruma it has its own passport.
#PortoSanto #Madeira #MadeiraIsland #Portugal
```

```
Funchal, à meia-noite do ano novo. Gravado a 1 de janeiro de 2026, à 00h01. Amanhã é outra vez.
Onde quer que passes a noite, o Bruma guarda o caminho até lá.

Funchal at midnight on New Year's, filmed 1 Jan 2026 at 00:01. Tomorrow it happens again.
#Madeira #Funchal #NewYear #FogoDeArtificio
```

```
Chegaste ao Pico do Areeiro? O trilho para o Pico Ruivo começa aqui, lá no alto.
No Bruma, o carimbo aparece sozinho quando chegas. Sem tocar no telemóvel.

Made it to Pico do Areeiro? Up there, the trail to Pico Ruivo starts here. In Bruma the stamp appears by itself.
#Madeira #PicoDoAreeiro #MadeiraHiking #MadeiraIsland
```

```
O fim da ilha, a leste: a Ponta de São Lourenço. E para trás, a Madeira inteira.
Ano novo, mapa novo: liga o Bruma e vê a tua linha crescer.

The east end of the island: Ponta de São Lourenço, and the whole of Madeira behind it. New year, new map.
#Madeira #PontaDeSaoLourenco #MadeiraIsland #Portugal
```

## `a-pista-da-madeira`, TikTok Sat 19 Dec 21:00 (moved from 2 Jan, the lead, 10 Dec)

The airport is the one theme with numbers behind it (`../metrics/README.md`, 10 Dec). Own sound,
no song. Same place as `em-santa-cruz-os-avioes` five days earlier: the fresh line drops to 0,
the score to 15, still through.

```
Esta pista é famosa entre pilotos: para aterrar na Madeira é preciso treino especial, por causa do vento e da serra ao lado. Atrás, as casas de Santa Cruz.
A partir daqui, o Bruma desenha no teu mapa cada estrada que fazes. Grátis no Google Play, para Android.

This runway is famous among pilots: landing in Madeira takes special training, for the wind and the mountains beside it. From here, Bruma draws every road you take. Free on Google Play, for Android.
#Madeira #MadeiraAirport #SantaCruz #AvGeek #MadeiraIsland
```

## Instagram, the empty December days filled with motion (10 Dec)

The lead: *"fill the empty Instagram days with motion pieces. Have high standards."* Ten empty days
(12, 16, 17, 18, 20, 22, 23, 24, 27, 30 Dec); seven unbooked pieces pass the gate. The bar here:
16 or more, and the first second really moves (frames at 0.1, 0.6, 1.2 s, then the full strip).
Three pass. Out: `o-fim-da-ilha` (15, a grey shot in the middle), `a-pista-da-madeira` (15, window
glare; Santa Cruz again), `onde-a-madeira-comecou` and `uma-tarde-no-funchal` (the first second
barely moves). Seven days stay empty: an empty slot is better than a weak post. Each keeps its
own sound. All at 13:00.

Thu 17 Dec, `em-santa-cruz-os-avioes`:
```
Em Santa Cruz, os aviões passam assim, mesmo por cima. Parte da pista do aeroporto assenta em 180 colunas, sobre o mar.
Liga o Bruma quando aterras: cada estrada que fazes fica acesa no teu mapa.
Grátis no Google Play, para Android. Link na bio.

In Santa Cruz the planes pass this low. Part of Madeira's runway stands on 180 columns over the sea. Switch Bruma on when you land.
Free on Google Play, Android. Link in bio.
#Madeira #SantaCruz #MadeiraAirport #MadeiraIsland
```

Wed 23 Dec, `nove-quilometros-de-areia`:
```
Nove quilómetros de areia, no Porto Santo, a ilha ao lado, a pouco mais de duas horas de barco do Funchal.
No Bruma, o Porto Santo tem passaporte próprio, com os seus carimbos.
Grátis no Google Play, para Android. Link na bio.

Nine kilometres of sand on Porto Santo, Madeira's neighbour, just over two hours by ferry. In Bruma it has its own passport.
Free on Google Play, Android. Link in bio.
#PortoSanto #Madeira #MadeiraIsland #Portugal
```

Wed 30 Dec, `funchal-a-meia-noite`:
```
Funchal, à meia-noite do ano novo. Gravado a 1 de janeiro de 2026, à 00h01. Amanhã é outra vez.
Onde quer que passes a noite, o Bruma guarda o caminho até lá.
Grátis no Google Play, para Android. Link na bio.

Funchal at midnight on New Year's, filmed 1 Jan 2026 at 00:01. Tomorrow it happens again.
Free on Google Play, Android. Link in bio.
#Madeira #Funchal #NewYear #FogoDeArtificio
```
