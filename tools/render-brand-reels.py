"""Reels in the brand look of marketing/BRAND.md (7 Dec 2026): the one look from 18 Jan 2027.

    python tools/prep-photos.py                  # clean copies (no GPS, no sound)
    node tools/lib/brand-kit.mjs                 # the island and the palette, shared with the carousels
    python tools/render-brand-reels.py [id ...]  # → marketing/trends/<id>.mp4

Every Reel here is the same machine, so they cannot drift apart:

- Real clips first (`tools/out/photos/<IMG>.mp4`), photos only between them, on a slow push.
- The hook in Instrument Serif, white, centred in the top third, on screen for the whole first
  shot, with the orange rule drawing itself under it (the line, BRAND.md §7, way 3).
- Subtitles in Inter 600, one or two lines, changing on cuts, never below y 1450.
- Hard cuts. No zooms, shakes, stickers or emoji. One grade for every frame.
- The end card, 2.5 s, identical on every Reel: Paper, the coast in Ink, the orange trace
  drawing across it, then *Bruma*, the line and *Grátis no Google Play*.
- Real sound of the place, quiet (BRAND.md §8, about 20% under a song): a bed cut from the lead's
  own clips, only the stretches in CLEAN_SOUND (no voices). The song is added in the app on top.
- The hook stays readable on bright sky: the top shade is measured per Reel (hook_shade).

A Reel is an entry in REELS: a hook, shots of (file, seconds, subtitle, start), a sound bed, and
nothing else. Add one there; never restyle one Reel by hand. The text layers are drawn by headless
Chrome (the web fonts render as designed), the motion is composed here with numpy and piped to
ffmpeg.

    python tools/render-brand-reels.py --strip <id> [tag]   # the 360 px strip of the rendered file
    python tools/render-brand-reels.py --sheet <id> ...     # the covers side by side, as a feed

Every render also writes its strip: tools/out/brand/<id>-strip.png, the file the gate is scored
from (content-audit-2026-12-08.md §5).
"""

import hashlib
import json
import math
import pathlib
import re
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
PHOTOS = ROOT / 'tools' / 'out' / 'photos'
ORIGINALS = ROOT / 'marketing' / 'photos'   # the lead's own clips, with their sound (not in git)
SR = 48000
WORK = ROOT / 'tools' / 'out' / 'brand'
OUT = ROOT / 'marketing' / 'trends'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
W, H, FPS = 1080, 1920, 30
END_SECS = 2.5

GEO = json.loads((WORK / 'geometry.json').read_text(encoding='utf-8'))
PAL = GEO['palette']
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
TRACE, PAPER = hexrgb(PAL['trace']), hexrgb(PAL['paper'])

# The sound we may put under a Reel: stretches of the lead's own clips (marketing/photos/*.MOV) with
# no voices, read from their spectrograms on 8 Dec 2026 (speech shows as stacked harmonics that bend
# with syllables; these show none). Not listened to by ear: the lead confirms by ear before posting.
# name -> (from s, to s, what it is). Clips left out, and why: 1460 parade and 7290 fireworks
# (crowd, music); 3176 Penha d'Águia (talk throughout); 1447, 7509, 7514 (voices); 7857 Seixal
# (children at 6 to 7 s); 9813 before 7 s (an event at 2 s); 7166, 8142 (cabin noise). Aircraft
# are allowed where the aircraft is the subject (3477, 7687, added 8 Dec).
CLEAN_SOUND = {
    'IMG_2280': (0.0, 7.9, 'water running into a tank, Levada do Rei'),
    'IMG_9908': (0.0, 6.5, 'the waterfall at Paul do Mar'),
    'IMG_2563': (0.0, 6.6, 'the sea below the cliffs between Reis Magos and Garajau, evening'),
    'IMG_8281': (0.0, 7.5, 'the shore at Caniço'),
    'IMG_3477': (0.0, 12.6, 'an airliner passing low overhead, Santa Cruz'),
    'IMG_7687': (0.0, 6.0, 'an airliner over the sea, Santa Cruz shore'),
    'IMG_9813': (7.0, 22.0, 'wind on the Pico do Facho, over Machico'),
}

