# Reels and TikTok: the first five videos

Prepared 2 December 2026. 1080 x 1920, 30 fps, 12 to 29 seconds each, no soundtrack. All end on the same animated shot (`python tools/render-end-shot.py`, `source/end-shot.mp4`): the phone rises on the app's map with its lit roads, the line and a gold Play button arrive.
Rendered by `python tools/render-reels.py` from `tools/preview-reels.mjs`; change the design
there, never by editing the MP4s.

Same rules as the posts: no counts (D-114), demo captures only and never a real trip (D-016),
the lead's photos only through metadata-free copies (`tools/prep-photos.py`),
stamps drawn by the app's own artwork code, no dashes. All text stays out of the bottom 420 px
and the right 180 px, where TikTok and Reels draw their buttons and captions.

## Sound

The videos are silent on purpose. When posting, add a sound from the platform's own library
(Instagram's audio picker, TikTok's Sounds): those are licensed for use there, and a sound that
is trending helps reach. Choose something calm. Never add a song from outside the platform.

## Posting

Post each one to Instagram as a Reel and to TikTok, a few days apart, between the still posts:
reel 1 the day after posts 1 to 3, then reels 2 and 3 in the following weeks. On Instagram,
choose a cover frame from the first scene so the grid stays readable.

## Captions

### `reel-1-how-much-have-you-seen.mp4`

```
Quanto da Madeira já viste mesmo? Liga o Bruma uma vez e cada estrada e levada que percorres fica desenhada no teu mapa. E há um carimbo em cada lugar que vale a visita.

How much of Madeira have you really seen? Turn Bruma on once and every road and levada you travel is drawn on your map. And there is a stamp at every place worth going to.

Grátis no Google Play, link na bio. / Free on Google Play, link in bio.

#Madeira #MadeiraIsland #Levadas #VisitMadeira
```

### `reel-2-collect-the-island.mp4`

```
Coleciona a Madeira. Chega a um lugar que vale a visita e o carimbo é teu. Da serra ao mar, e o Porto Santo também.

Collect the island. Reach a place worth going to and its stamp is yours. From the mountains to the sea, and Porto Santo too.

Grátis no Google Play, link na bio. / Free on Google Play, link in bio.

#Madeira #PortoSanto #MadeiraIsland #Levadas
```

### `reel-3-no-signal-no-account.mp4`

```
Numa levada, sem rede? O Bruma continua a gravar, e a viagem aparece no mapa quando voltares a ter ligação. Sem conta: a tua viagem nunca nos é enviada.

On a levada with no signal? Bruma keeps recording, and your trip appears on the map once you are back online. No account: your trip is never sent to us.

Grátis no Google Play, link na bio. / Free on Google Play, link in bio.

#Levadas #Laurissilva #Madeira #MadeiraHiking
```

### `reel-4-how-many-have-you-been-to.mp4`

Made from the project lead's own photos (`marketing/photos-map.json`, metadata-free copies):
Pico do Areeiro, Santana, Levada do Alecrim, Fanal, Ponta do Rosto, the Porto Moniz pools.
Each place is built from three layers that move on their own: the photo drifts (in and out by
turns, with a slight pan), the name rises in, and the stamp lands with a small bounce. Places
swipe sideways into each other.

```
Quantos destes já conheces? Pico do Areeiro, Santana, Levada do Alecrim, Fanal, Ponta do Rosto, Porto Moniz. Liga o Bruma e cada um vira um carimbo no teu passaporte.

How many of these have you been to? Turn Bruma on and each one becomes a stamp in your passport.

Fotos: Bruma. Grátis no Google Play, link na bio. / Free on Google Play, link in bio.

#Madeira #MadeiraIsland #Levadas #VisitMadeira
```

### `reel-5-the-app-as-it-is.mp4`

The app's own screens, recorded on the emulator with the demo month (never the P30: it holds
the lead's real trips, D-016): the map zooming into lit roads, the passport, a stamp opening,
and the timelapse of the whole trip. 29 seconds. `bash tools/record-demo-reel.sh` records
the clips, `python tools/render-demo-reel.py` cuts them; the cut points are in that script.

- **Counts show.** The real screens carry them (47/84, "7 de 20", "4 de 12 lugares"). D-114
  keeps counts out of our own copy; a recording of the app as it is cannot avoid them. The
  film is cut before its closing card, which is only a big count.
- **Only what is in Play.** The film screen's "Fazer o vídeo" button (T-329) is on the
  emulator's build but not in version 15, so it is painted out. Record again once the video
  is in a Play release and drop that line from the script.
- The hook says it is a screen recording with demo data, so nobody takes the month for ours.

```
O Bruma, como ele é: o mapa acende cada estrada que percorres, há um carimbo em cada lugar que vale a visita, e a viagem inteira fica para reviver.

Bruma, as it really is: the map lights up every road you travel, there is a stamp at every place worth going to, and the whole trip is there to relive.

Gravação do ecrã com dados de demonstração. / Screen recording, demo data.
Grátis no Google Play, link na bio. / Free on Google Play, link in bio.

#Madeira #MadeiraIsland #Levadas #VisitMadeira
```

## Next videos, once there is material

- **The souvenir video**, once it is in Play: the lit roads growing over the island is the best
  reel Bruma can make. Make it from a demo trip or a trip shown with permission, never from
  someone's real movements without it.
- **Real footage of the places**, filmed by the project lead, with the stamp appearing over it.