# id -> hook (Portuguese, one language on screen), shots: (file, seconds, subtitle or None, start s),
# bed: the CLEAN_SOUND clips under it, in order, crossfaded and looped to length. A shot cut from a
# clip in CLEAN_SOUND plays its own sound, in sync, instead of the bed.
REELS = {
    # The first one, 7 Dec 2026: the name's own weather. Seixal's light through the mist (a clip,
    # the two far-off children of the map's note stay silhouettes; later in it one comes closer, so
    # it stops at 5.5 s), clouds in a valley, Fanal's cows in the fog. Each subtitle says only what
    # the shot shows.
    'ha-dias-de-bruma': dict(
        hook='Há dias em que a ilha se esconde.',
        shots=[('IMG_7857', 4.5, 'Seixal.', 1.0),
               ('IMG_4037', 2.8, 'Nuvens na serra.', 0),
               ('IMG_3270', 3.4, 'No Fanal. Os madeirenses chamam-lhe bruma.', 0)],
    ),
    # 8 Dec 2026, the first with online footage (STK-*, marketing/footage/SOURCES.md, cropped
    # upright by tools/prep-stock.py). One stock clip of a named place, the rest the lead's own
    # from the same place, so stock is never more than half (BRAND.md §8).
    'porto-da-cruz-dia-de-mar': dict(
        hook='Porto da Cruz, num dia de mar.',
        shots=[('STK-penha-daguia', 2.6, None, 6.0),
               ('IMG_3176', 3.0, "A Penha d'Águia, do miradouro.", 1.0),
               ('STK-porto-da-cruz-piscinas', 3.4, 'Há dias em que o mar entra nas piscinas.', 4.0),
               ('IMG_6030', 2.8, 'E dias em que fica lá fora.', 0)],
        bed=['IMG_8281', 'IMG_2563'],
    ),
    'por-baixo-do-cabo-girao': dict(
        hook='Por baixo do Cabo Girão.',
        shots=[('STK-camara-de-lobos', 3.0, None, 30.0),
               ('IMG_3315', 2.8, 'Os barcos de Câmara de Lobos.', 0),
               ('IMG_2393', 2.8, 'O Cabo Girão, do lado do mar.', 0),
               ('IMG_6387', 3.0, 'E lá de cima, 580 metros mais alto.', 0)],
        bed=['IMG_2563', 'IMG_8281'],
    ),
    'quando-a-bruma-desce': dict(
        hook='A costa norte, quando a bruma desce.',
        # IMG_6887 left out: upright, its crop loses the beach and repeats IMG_6890's house.
        shots=[('STK-sao-jorge', 3.5, None, 4.0),
               ('IMG_6892', 3.2, 'São Jorge, a praia de calhau.', 0),
               ('IMG_6890', 3.0, 'E o vale, por trás.', 0)],
        bed=['IMG_8281', 'IMG_2563'],   # a stony shore, then the sea from above
    ),
    'esta-praia-tem-teleferico': dict(
        hook='Esta praia tem teleférico.',
        shots=[('STK-garajau', 3.0, None, 2.0),
               ('IMG_7711', 2.8, 'O teleférico do Garajau.', 0),
               ('IMG_6044', 2.8, 'Lá em baixo, a praia.', 0),
               ('IMG_7704', 2.8, 'Ao lado, a Ponta do Garajau.', 0)],
        bed=['IMG_2563', 'IMG_8281'],   # recorded on this coast, between Reis Magos and Garajau
    ),
    'a-oeste-onde-o-sol-se-poe': dict(
        hook='A oeste, onde o sol se põe.',
        shots=[('STK-calheta', 3.4, None, 14.0),
               ('IMG_6309', 2.8, 'A marina da Calheta.', 0),
               ('IMG_9890', 2.8, 'O Jardim do Mar, ao lado.', 0),
               ('IMG_9908', 3.0, 'A cascata do Paul do Mar.', 1.0),
               ('IMG_7770', 3.0, 'E o fim do dia, na Calheta.', 0)],
        bed=['IMG_2563', 'IMG_8281'],   # the Paul do Mar shot plays its own waterfall
    ),
    # ---- Phase 1 re-cuts, 8 Dec 2026 (content-audit-2026-12-08.md §12 step 8). Every time and
    # date on screen is the one the photo or clip records (EXIF / creation date).
    # Caniço at four hours, from four days: the light is the story, the clip is the moving heart.
    'canico-a-qualquer-hora': dict(
        hook='Caniço, a qualquer hora.',
        # 9 Dec: opens on the waves (the numbers: a still loses people in the first second).
        shots=[('IMG_8281', 2.2, None, 0.5),
               ('IMG_1038', 2.6, '11h45.', 0),
               ('IMG_1011', 2.4, '19h15.', 0),
               ('IMG_2563', 3.4, '20h10. Do alto da falésia.', 1.5),
               ('IMG_8779', 2.8, '20h26.', 0)],
        bed=['IMG_2563', 'IMG_8281'],
    ),
    # One afternoon, 7 Sep, 16:43 to 17:11. The line walks the ridge path.
    'acima-das-nuvens': dict(
        hook='As nuvens ficam por baixo.',
        shots=[('IMG_0802', 3.0, None, 0),
               ('IMG_0766', 2.6, 'Pico do Areeiro, 1818 metros.', 0),
               ('IMG_2651', 3.0, 'O trilho segue pela crista.', 0,
                dict(line=[(640, 1900), (622, 1640), (605, 1380), (598, 1150), (604, 990), (612, 900)], at=0.2, draw=1.3)),
               ('IMG_0794', 2.8, 'E a bruma, lá em baixo.', 0)],
    ),
    # The same field twice: 26 May in sun, 17 Oct in the fog. The cows prove it is the same place.
    'fanal-em-dois-dias': dict(
        hook='O Fanal, em dois dias.',
        shots=[('IMG_2639', 2.8, None, 0),
               ('IMG_2597', 2.6, 'Fanal, 26 de maio.', 0),
               ('IMG_3270', 3.6, '17 de outubro. Os madeirenses chamam-lhe bruma.', 0)],
    ),
    # 19 Sep, 12:04 to 12:47: Rabaçal along the water to its end, then the line it leaves.
    'levada-do-alecrim': dict(
        hook='Segue a água até ao fim.',
        shots=[('IMG_1635', 3.0, None, 0),
               ('IMG_1612', 2.4, 'Levada do Alecrim, no Rabaçal.', 0),
               ('IMG_1639', 3.0, 'Ao fim, a cascata.', 0),
               ('APP:film', 3.2, 'Cada levada que fazes fica no mapa.', 3.5, dict(speed=4.5))],
        bed=['IMG_2280'],   # levada water, recorded at the Levada do Rei
    ),
    # West to east along the north coast; the line on the São Vicente road (in its lane: on the kerb it
    # read as a road marking), then the map.
    'costa-norte-de-carro': dict(
        hook='A costa norte, de carro.',
        # 9 Dec: opens on the waves at Seixal's black sand (a still loses people in the first second).
        shots=[('IMG_7857', 2.2, None, 1.0),
               ('IMG_2455', 2.8, 'O Véu da Noiva, junto ao Seixal.', 0),
               ('IMG_3119', 2.8, 'São Vicente, à beira-mar.', 0,
                dict(line=[(1075, 1590), (1030, 1480), (965, 1370), (895, 1285), (830, 1225), (795, 1200)], at=0.2, draw=1.2)),
               ('IMG_6763', 2.8, 'A Rocha do Navio, em Santana.', 0),
               ('APP:film', 3.2, 'E a estrada fica no teu mapa.', 3.5, dict(speed=4.5))],
        bed=['IMG_8281', 'IMG_2563'],
    ),

    # The app pillar (content-audit Phase 4): the same map after day 1 and day 7 of the demo week
    # (make-demo-db.mjs DEMO_WEEK, captured by capture-demo-week.sh), then day by day, cut with the
    # lead's own shots of places that week drives past. Demo data, labelled; nobody's holiday.
    'dia-1-e-dia-7': dict(
        week=True,
        hook='Uma semana na Madeira, num mapa.',
        # 9 Dec: the week starts where it really starts, a plane coming in over the sea at Santa
        # Cruz; the still map lost people in the first second.
        shots=[('IMG_7687', 1.8, None, 0),
               ('WEEK:1+7', 3.0, None, 0),
               ('WEEK:2', 1.0, None, 0),
               ('IMG_2387', 0.9, 'Cabo Girão.', 0),
               ('WEEK:3', 1.0, None, 0),
               ('IMG_7857', 0.9, 'Seixal.', 1.0),
               ('WEEK:4', 1.0, None, 0),
               ('IMG_5906', 0.9, 'Ponta do Rosto, Caniçal.', 0),
               ('WEEK:5', 0.8, None, 0),
               ('WEEK:6', 0.8, None, 0),
               ('IMG_2665', 0.9, 'Pico do Areeiro.', 0),
               ('WEEK:7', 2.6, 'Liga a gravação automática uma vez. O resto fica no mapa.', 0)],
        bed=['IMG_2563', 'IMG_8281'],
    ),
    # 11 Dec 2026, the lead's brief for pinned post 1 (Instagram): the app only, demo data from the
    # emulator (the lead chose it over the P30, which holds real trips, D-016). The almost empty map,
    # the week lighting up day by day, a stamp opening (Pico do Areeiro), the full map. The brief's
    # "fica desenhado" became the line, which is never reworded (BRAND.md §1), and "Grátis para
    # Android" says where, since "free" never stands alone (§6).
    'fixado-demonstracao': dict(
        week=True,
        full=True,   # the map full bleed, not in a card (the lead, 11 Dec)
        serif=True,  # every text in the serif of the hook (the lead, 11 Dec: "the same font in the texts")
        hook='Vais à Madeira?',
        shots=[('WEEK:1', 2.2, None, 0),
               ('WEEK:2', 0.8, 'Cada caminho que fazes, no teu mapa.', 0),
               ('WEEK:3', 0.8, 'Cada caminho que fazes, no teu mapa.', 0),
               ('WEEK:4', 0.8, 'Cada caminho que fazes, no teu mapa.', 0),
               ('WEEK:5', 0.8, 'Cada caminho que fazes, no teu mapa.', 0),
               ('WEEK:6', 0.8, 'Cada caminho que fazes, no teu mapa.', 0),
               ('WEEK:7', 1.0, 'Cada caminho que fazes, no teu mapa.', 0),
               ('APP:stamp', 3.2, 'E cada lugar vira um carimbo.', 3.0, dict(hold=True, crop=(240, 150, 600, 1067))),
               # the stamp view is mostly black with the stamp small at the top (the lead, 11 Dec): cropped
               # round the stamp, full bleed; it opens at 3.0 s and the recording ends at 3.4, so it holds
               ('WEEK:7', 2.0, 'Grátis no Google Play, para Android.', 0)],
        bed=['IMG_9813'],   # wind on the Pico do Facho
    ),

    # ---- TikTok volume, 8 Dec 2026 night (the lead: "at least for tiktok I need volume"). Each a
    # different hook shape: a surprise, a place, a myth put right, food, a number, a date. Facts
    # checked against each file's GPS and date.
    # Santa Cruz shore by the runway, 5 Oct 2025 and 9 Jan 2026: the plane is the payoff of shot 1.
    'em-santa-cruz-os-avioes': dict(
        hook='Em Santa Cruz, os aviões passam assim.',
        shots=[('IMG_3477', 5.4, None, 7.2),
               ('IMG_7687', 3.0, 'E descem sobre o mar, até à pista.', 0),
               ('APP:map', 3.4, 'Liga o Bruma quando aterras. Cada estrada fica no mapa.', 0)],
        bed=['IMG_8281'],
    ),
    # The lead's own two clips from a plane window at Madeira's airport, another plane on the
    # runway (9 Dec: the landing is the best-held piece on both platforms). Not before 2 Jan on
    # TikTok: Santa Cruz is in dia-1-e-dia-7 on 23 Dec.
    'a-pista-da-madeira': dict(
        hook='Esta pista é famosa entre pilotos.',
        shots=[('IMG_7166', 4.6, None, 5.0),
               ('IMG_8142', 4.4, 'Atrás, as casas de Santa Cruz.', 1.5),
               ('APP:map', 3.4, 'A partir daqui, cada estrada fica no teu mapa.', 0)],
        bed=['IMG_8281'],
    ),
    # Monte Palace, 3 Jan 2026 (the oriental garden), and the cable car up from the city.
    'isto-nao-e-o-japao': dict(
        hook='Isto não é o Japão.',
        shots=[('IMG_7518', 2.8, None, 0),
               ('IMG_7522', 2.6, 'É o Monte Palace, no Funchal.', 0),
               ('IMG_7436', 2.6, 'Um jardim tropical, com lagos.', 0),
               ('IMG_7338', 2.8, 'Sobe-se de teleférico, desde a cidade.', 0)],
        bed=['IMG_2280', 'IMG_8281'],
    ),
    # Porto Moniz, 26 May 2026, 14:05 to 14:18, one lunch (GPS on both plates).
    'almoco-em-porto-moniz': dict(
        hook='Almoço em Porto Moniz.',
        shots=[('IMG_2785', 2.6, None, 0),
               ('IMG_2486', 2.6, 'Lapas e bolo do caco.', 0),
               ('IMG_2496', 3.0, 'Espada com banana. A sério, prova.', 0)],
        bed=['IMG_8281', 'IMG_2563'],
    ),
    # Curral das Freiras, 13 Sep 2026. The crater story is the common myth; it is an erosion valley.
    'parece-uma-cratera': dict(
        hook='Parece uma cratera.',
        shots=[('IMG_0974', 2.8, None, 0),
               ('IMG_0985', 2.6, 'Curral das Freiras.', 0),   # the sign says so
               ('IMG_0971', 3.2, 'Não é. É um vale, cavado pela água.', 0)],
        bed=['IMG_2280'],
    ),
    # Porto Santo, 11 Apr 2026. Ferry Funchal to Porto Santo: about 2 h 15.
    'nove-quilometros-de-areia': dict(
        hook='Nove quilómetros de areia.',
        # 9 Dec: opens on a drone over Ponta da Calheta and the long beach (stock, Pixabay 344377):
        # a still loses people in the first second.
        # 10 Dec, the lead's yes: from 6.5 s, where the drone climbs and turns (0.5 s barely moved).
        shots=[('STK-porto-santo', 2.6, None, 6.5),
               ('IMG_0137', 2.8, None, 0),
               ('IMG_0121', 3.0, 'Porto Santo, a pouco mais de duas horas de barco.', 0),
               ('IMG_0145', 2.8, 'No Bruma, tem passaporte próprio.', 0)],
        bed=['IMG_8281', 'IMG_2563'],
    ),
    # Ponta do Rosto over São Lourenço, 18 Oct 2026.
    'o-fim-da-ilha': dict(
        hook='O fim da ilha, a leste.',
        # 9 Dec: opens on a drone along the red cliffs (stock, Pexels 33050416).
        shots=[('STK-ponta-de-sao-lourenco', 2.6, None, 0.5),
               ('IMG_4032', 2.8, None, 0),
               ('IMG_3306', 2.8, 'A Ponta de São Lourenço.', 0),
               ('IMG_4036', 2.8, 'E para trás, a ilha inteira.', 0)],
        bed=['IMG_2563', 'IMG_8281'],
    ),
    # Machico from the Pico do Facho, 3 Sep 2026, with its own wind. 1419: the landing of Zarco
    # and Tristão Vaz Teixeira, as tradition places it.
    'onde-a-madeira-comecou': dict(
        hook='Onde a Madeira começou.',
        # 10 Dec: from 4.0 s, where the camera pans across the bay (7.5 s barely moved; frame
        # difference about 4x higher). Its sound before 7 s is not cleared, so the wind bed plays.
        shots=[('IMG_9813', 3.6, None, 4.0),
               ('IMG_5883', 2.6, 'A baía de Machico.', 0),
               ('IMG_0073', 3.2, 'Em 1419, os primeiros navegadores desembarcaram aqui.', 0)],
        bed=['IMG_9813', 'IMG_2563'],
    ),
    # Funchal, 1 Jan 2026 00:01 (the clip's own date and GPS), then 1 Dec 2026's lights. For 30 Dec.
    'funchal-a-meia-noite': dict(
        hook='Passagem de ano, no Funchal.',
        shots=[('IMG_7290', 4.2, None, 4.0),
               ('IMG_4086', 2.8, 'E o mês inteiro antes, assim.', 0)],
        bed=['IMG_2563'],
    ),

    # Santana, 28 May 2026 and 2 Oct 2025 (GPS in the town).
    'casas-de-santana': dict(
        hook='Em Santana, as casas são assim.',
        shots=[('IMG_1207', 2.8, None, 0),
               ('IMG_3195', 2.8, 'Telhado de colmo, quase até ao chão.', 0),
               ('IMG_6229', 2.8, 'Santana, na costa norte.', 0)],
        bed=['IMG_8281'],
    ),
    # Funchal: the market (16 Oct 2026), the Teatro Baltazar Dias (23 Jan 2026) and the Fortaleza de
    # São Tiago (17 Feb 2026), each by its GPS.
    'uma-tarde-no-funchal': dict(
        hook='Uma tarde no Funchal.',
        # 9 Dec: opens on the Santa Maria crossing the bay (a still loses people in the first second).
        shots=[('IMG_1447', 2.2, None, 1.0),
               ('IMG_3026', 2.6, 'O mercado dos Lavradores.', 0),
               ('IMG_8196', 2.6, 'O Teatro Baltazar Dias, por dentro.', 0),
               ('IMG_8584', 2.6, 'A Fortaleza de São Tiago, junto ao mar.', 0),
               ('IMG_0050', 2.8, 'E o mar, a oeste da cidade.', 0)],
        bed=['IMG_2563', 'IMG_8281'],
    ),
    # Pico do Areeiro, 7 Sep 2026, then the stamp it earns (stamp.mp4 opens the Pico do Areeiro stamp).
    'o-carimbo-do-areeiro': dict(
        hook='Chegaste ao Pico do Areeiro?',
        shots=[('IMG_0764', 2.6, None, 0),
               ('IMG_2627', 2.6, 'O trilho para o Pico Ruivo começa aqui.', 0),
               ('APP:stamp', 3.4, 'No Bruma, o carimbo aparece sozinho.', 0)],
        bed=['IMG_8281'],
    ),
    # Fajã dos Padres, 18 Sep 2026: 1315 from the top (340 m) at 14:42, the bottom ten minutes
    # later, so the lift; the bananas are at the bottom (11 m).
    'la-em-baixo-ha-uma-praia': dict(
        hook='Lá em baixo, há uma praia.',
        shots=[('IMG_1315', 2.8, None, 0),
               ('IMG_1405', 2.6, 'Fajã dos Padres, ao pé da falésia.', 0),
               ('IMG_2760', 2.4, 'Com bananeiras, entre a rocha e o mar.', 0),
               ('IMG_1503', 2.8, 'Desce-se de elevador, pela falésia abaixo.', 0)],
        bed=['IMG_2563', 'IMG_8281'],
    ),
    # Levada do Rei, São Jorge, 16 Aug 2026: 16:07 to 17:35 along it; 7668 is the last photo,
    # the wet rock near its end. Its own water as the bed.
    'segue-a-agua': dict(
        hook='Segue a água.',
        shots=[('IMG_7585', 2.6, None, 0),
               ('IMG_7608', 2.6, 'A Levada do Rei, em São Jorge.', 0),
               ('IMG_7637', 2.6, 'Floresta de um lado, o vale do outro.', 0),
               ('IMG_7668', 2.8, 'E no fim, a água escorre da rocha.', 0)],
        bed=['IMG_2280'],
    ),
    # Penha d'Águia, 2 Oct 2025: from Porto da Cruz (6119, 6128) and from the Faial side (6207).
    # 590 m is the usual figure; the subtitle says "quase 600".
    'a-rocha-da-aguia': dict(
        hook='Esta rocha chama-se Águia.',
        shots=[('IMG_6119', 2.8, None, 0),
               ('IMG_6128', 2.6, 'Penha d\'Águia, quase 600 metros sobre o mar.', 0),
               ('IMG_6207', 2.8, 'Do lado do Faial, é assim.', 0)],
        bed=['IMG_2563', 'IMG_8281'],
    ),
    # Three north coast viewpoints, each a stamp in content/pois.json: Pico do Guindaste (3190,
    # 2 Oct 2025), Rocha do Navio (2174, 8 Aug 2026), Ribeira da Janela (7960, 11 Jan 2026).
    'tres-miradouros-norte': dict(
        hook='Três miradouros na costa norte.',
        shots=[('IMG_3190', 2.6, 'Um de vidro, no Guindaste.', 0),
               ('IMG_2174', 2.6, 'Um com teleférico, na Rocha do Navio.', 0),
               ('IMG_7960', 2.6, 'E um com baloiço, na Ribeira da Janela.', 0),
               ('APP:passport', 3.4, 'No Bruma, cada um é um carimbo.', 2.0)],
        bed=['IMG_8281'],
    ),
    # Monte, 3 Jan 2026: the cable car (17:54) and the wicker toboggans (17:27, only its first
    # 1.6 s: car plates after that). 2842 is a garden pond beside Monte Palace (by GPS), 11 Oct 2026.
    'no-monte-desce-se-assim': dict(
        hook='Ao Monte, de teleférico.',
        shots=[('IMG_7548', 2.8, None, 0),
               ('IMG_2842', 2.4, 'Lá em cima, jardins e lagos.', 0),
               ('IMG_7514', 1.6, 'E para descer, um cesto de vime.', 0)],
        bed=['IMG_2280', 'IMG_8281'],
    ),
    # 10 Dec 2026, marketing/plan-30-dias-2026-12-11.md N4 (recognition, for locals). Opens on moving
    # water (a still loses the first second); the car is in the hook only, there is no driving clip.
    'a-pe-e-outra-ilha': dict(
        hook='Conheces a Madeira de carro. A pé é outra ilha.',
        shots=[('IMG_2280', 2.6, None, 0),
               ('IMG_2340', 2.6, 'Levada do Rei, em São Jorge.', 0),
               ('IMG_7668', 2.4, 'Água a escorrer da rocha.', 0),
               ('IMG_7605', 2.4, 'E a Laurissilva lá em baixo.', 0),
               ('APP:film', 3.2, 'O Bruma desenha as duas.', 3.5, dict(speed=4.5))],
        bed=['IMG_2280'],
    ),
    # ---- The hook test, 10 Dec 2026 (marketing/metrics/hooks.md). One hook type per video, all
    # opening on footage that moves, 8 to 11 s, no end card (the video loops; Bruma is in the
    # caption), so the hook is the thing that differs. Where a piece reuses an earlier piece's
    # footage on purpose, the pair is an A/B of the hook alone (noted per piece).
    # POV, English, for the search that found us ("madeira landing"). Same clips as
    # a-pista-da-madeira (claim hook): an A/B. A window seat on the ground, another plane on the runway.
    'pov-window-seat': dict(
        hook='POV: your window seat at Madeira airport.',
        shots=[('IMG_7166', 4.6, None, 5.0),
               ('IMG_8142', 4.0, 'Santa Cruz, right behind the runway.', 1.5)],
        end=False,
    ),
    # Open loop: the payoff is held to the end.
    'espera-pelo-ultimo': dict(
        hook='Três sítios da Madeira. Espera pelo último.',
        shots=[('IMG_8281', 2.2, 'Caniço.', 0),
               ('IMG_2563', 2.2, 'Garajau, ao fim do dia.', 0),
               ('STK-ponta-de-sao-lourenco', 4.0, 'Ponta de São Lourenço.', 4.0)],
        bed=['IMG_8281'], end=False,
    ),
    # Contrarian: a thing people say, then the answer. Praias (useful) was the most shared post.
    'a-madeira-nao-tem-praias': dict(
        hook='Dizem que a Madeira não tem praias.',
        shots=[('IMG_8281', 2.2, 'Aqui, é verdade.', 0),
               ('STK-calheta', 2.6, 'Calheta: areia.', 18.0),
               ('IMG_5883', 2.2, 'Machico: areia dourada.', 0),
               ('STK-porto-santo', 3.0, 'E o Porto Santo: nove quilómetros dela.', 0.5)],
        bed=['IMG_8281', 'IMG_2563'], end=False,
    ),
    # Sound: the instruction is the hook, and the sound is the payoff (louder than a bed).
    'liga-o-som': dict(
        hook='Liga o som.',
        shots=[('IMG_2280', 2.8, 'Levada do Rei.', 0),
               ('IMG_9908', 2.8, 'Paul do Mar.', 1.0),
               ('IMG_8281', 2.8, 'Caniço.', 0)],
        sound_db=-18.0, end=False,
    ),
    # A bare number. Same footage as por-baixo-do-cabo-girao (place hook, 9 Dec): an A/B.
    '580-metros': dict(
        hook='580 metros.',
        shots=[('STK-camara-de-lobos', 3.4, 'O Cabo Girão, visto de Câmara de Lobos.', 30.0),
               ('IMG_6387', 3.0, 'E visto lá de cima.', 0)],
        bed=['IMG_2563'], end=False,
    ),
    # No words at all on the first shot: does text help or hurt the first second?
    'sem-palavras': dict(
        hook='',
        shots=[('STK-ponta-de-sao-lourenco', 3.0, None, 0.5),
               ('IMG_7857', 3.0, None, 1.0),
               ('IMG_9813', 3.4, 'Madeira.', 8.0)],
        bed=['IMG_8281'], end=False,
    ),
    # Direct address to the person about to fly, English, useful, the app last.
    'flying-to-madeira': dict(
        hook='Flying to Madeira this winter? Three things first.',
        shots=[('STK-sao-jorge', 2.8, 'The north coast gets the rain. Bring a jacket.', 4.0),
               ('IMG_2280', 2.8, 'Levada paths are wet. Wear shoes with grip.', 0),
               ('IMG_9813', 2.8, 'And up high, the wind is real.', 8.0),
               ('APP:map', 3.0, 'Bruma draws every road you take on your map.', 0)],
        bed=['IMG_8281'], end=False,
    ),
}

CSS = """* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1080px; height: 1920px; background: transparent; overflow: hidden; }
.a { position: absolute; left: 90px; right: 90px; text-align: center; }
.hook { top: 300px; font: 400 100px/1.04 'Instrument Serif', serif; color: #fff; text-wrap: balance;
        text-shadow: 0 2px 22px rgba(0,0,0,.35), 0 1px 3px rgba(0,0,0,.3); }
.sub { bottom: 470px; font: 600 50px/1.25 Inter, sans-serif; color: #fff; text-wrap: balance;
       text-shadow: 0 2px 12px rgba(0,0,0,.45), 0 1px 3px rgba(0,0,0,.4); }
.sub.ink { color: #1C1C1E; text-shadow: none; top: 150px; bottom: auto; }  /* above the phone */
.demo { top: 92px; font: 400 26px Inter, sans-serif; color: #6B604E; }
.brand { top: 1040px; font: 400 132px/1 'Instrument Serif', serif; color: #1C1C1E; }
.claim { top: 1205px; font: 400 42px/1.3 Inter, sans-serif; color: #1C1C1E; }
.play { top: 1340px; font: 600 32px Inter, sans-serif; color: #6B604E; }
.isl { position: absolute; left: 117px; top: 497px; }
.hook.ink { top: 190px; color: #1C1C1E; text-shadow: none; font-size: 88px; }
.day { position: absolute; font: 400 64px/1 'Instrument Serif', serif; color: #1C1C1E; }
"""


def layer(html):
    """A transparent 1080 x 1920 RGBA layer with this HTML on it, cached by content."""
    key = hashlib.sha1((html + CSS).encode()).hexdigest()[:16]
    png = WORK / f'layer-{key}.png'
    if not png.exists():
        page = WORK / f'layer-{key}.html'
        page.write_text(f'<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{GEO["fonts"]}">'
                        f'<style>{CSS}</style></head><body>{html}</body></html>', encoding='utf-8')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={W},{H}',
                        '--default-background-color=00000000', '--virtual-time-budget=8000',
                        f'--screenshot={png}', page.as_uri()], check=True, capture_output=True)
    return np.asarray(Image.open(png).convert('RGBA'), dtype=np.float32) / 255.0


def over(frame, lay, alpha=1.0):
    if alpha <= 0:
        return frame
    a = lay[..., 3:4] * alpha
    return frame * (1 - a) + lay[..., :3] * a


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3


def grade(f):
    """The one grade (BRAND.md §8): blacks lifted a touch, greens towards olive and a little less
    saturated, the rest left alone."""
    lum = f @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    green = np.clip((f[..., 1] - np.maximum(f[..., 0], f[..., 2])) * 4, 0, 1)[..., None]
    f = f * (1 - 0.12 * green) + lum[..., None] * (0.12 * green)       # greens 12% less saturated
    f[..., 0:1] += 0.025 * green                                          # and a little warmer
    return 0.04 + f * 0.96


# ---------- sources ----------

def clip_frames(name, start, secs):
    """Frames of a clean clip from `start`, as float RGB at 1080 x 1920 (prep-photos made them so)."""
    reader = imageio_ffmpeg.read_frames(str(PHOTOS / f'{name}.mp4'), input_params=['-ss', f'{start}'],
                                        output_params=['-vf', f'fps={FPS},scale={W}:{H}'])
    meta = next(reader)
    frames = []
    for raw in reader:
        frames.append(np.frombuffer(raw, dtype=np.uint8).reshape(H, W, 3).astype(np.float32) / 255.0)
        if len(frames) >= round(secs * FPS):
            break
    reader.close()
    if len(frames) < round(secs * FPS):
        raise SystemExit(f'{name}: only {len(frames) / FPS:.1f} s from {start} s, wanted {secs} s')
    return frames


_photo = {}


def photo_frame(name, p, zoom=1.08):
    """A photo covering the frame, pushed in slowly (p from 0 to 1)."""
    if name not in _photo:
        im = Image.open(PHOTOS / f'{name}.jpg').convert('RGB')
        s = max(W * zoom / im.width, H * zoom / im.height)
        im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
        _photo[name] = im
    im = _photo[name]
    k = 1 + (zoom - 1) * p
    cw, ch = im.width / zoom * (zoom / k), im.height / zoom * (zoom / k)
    x, y = (im.width - cw) / 2, (im.height - ch) / 2
    return np.asarray(im.resize((W, H), Image.BILINEAR, box=(x, y, x + cw, y + ch)), dtype=np.float32) / 255.0


# ---------- the shared parts ----------

def lin(f):
    """sRGB values to linear light, for contrast."""
    return np.where(f <= 0.04045, f / 12.92, ((f + 0.055) / 1.055) ** 2.4)


def rel_lum(f):
    l = lin(f)
    return l[..., 0] * 0.2126 + l[..., 1] * 0.7152 + l[..., 2] * 0.0722


def contrast(bg):
    """WCAG contrast of white text over a background of relative luminance bg."""
    return 1.05 / (bg + 0.05)


# What the hook must hold over its own background, at the 360 px a feed shows it at: 4.5:1 on the
# average under the letters, 3:1 on the brightest tenth (thin serif strokes vanish first there).
HOOK_MEAN, HOOK_P90 = 4.5, 3.0
SHADE_MIN, SHADE_MAX = 0.18, 0.62   # always a touch; never so dark it reads as a box


def hook_shade(hook, firsts):
    """The top shade for this Reel: measured, not fixed (8 Dec: a fixed 38% still lost the hook in
    the haze of quando-a-bruma-desce). Darkens evenly down to just under the hook, then fades to
    nothing by mid frame: a soft gradient, no box. Returns (shade map, strength, report)."""
    rows = np.where(hook[..., 3].max(axis=1) > 0.2)[0]
    cols = np.where(hook[..., 3].max(axis=0) > 0.2)[0]
    y0, y1 = int(rows.min()) - 20, int(rows.max()) + 20
    x0, x1 = int(cols.min()) - 20, int(cols.max()) + 20
    means, p90s = [], []
    for f in firsts:                       # the box around the words, as the eye reads them
        L = rel_lum(f[y0:y1, x0:x1])
        means.append(float(L.mean()))
        p90s.append(float(np.percentile(L, 90)))
    m, p = max(means), max(p90s)     # the worst moment of the first shot
    need = lambda L, c: 0.0 if L <= 1.05 / c - 0.05 else 1 - ((1.05 / c - 0.05) / L) ** (1 / 2.4)
    s = min(max(need(m, HOOK_MEAN), need(p, HOOK_P90), SHADE_MIN), SHADE_MAX)
    y = np.arange(H, dtype=np.float32)
    full, gone = y1 + 40, y1 + 520
    ramp = np.clip((gone - y) / (gone - full), 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp)               # smoothstep: no visible edge
    k = (1 - s) ** 2.4                               # what the shade does to linear light
    report = (f'hook background L {m:.2f} (p90 {p:.2f}): contrast {contrast(m):.1f}:1 before, '
              f'{contrast(m * k):.1f}:1 (p90 {contrast(p * k):.1f}:1) after a {s:.0%} shade')
    return (ramp * s)[:, None, None], s, report


def top_shade():
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    return np.clip(1 - y / 0.42, 0, 1) * 0.38


# ---------- sound ----------

BED_RMS_DB = -30.0   # about 14 dB under a song at -16 dB RMS: the "about 20%" of BRAND.md §8


def clip_sound(name, start, secs, db=BED_RMS_DB):
    """Mono float audio of a CLEAN_SOUND clip, from `start` for `secs`, high-passed (phone wind
    rumble), no metadata (it never leaves this process)."""
    a, b, _ = CLEAN_SOUND[name]
    if start < a or start + secs > b + 0.05:
        raise SystemExit(f'{name}: {start}..{start + secs:.1f} s is outside its clean stretch {a}..{b} s')
    src = next(ORIGINALS.glob(name + '.*'))
    raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-ss', f'{start}', '-t', f'{secs}', '-i', str(src),
                          '-map', '0:a:0', '-ac', '1', '-ar', str(SR), '-af', 'highpass=f=90,lowpass=f=14000',
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    rms = float(np.sqrt(np.mean(x ** 2))) or 1e-6
    return x * (10 ** (db / 20) / rms)


def fade(x, a, b):
    n_a, n_b = int(a * SR), int(b * SR)
    if n_a:
        x[:n_a] *= np.linspace(0, 1, n_a)
    if n_b:
        x[-n_b:] *= np.linspace(1, 0, n_b)
    return x


def sound_track(spec, total):
    """The bed under the whole Reel: the bed clips in turn, 0.6 s crossfades, looped to length;
    a shot from a CLEAN_SOUND clip plays its own sound in sync; out over the end card's first 1.2 s."""
    n = int(round(total * SR))
    out = np.zeros(n, np.float32)
    bed = spec.get('bed') or []
    if bed:
        X = 0.6
        pieces = [fade(clip_sound(b, CLEAN_SOUND[b][0], CLEAN_SOUND[b][1] - CLEAN_SOUND[b][0]), X, X) for b in bed]
        pos, i = 0, 0
        while pos < n:
            p = pieces[i % len(pieces)]
            m = min(len(p), n - pos)
            out[pos:pos + m] += p[:m]
            pos += len(p) - int(X * SR)
            i += 1
    t = 0.0
    for name, secs, _, start, _o in shots_of(spec):
        # Its own sound only inside the stretch cleared for voices; otherwise the bed runs on.
        if name in CLEAN_SOUND and CLEAN_SOUND[name][0] <= start and start + secs <= CLEAN_SOUND[name][1] + 1e-6:
            a, b = int(t * SR), int((t + secs) * SR)
            own = fade(clip_sound(name, start, secs, spec.get('sound_db', BED_RMS_DB)), 0.03, 0.03)[:b - a]
            ramp = fade(np.ones(b - a, np.float32), 0.03, 0.03)
            out[a:a + len(own)] = out[a:a + len(own)] * (1 - ramp[:len(own)]) + own
        t += secs
    shots_end = int(t * SR)
    out[:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
    tail = n - shots_end
    out[shots_end:] *= np.clip(1 - np.arange(tail) / (1.2 * SR), 0, 1)
    return out


# ---------- the strip: what the gate is scored from ----------

STRIP_W = 360


def strip(rid, tag='', src=None):
    """Frames of the rendered file at the width a phone feed shows them: the first frame, the hook
    at 1 s, the middle of each shot, the end card. Read back from the mp4, never from memory."""
    from PIL import ImageFont
    spec = REELS[rid]
    src = src or OUT / f'{rid}.mp4'
    marks, t = [(0.05, 'first frame'), (1.0, 'hook, 1 s')], 0.0
    for k, (name, secs, _, _, _o) in enumerate(shots_of(spec)):
        if k:
            marks.append((t + secs / 2, f'shot {k + 1}'))
        t += secs
    if spec.get('end', True):
        marks.append((t + END_SECS - 0.1, 'end card'))
    h = STRIP_W * H // W
    sheet = Image.new('RGB', (len(marks) * (STRIP_W + 8) + 8, h + 40), (24, 24, 24))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype('arial.ttf', 15)
    for i, (at, label) in enumerate(marks):
        raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-ss', f'{at}', '-i', str(src), '-frames:v', '1',
                              '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
        im = Image.frombytes('RGB', (W, H), raw).resize((STRIP_W, h), Image.LANCZOS)
        sheet.paste(im, (8 + i * (STRIP_W + 8), 8))
        draw.text((8 + i * (STRIP_W + 8), h + 14), f'{label}  {at:.1f} s', fill=(220, 220, 220), font=font)
    path = WORK / f'{rid}-strip{tag}.png'
    sheet.save(path)
    return path


def sheet(rids, name='sheet'):
    """The first frames of several Reels side by side, at feed size: the weekly feed gate."""
    h = STRIP_W * H // W
    out = Image.new('RGB', (len(rids) * (STRIP_W + 8) + 8, h + 16), (24, 24, 24))
    for i, rid in enumerate(rids):
        raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-ss', '1.0', '-i', str(OUT / f'{rid}.mp4'),
                              '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                             capture_output=True, check=True).stdout
        out.paste(Image.frombytes('RGB', (W, H), raw).resize((STRIP_W, h), Image.LANCZOS), (8 + i * (STRIP_W + 8), 8))
    path = WORK / f'{name}.png'
    out.save(path)
    return path


def bottom_shade():
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    return np.clip((y - 0.55) / 0.45, 0, 1) * 0.42


def rule(frame, t, cy=0):
    """The orange rule under the hook: grows from the centre to 120 px in 0.4 s, from t = 0.3."""
    w = 120 * ease((t - 0.3) / 0.4)
    if w < 2:
        return frame
    y0 = cy
    x0, x1 = int(W / 2 - w / 2), int(W / 2 + w / 2)
    frame[y0:y0 + 5, x0:x1] = TRACE
    return frame


def end_card():
    """The end card, the same on every Reel: the coast, the trace drawing, then the words."""
    card = GEO['card']
    coast = layer(f'<div class="isl">{card["svg"]}</div>')
    words = layer('<div class="a brand">Bruma</div><div class="a claim">Cada caminho que fazes, no teu mapa.</div>'
                  '<div class="a play">Grátis no Google Play</div>')
    ox, oy = 117 + card['stroke'], 497 + card['stroke']   # where island(840, 420)'s origin sits
    pts = [(ox + x, oy + y) for x, y in card['trace']]
    seg = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    total = sum(seg)
    S = 2  # draw the trace at twice the size and scale down: smooth edges
    frames = []
    base = np.ones((H, W, 3), dtype=np.float32) * np.array(PAPER, dtype=np.float32)
    base = over(base, coast)
    for i in range(round(END_SECS * FPS)):
        t = i / FPS
        f = base.copy()
        upto = total * ease(t / 1.2)
        line, run = [pts[0]], 0.0
        for a, b, d in zip(pts, pts[1:], seg):
            if run + d >= upto:
                k = (upto - run) / d if d else 0
                line.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
                break
            line.append(b)
            run += d
        if upto > 1:
            x0, y0 = int(min(p[0] for p in line)) - 12, int(min(p[1] for p in line)) - 12
            x1, y1 = int(max(p[0] for p in line)) + 12, int(max(p[1] for p in line)) + 12
            im = Image.new('L', ((x1 - x0) * S, (y1 - y0) * S), 0)
            d = ImageDraw.Draw(im)
            scaled = [((x - x0) * S, (y - y0) * S) for x, y in line]
            d.line(scaled, fill=255, width=9 * S, joint='curve')
            for x, y in (scaled[0], scaled[-1]):
                d.ellipse((x - 4.5 * S, y - 4.5 * S, x + 4.5 * S, y + 4.5 * S), fill=255)
            a = np.asarray(im.resize((x1 - x0, y1 - y0), Image.LANCZOS), dtype=np.float32)[..., None] / 255.0
            f[y0:y1, x0:x1] = f[y0:y1, x0:x1] * (1 - a) + np.array(TRACE, dtype=np.float32) * a
        frames.append(over(f, words, ease((t - 1.2) / 0.5)))
    return frames


# ---------- a Reel ----------

def shots_of(spec):
    """Every shot as (file, seconds, subtitle, start, options). Options, all optional:
    line=[(x, y), ...]   the orange line over the road in the shot, in frame pixels at the shot's
                         first frame (a still's slow push carries it along); at=, draw= seconds
    speed=               an APP: shot's recording played this many times faster
    hold=True            an APP: shot shorter than the recording left holds its last frame
    A file 'APP:<name>' is a clean screen recording from APP_SCREENS, in a thin phone outline on
    Paper, entered through the mist dissolve (BRAND.md §8, once per Reel at most)."""
    return [tuple(s) + ({},) if len(s) == 4 else tuple(s) for s in spec['shots']]


APP_SCREENS = ROOT / 'marketing' / 'app-screens' / 'v18'
APP_W, APP_H, APP_TOP = 600, 1300, 300     # 520 wide left the lit roads as specks at 360 px (8 Dec)
DISSOLVE = 0.8                              # the mist dissolve, seconds, the last of the shot before
LINE_PX, LINE_SECS = 4, 2.0                 # BRAND.md §7: 4 px, on screen no more than 2 s


def app_frames(name, start, secs, speed, hold=False, crop=None):
    """A screen recording in its phone outline on Paper. The recording is the emulator's, demo
    data only (app-screens/v18/README.md); played `speed` times faster, as float RGB frames."""
    n = round(secs * FPS)
    src = APP_SCREENS / f'{name}.mp4'
    # crop=(x, y, w, h) in the recording's pixels: that piece of the screen full bleed, no outline.
    fw, fh = (W, H) if crop else (APP_W, APP_H)
    cut = f'crop={crop[2]}:{crop[3]}:{crop[0]}:{crop[1]},' if crop else ''
    reader = imageio_ffmpeg.read_frames(str(src), input_params=['-ss', f'{start}'],
                                        output_params=['-vf', f'setpts=PTS/{speed},fps={FPS},{cut}scale={fw}:{fh}:flags=lanczos'])
    next(reader)
    shots = []
    for raw in reader:
        shots.append(np.frombuffer(raw, dtype=np.uint8).reshape(fh, fw, 3).astype(np.float32) / 255.0)
        if len(shots) >= n:
            break
    reader.close()
    if len(shots) < n and hold:   # the recording ends on its payoff: hold its last frame
        shots += [shots[-1]] * (n - len(shots))
    if len(shots) < n:
        raise SystemExit(f'APP:{name}: only {len(shots) / FPS:.1f} s at {speed}x from {start} s, wanted {secs} s')
    if crop:
        label = layer(demo_label('#B8B2A6'))
        return [over(fr, label) for fr in shots]
    # The outline: Ink, 4 px, 22 px clear of the screen, rounded; the screen's own corners rounded.
    S = 2
    x0 = (W - APP_W) // 2
    pad, r_out, r_in = 22, 74, 52
    ol = Image.new('L', (W * S, H * S), 0)
    d = ImageDraw.Draw(ol)
    d.rounded_rectangle(((x0 - pad) * S, (APP_TOP - pad) * S, (x0 + APP_W + pad) * S, (APP_TOP + APP_H + pad) * S),
                        radius=r_out * S, outline=255, width=4 * S)
    ol = np.asarray(ol.resize((W, H), Image.LANCZOS), dtype=np.float32)[..., None] / 255.0
    sm = Image.new('L', (APP_W * S, APP_H * S), 0)
    ImageDraw.Draw(sm).rounded_rectangle((0, 0, APP_W * S - 1, APP_H * S - 1), radius=r_in * S, fill=255)
    sm = np.asarray(sm.resize((APP_W, APP_H), Image.LANCZOS), dtype=np.float32)[..., None] / 255.0
    ink = np.array(hexrgb(PAL.get('ink', '#1C1C1E')), dtype=np.float32)
    base = np.ones((H, W, 3), np.float32) * np.array(PAPER, np.float32)
    base = base * (1 - ol) + ink * ol
    label = layer('<div class="a demo">Gravação do ecrã com dados de demonstração.</div>')
    base = over(base, label)
    out = []
    for fr in shots:
        f = base.copy()
        win = f[APP_TOP:APP_TOP + APP_H, x0:x0 + APP_W]
        f[APP_TOP:APP_TOP + APP_H, x0:x0 + APP_W] = win * (1 - sm) + fr * sm
        out.append(f)
    return out


def mist(a, b, x):
    """The mist dissolve at x (0 to 1): a into b through a soft white haze, never a plain fade."""
    m = math.sin(math.pi * x) * 0.6
    mix = a * (1 - ease(x)) + b * ease(x)
    small = Image.fromarray((np.clip(mix, 0, 1) * 255).astype(np.uint8)).resize((W // 12, H // 12), Image.BILINEAR)
    blur = np.asarray(small.resize((W, H), Image.BILINEAR), dtype=np.float32) / 255.0
    haze = blur * 0.35 + np.array([0.93, 0.93, 0.94], np.float32) * 0.65
    return mix * (1 - m) + haze * m


def push_point(x, y, p, zoom=1.08):
    """Where a point of a still's first frame sits at push p (photo_frame's slow zoom)."""
    k = 1 + (zoom - 1) * p
    return W / 2 + (x - W / 2) * k, H / 2 + (y - H / 2) * k


def road_line(f, pts, upto):
    """The orange line along `pts` (frame pixels) up to the share `upto` of its length, 4 px,
    smooth edges, with a faint shadow so it holds on bright road."""
    seg = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    total, want = sum(seg), sum(seg) * upto
    line, run = [pts[0]], 0.0
    for a, b, d in zip(pts, pts[1:], seg):
        if run + d >= want:
            k = (want - run) / d if d else 0
            line.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
            break
        line.append(b)
        run += d
    if want < 2:
        return f
    S = 3
    x0, y0 = max(int(min(p[0] for p in line)) - 16, 0), max(int(min(p[1] for p in line)) - 16, 0)
    x1, y1 = min(int(max(p[0] for p in line)) + 16, W), min(int(max(p[1] for p in line)) + 16, H)
    im = Image.new('L', ((x1 - x0) * S, (y1 - y0) * S), 0)
    sh = Image.new('L', im.size, 0)
    sc = [((x - x0) * S, (y - y0) * S) for x, y in line]
    ImageDraw.Draw(sh).line(sc, fill=90, width=(LINE_PX + 4) * S, joint='curve')
    ImageDraw.Draw(im).line(sc, fill=255, width=LINE_PX * S, joint='curve')
    for x, y in (sc[0], sc[-1]):
        ImageDraw.Draw(im).ellipse((x - LINE_PX / 2 * S, y - LINE_PX / 2 * S, x + LINE_PX / 2 * S, y + LINE_PX / 2 * S), fill=255)
    a = np.asarray(im.resize((x1 - x0, y1 - y0), Image.LANCZOS), dtype=np.float32)[..., None] / 255.0
    s = np.asarray(sh.resize((x1 - x0, y1 - y0), Image.LANCZOS), dtype=np.float32)[..., None] / 255.0
    box = f[y0:y1, x0:x1] * (1 - s * 0.5)
    f[y0:y1, x0:x1] = box * (1 - a) + np.array(TRACE, dtype=np.float32) * a
    return f


def check(spec):
    """The rules a Reel spec must keep before a frame is drawn."""
    shots = shots_of(spec)
    apps = [k for k, s in enumerate(shots) if s[0].startswith('APP:')]
    lines = [k for k, s in enumerate(shots) if s[4].get('line')]
    assert len(apps) <= 1, 'one mist dissolve into the app at most'
    assert not apps or apps[0] > 0, 'the app comes after footage, through the mist'
    assert len(lines) <= 1, 'the orange line once'
    for k in lines:
        o = shots[k][4]
        at, dr = o.get('at', 0.3), o.get('draw', 1.2)
        end = at + dr + 0.5
        assert end - at <= LINE_SECS + 1e-6, f'the line is on screen {end - at:.1f} s, at most {LINE_SECS}'
        if apps and apps[0] == k + 1:
            assert end <= shots[k][1] - DISSOLVE, 'the line leaves before the app (two oranges, BRAND.md §7)'
    return shots, (apps[0] if apps else None), (lines[0] if lines else None)


def render(rid):
    spec = REELS[rid]
    if spec.get('week'):
        return render_week(rid)
    shots, app_k, line_k = check(spec)
    # Hook test options (10 Dec 2026, marketing/metrics/hooks.md): hook='' opens on the footage
    # alone, end=False drops the end card so the video loops, sound_db raises the clips' own sound.
    hook = layer(f'<div class="a hook" id="h">{spec["hook"]}</div>') if spec['hook'] else None
    end = spec.get('end', True)
    # The rule sits 34 px under the hook's last line: find where Chrome put the text.
    rows = np.where(hook[..., 3].max(axis=1) > 0.3)[0] if hook is not None else []
    rule_y = int(rows.max()) + 40 if len(rows) else 560
    bottom = bottom_shade()

    def load(k):
        name, secs, _, start, o = shots[k]
        n = round(secs * FPS)
        if name.startswith('APP:'):
            return app_frames(name[4:], start, secs, o.get('speed', 1)), n
        return (clip_frames(name, start, secs) if (PHOTOS / f'{name}.mp4').exists() else None), n

    def frame(k, frames, i, n):
        name = shots[k][0]
        f = frames[i] if frames is not None else photo_frame(name, i / max(1, n - 1))
        return f.copy() if name.startswith('APP:') else grade(f.copy())

    f0, n0 = first = load(0)
    firsts = [frame(0, f0, i, n0) for i in range(0, n0, 6)]
    if hook is not None:
        top, _, report = hook_shade(hook, firsts)
        print(f'{rid}: {report}')
    length = sum(s[1] for s in shots) + (END_SECS if end else 0)
    wav = WORK / f'{rid}-bed.f32'
    sound_track(spec, length).astype('<f4').tofile(wav)
    proc = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(wav),
                             '-map', '0:v', '-map', '1:a', '-map_metadata', '-1',
                             '-c:v', 'libx264', '-preset', 'slow', '-crf', '19',
                             '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-shortest', '-movflags', '+faststart',
                             str(OUT / f'{rid}.mp4')], stdin=subprocess.PIPE)

    def emit(f):
        proc.stdin.write((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())

    total, app_pre = 0.0, None
    for k, (name, secs, sub, start, o) in enumerate(shots):
        frames, n = first if k == 0 else (app_pre if k == app_k else load(k))
        is_app = name.startswith('APP:')
        sub_layer = layer(f'<div class="a sub{" ink" if is_app else ""}">{sub}</div>') if sub else None
        nxt = app_k is not None and k + 1 == app_k
        if nxt:
            app_pre = load(app_k)
        d_n = round(DISSOLVE * FPS)
        for i in range(n):
            t = i / FPS
            f = frame(k, frames, i, n)
            if k == 0 and hook is not None:
                f = f * (1 - top)
                f = over(f, hook)
                if line_k is None:
                    f = rule(f, t, rule_y)
            if k == line_k:
                at, dr = o.get('at', 0.3), o.get('draw', 1.2)
                if at <= t <= at + dr + 0.5:
                    pts = o['line'] if frames is not None else [push_point(x, y, i / max(1, n - 1)) for x, y in o['line']]
                    g = road_line(f.copy(), pts, ease((t - at) / dr))
                    fade_out = 1 - ease((t - at - dr) / 0.5) if t > at + dr else 1.0
                    f = f * (1 - fade_out) + g * fade_out
            if sub_layer is not None and not is_app:
                f = f * (1 - bottom)
            if sub_layer is not None:
                f = over(f, sub_layer, ease(t / 0.25) if k else ease((t - 0.8) / 0.3))
            if nxt and i >= n - d_n:
                j = i - (n - d_n)
                f = mist(f, app_pre[0][j], (j + 1) / (d_n + 1))
            emit(f)
        total += secs
    for f in (end_card() if end else []):
        emit(f)
    proc.stdin.close()
    proc.wait()
    wav.unlink()
    print(f'{rid}.mp4: {total + (END_SECS if end else 0):.1f} s, sound: {", ".join(spec.get("bed") or ["none"])}; strip {strip(rid).name}')


# ---------- the week: the app's map after each day (dia-1-e-dia-7) ----------

WEEK_DIR = APP_SCREENS / 'week'
_week = {}


def week_maps():
    """Day k's map, aligned to day 7's and cropped to the island, as float RGB. The app does not
    frame the island to the same pixel on every launch, so each day is moved onto day 7 by the
    shift that best matches the map (phase correlation over the map, lines and all)."""
    if _week:
        return _week
    ims = {k: np.asarray(Image.open(WEEK_DIR / f'day{k}.png').convert('RGB'), np.float32) / 255.0 for k in range(1, 8)}
    y0, y1 = 420, 1500
    gray = lambda a: a[y0:y1] @ np.array([0.299, 0.587, 0.114], np.float32)
    ref = np.fft.fft2(gray(ims[7]) - gray(ims[7]).mean())
    shifts = {}
    for k, a in ims.items():
        g = gray(a)
        c = np.abs(np.fft.ifft2(ref * np.conj(np.fft.fft2(g - g.mean()))))
        dy, dx = np.unravel_index(int(c.argmax()), c.shape)
        dy, dx = (dy - c.shape[0] if dy > c.shape[0] // 2 else dy), (dx - c.shape[1] if dx > c.shape[1] // 2 else dx)
        shifts[k] = (int(dy), int(dx))
        ims[k] = np.roll(a, (dy, dx), axis=(0, 1))
    # The island's box on day 7: everything in the band that is not sea, plus a margin of sea.
    band = ims[7][y0:y1]
    sea = band[40, 20]
    land = np.abs(band - sea).sum(axis=2) > 0.12
    land[:, :60] = False   # the map's own "MADEIRA" sea label and edge stay out of the box
    rows, cols = np.where(land)
    pad = 36
    box = (max(0, cols.min() - pad), y0 + rows.min() - pad, min(1080, cols.max() + pad), y0 + rows.max() + pad)
    print(f'week: shifts {shifts}, island box {box}')
    for k, a in ims.items():
        _week[k] = a[box[1]:box[3], box[0]:box[2]]
    return _week


_new = {}


def week_new_roads(k):
    """Where day k's map has lit road that day k-1's has not: the trace's burnt orange, widened by
    3 px, softened, as an (h, w, 1) mask."""
    if k not in _new:
        maps = week_maps()
        lit = lambda a: ((a[..., 0] - a[..., 1]) > 0.3) & ((a[..., 0] - a[..., 2]) > 0.35)
        grow = lambda m: np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7)), np.float32) / 255.0
        m = np.clip(grow(lit(maps[k])) - grow(lit(maps[k - 1])), 0, 1)
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255.0
        _new[k] = m[..., None]
    return _new[k]


def map_card(f, img, x, y, w):
    """The app's map, scaled to width w, in a rounded window with a thin Ink outline, at (x, y)."""
    h = round(img.shape[0] * w / img.shape[1])
    im = Image.fromarray((img * 255 + 0.5).astype(np.uint8)).resize((w, h), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255.0
    S, r = 2, 34
    m = Image.new('L', (w * S, h * S), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w * S - 1, h * S - 1), radius=r * S, fill=255)
    m = np.asarray(m.resize((w, h), Image.LANCZOS), np.float32)[..., None] / 255.0
    o = Image.new('L', ((w + 12) * S, (h + 12) * S), 0)
    ImageDraw.Draw(o).rounded_rectangle((3 * S, 3 * S, (w + 9) * S, (h + 9) * S), radius=(r + 3) * S, outline=255, width=3 * S)
    o = np.asarray(o.resize((w + 12, h + 12), Image.LANCZOS), np.float32)[..., None] / 255.0
    ink = np.array(hexrgb(PAL.get('ink', '#1C1C1E')), np.float32)
    win = f[y:y + h, x:x + w]
    f[y:y + h, x:x + w] = win * (1 - m) + a * m
    ring = f[y - 6:y + h + 6, x - 6:x + w + 6]
    f[y - 6:y + h + 6, x - 6:x + w + 6] = ring * (1 - o) + ink * o
    return h


def week_frame(name, a=1.0):
    """The week on Paper: 'WEEK:1+7' the two cards of the hook, 'WEEK:k' one day. For one day,
    `a` below 1 shows the day before's map with this day's new roads fading in (two real screens
    of the app, dissolved: how the app's own trip film lights a day)."""
    maps = week_maps()
    f = np.ones((H, W, 3), np.float32) * np.array(PAPER, np.float32)
    days = [int(d) for d in name[5:].split('+')]
    if WEEK_FULL and len(days) == 1:
        return week_full(days[0], a)
    if len(days) == 2:
        w = 900
        x = (W - w) // 2
        h1 = map_card(f, maps[days[0]], x, 520, w)
        y2 = 520 + h1 + 110
        map_card(f, maps[days[1]], x, y2, w)
        labels = (f'<div class="day" style="left:{x}px;top:{520 - 78}px">Dia {days[0]}</div>'
                  f'<div class="day" style="left:{x}px;top:{y2 - 78}px">Dia {days[1]}</div>')
    else:
        w = 1000
        x = (W - w) // 2
        y = 640
        k = days[0]
        if a >= 1 or k == 1:
            m = maps[k]
        else:
            # Only this day's new roads fade in, over the day before's pixels there; everything
            # else is this day's own screen (Google moves its labels a little between launches,
            # and a whole-frame dissolve doubled them).
            new = week_new_roads(k)
            m = maps[k] * (1 - new * (1 - a)) + maps[k - 1] * new * (1 - a)
        map_card(f, m, x, y, w)
        labels = f'<div class="day" style="left:{x}px;top:{y - 84}px">Dia {days[0]}</div>'
    return over(f, layer(labels + '<div class="a demo">Gravação do ecrã com dados de demonstração.</div>'))


WEEK_FULL = False   # set per Reel by render_week from the spec's full=True
SERIF = False       # set per Reel by render_week from the spec's serif=True: all text in Instrument Serif


def demo_label(color=None):
    """The demo data line, in Inter or, for a serif=True Reel, the hook's serif."""
    st = ("font:400 34px 'Instrument Serif', serif;" if SERIF else '') + (f'color:{color};' if color else '')
    return f'<div class="a demo"{f" style=\"{st}\"" if st else ""}>Gravação do ecrã com dados de demonstração.</div>'


def week_full(k, a=1.0):
    """Day k's map full bleed (the lead, 11 Dec: "the map has to be bigger, not only a window"): the
    app's own sea fills the frame and the island runs edge to edge, no card. Same fade of the day's
    new roads as week_frame."""
    maps = week_maps()
    m = maps[k] if a >= 1 or k == 1 else maps[k] * (1 - week_new_roads(k) * (1 - a)) + maps[k - 1] * week_new_roads(k) * (1 - a)
    sea = np.median(maps[7][:12, :].reshape(-1, 3), axis=0)
    f = np.ones((H, W, 3), np.float32) * sea
    w = W - 16
    h = round(m.shape[0] * w / m.shape[1])
    im = Image.fromarray((np.clip(m, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((w, h), Image.LANCZOS)
    x, y = (W - w) // 2, 930 - h // 2
    f[y:y + h, x:x + w] = np.asarray(im, np.float32) / 255.0
    return over(f, layer(f'<div class="day" style="left:60px;top:{y - 40}px">Dia {k}</div>'
                         + demo_label()))


def render_week(rid):
    """dia-1-e-dia-7: the app's map stills on Paper, hard cuts to the lead's shots, the end card.
    The hook is Ink on Paper, so no shade; the sound is the bed (no shot here has clean sound)."""
    global WEEK_FULL, SERIF
    spec = REELS[rid]
    WEEK_FULL = spec.get('full', False)
    SERIF = spec.get('serif', False)
    shots = shots_of(spec)
    hook = layer(f'<div class="a hook ink">{spec["hook"]}</div>')
    bottom = bottom_shade()
    length = sum(s[1] for s in shots) + END_SECS
    wav = WORK / f'{rid}-bed.f32'
    sound_track(spec, length).astype('<f4').tofile(wav)
    proc = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(wav),
                             '-map', '0:v', '-map', '1:a', '-map_metadata', '-1',
                             '-c:v', 'libx264', '-preset', 'slow', '-crf', '19',
                             '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-shortest', '-movflags', '+faststart',
                             str(OUT / f'{rid}.mp4')], stdin=subprocess.PIPE)

    def emit(f):
        proc.stdin.write((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())

    for k, (name, secs, sub, start, o) in enumerate(shots):
        n = round(secs * FPS)
        is_week = name.startswith('WEEK:')
        is_app = name.startswith('APP:')   # a screen recording in its phone outline (app_frames)
        still = week_frame(name) if is_week else None
        if is_app:
            frames = app_frames(name[4:], start, secs, o.get('speed', 1), o.get('hold', False), o.get('crop'))
        else:
            frames = None if is_week or not (PHOTOS / f'{name}.mp4').exists() else clip_frames(name, start, secs)
        dark = is_app and o.get('crop')   # a full bleed app screen: the app's own dark stamp view
        sub_layer = layer(f'<div class="a sub{" ink" if (is_week or is_app) and not dark else ""}"'
                          f' style="{"top:auto;bottom:330px;" if is_week else ""}{"top:150px;bottom:auto;" if dark else ""}'
                          f'{"font:400 72px/1.1 Instrument Serif, serif;" if SERIF else ""}">{sub}</div>') if sub else None
        # A subtitle carried over from the shot before stays put instead of fading in again.
        held = k > 0 and sub and shots[k - 1][2] == sub and shots[k - 1][0].startswith('WEEK:') == is_week
        for i in range(n):
            t = i / FPS
            if is_app:
                f = frames[i].copy()
            elif is_week:
                grow = ease((t - 0.1) / 0.5) if '+' not in name else 1.0
                f = still.copy() if grow >= 1 else week_frame(name, grow)
            else:
                f = grade((frames[i] if frames is not None else photo_frame(name, i / max(1, n - 1))).copy())
                if sub_layer is not None:
                    f = f * (1 - bottom)
            if k == 0:
                f = over(f, hook)
            if sub_layer is not None:
                f = over(f, sub_layer, 1.0 if held else ease(t / 0.2) if not (is_week or is_app) else ease((t - 0.3) / 0.3))
            emit(f)
    for f in end_card():
        emit(f)
    proc.stdin.close()
    proc.wait()
    wav.unlink()
    print(f'{rid}.mp4: {length:.1f} s; strip {strip(rid).name}')


# ---------- the repeat check (content-audit §12 step 6) ----------

QUEUE = ROOT / 'marketing' / 'trends' / 'queue.md'


def gate_rows():
    """The gate table in queue.md: piece, score, lines, places, shots, song, TikTok, Instagram."""
    rows, on = [], False
    for line in QUEUE.read_text(encoding='utf-8').splitlines():
        if line.startswith('## Gate'):
            on = True
            continue
        if on and line.startswith('## '):
            break
        if on and line.startswith('| `'):
            c = [x.strip() for x in line.strip('|').split('|')]
            rows.append(dict(piece=c[0].strip('`'), places=[p.strip() for p in c[3].split(',') if p.strip()],
                             shots=[p.strip() for p in c[4].split(',') if p.strip()], song=c[5],
                             tiktok=c[6], instagram=c[7]))
    return rows


def repeats(rid, platform, day):
    """What `rid` shares with anything on `platform` (tiktok or instagram) near `day` (YYYY-MM-DD):
    places within 7 days, shots and songs within 30 (content-audit §5, fresh)."""
    import datetime as dt
    me = next((r for r in gate_rows() if r['piece'] == rid), None)
    if me is None:
        raise SystemExit(f'{rid}: no row in the gate table of {QUEUE.name}')
    d0 = dt.date.fromisoformat(day)
    found = []
    for r in gate_rows():
        if r['piece'] == rid:
            continue
        for when in re.findall(r'\d{4}-\d{2}-\d{2}', r[platform]):
            gap = abs((dt.date.fromisoformat(when) - d0).days)
            for p in set(me['places']) & set(r['places']):
                if gap < 7:
                    found.append(f'place {p}: {r["piece"]} on {when} ({gap} days)')
            for s_ in set(me['shots']) & set(r['shots']):
                if gap < 30:
                    found.append(f'shot {s_}: {r["piece"]} on {when} ({gap} days)')
            if me['song'] and me['song'] not in ('', 'the lead picks') and me['song'] == r['song'] and gap < 30:
                found.append(f'song {me["song"]}: {r["piece"]} on {when} ({gap} days)')
    return found


if __name__ == '__main__':
    WORK.mkdir(parents=True, exist_ok=True)
    args = sys.argv[1:]
    if args[:1] == ['--strip']:
        print(strip(args[1], args[2] if len(args) > 2 else ''))
    elif args[:1] == ['--sheet']:
        print(sheet(args[1:]))
    elif args[:1] == ['--repeats']:
        hits = repeats(args[1], args[2], args[3])
        print('\n'.join(hits) if hits else f'{args[1]}: nothing repeated on {args[2]} around {args[3]}')
    else:
        for rid in (args or REELS):
            render(rid)
