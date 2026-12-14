# TikTok queue: one video a day

> **14 Dec 2026:** the 15/20 gate scores below are historical. New pieces pass the three gates and
> the QC reviewer in `../PRODUCTION.md` instead.

> **11 Dec 2026, superseded rhythm.** TikTok is **paused** until the Instagram funnel converts
> (`../archive/shot-list-18jan-7feb.md`, `../archive/CHANGES-2026-12-11.md`). Cadence is at most 1 post a day in total, 2 to 4 strong
> pieces a week, batched in off blocks; no daily quotas. Any "one a day" or "two a day" below is
> history. Instagram music: Sound Collection, original or ambient audio only (`../BRAND.md`).

**8 Dec 2026, the gate applied (scores go in this file from now).** `BRAND.md` applies from today and every scheduled post was scored with the gate in `../archive/content-audit-2026-12-08.md` §5. 82 of 92 were pulled from TikTok and Instagram; what is still scheduled is listed in §10 there, and the dates below are history, not the plan. Nothing goes on a schedule again without a score of 15 or more written next to it.

Read and updated by the weekly task (`weekly.md`) every Sunday at 18:00. The lead can reorder
lines, add or remove rows: the task takes whatever is next and not yet *ready* or *posted*.

One a day at 19:00 Lisbon time since 3 Dec 2026 (the lead asked for volume while the account is new; it was Monday, Wednesday and Friday). Instagram gets the same video as a
Reel a day or two later, *Mostrar na grelha do perfil* off (`README.md`), unless the feed plan
already has it. **Since 3 Dec the Instagram side is scheduled by Claude in Business Suite, one
Reel a day at 21:00 to Sun 20 Dec** (`../archive/feed-plan.md`), so Instagram may run ahead of this queue.

## Gate

**Read first. Every piece that may be scheduled, with its gate score** (`../archive/content-audit-2026-12-08.md`
§5: 15 or more, no line at 0), scored from its 360 px strip (`tools/out/brand/<id>-strip.png`)
and the file played with sound on and off. Lines in §5 order: stop, reason, real, brand, craft,
sound, Bruma, fresh. Dates are ISO so the repeat check can read them:
`python tools/render-brand-reels.py --repeats <id> tiktok|instagram <YYYY-MM-DD>` lists the places
(7 days), shots and songs (30 days) a piece shares with anything in this table on that platform.
*Song* is what the lead adds in the app; fill it in when posting, or the song check cannot run.

**8 Dec, the lead: "we agreed it should be 15 or higher. 10 out of 20 is too low."** From now the score that decides is the honest outside read (look at the strip at phone size as a stranger scrolling would), not the rule count; the self-gate ran about 5 points generous on still slideshows (`../archive/content-audit-2026-12-08.md`, 8 Dec outside read). Rows scored before this are not re-scored. **The lead, 8 Dec: "Keep what's scheduled"**: everything already scheduled, and what the 14 Dec and 22 Dec tasks schedule, stays; nothing new goes on a schedule under 15 on the honest read.

**One time task `bruma-schedule-14-dec`** (14 Dec 10:00, the lead's yes of 8 Dec): schedules Caniço (TikTok 20 Dec) and `dia-1-e-dia-7` (TikTok 23 Dec) and Costa norte (Instagram 11 Jan), then updates this table. Moved from 13 Dec to 14 Dec: on the 13th, 23 Dec 21:00 is more than 10 days out. Costa norte on TikTok opens 31 Dec, by hand.

**One time task `bruma-schedule-22-dec`** (22 Dec 10:00): schedules `casas-de-santana`, `nove-quilometros-de-areia`, `funchal-a-meia-noite`, `o-carimbo-do-areeiro` and `o-fim-da-ilha` on TikTok (25, 26, 30, 31 Dec, 1 Jan). **One time task `bruma-schedule-14-dec-volume`** (14 Dec 10:30, allowed by the lead 8 Dec): schedules `uma-tarde-no-funchal`, `parece-uma-cratera` and `onde-a-madeira-comecou` on TikTok (21, 22, 24 Dec); 19 Dec went to `a-pista-da-madeira` on 10 Dec and Porto Moniz to 2 Jan. Still empty on TikTok: 27, 28, 29 Dec and 3 Jan.

**9 Dec, re-cut to open on motion** (`../archive/instagram-insights-2026-12-09.md`: on both platforms most
viewers leave in the first second, and a still photo with a title is what lost). Four pieces now
open on one of the lead's clips: `canico-a-qualquer-hora` (the waves below the cliff),
`costa-norte-de-carro` (the waves at Seixal), `uma-tarde-no-funchal` (the Santa Maria crossing the
bay) and `dia-1-e-dia-7` (a plane coming in at Santa Cruz, before the map). Scores not re-done;
the *stop* line is the one that should rise. The Instagram copies already booked are the old cuts;
the TikTok slots booked by the 14 Dec and 22 Dec tasks take these files. Two more the same evening, each opening on a named stock clip (`../footage/SOURCES.md`):
`nove-quilometros-de-areia` (Porto Santo from above) and `o-fim-da-ilha` (São Lourenço's cliffs).
**10 Dec:** `onde-a-madeira-comecou` re-cut from 4.0 s of IMG_9813, where the camera pans across the bay (7.5 s barely moved); the pan shows in the first half second, then only the palms move, so it is a gentle opener, for the lead to judge. Its sound before 7 s is not cleared for voices, so the wind bed plays under it (the renderer now plays a clip's own sound only inside its cleared stretch). Score not re-done. Found the same day: `STK-porto-santo` barely moves from 0.5 s, where `nove-quilometros-de-areia` starts it, and climbs and turns from 6.5 s; the lead said re-cut it the same day: it now starts at 6.5 s and visibly climbs over 0.1, 0.6 and 1.2 s. The TikTok slot (22 Dec task) takes the new file; the Instagram post was swapped the same day at the lead's yes: the old cut deleted, the new one booked for 23 Dec 13:00 in Business Suite, same caption, own sound, cover the drone frame with the hook, Meta's copyright check clear. Place checked: Pixabay 344377 is tagged Porto Santo, and the ground (bare volcanic, a long golden beach) is Porto Santo's, not Madeira's.
Still opening on a still, no usable clip of the place: `almoco-em-porto-moniz`,
`parece-uma-cratera`, `casas-de-santana`, `o-carimbo-do-areeiro`.

| Piece | Score | Lines | Places | Shots | Song | TikTok | Instagram |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `por-baixo-do-cabo-girao` | 16 | 2 2 3 3 2 2 1 1 | Câmara de Lobos, Cabo Girão | STK-camara-de-lobos, IMG_3315, IMG_2393, IMG_6387 | the lead picks | 2026-12-09 | 2026-12-26 |
| `porto-da-cruz-dia-de-mar` | 16 | 2 2 3 3 2 2 1 1 | Porto da Cruz, Penha d'Águia | STK-penha-daguia, IMG_3176, STK-porto-da-cruz-piscinas, IMG_6030 | the lead picks | 2026-12-11 | 2026-12-25 |
| `esta-praia-tem-teleferico` | 17 | 3 2 3 3 2 2 1 1 | Garajau | STK-garajau, IMG_7711, IMG_6044, IMG_7704 | the lead picks | 2026-12-13 | 2026-12-28 |
| `mapa-3-dias` | 17 | 2 3 3 2 2 2 2 1 | Madeira (the map) | demo map | the lead picks | 2026-12-16 | 2026-12-21 |
| `a-oeste-onde-o-sol-se-poe` | 16 | 2 2 3 3 2 2 1 1 | Calheta, Jardim do Mar, Paul do Mar | STK-calheta, IMG_6309, IMG_9890, IMG_9908, IMG_7770 | the lead picks | 2026-12-17 | 2026-12-29 |
| `mapa-2-dias` | 17 | 2 3 3 2 2 2 2 1 | Madeira (the map) | demo map | the lead picks | | 2026-12-31 |
| `levada-do-alecrim` | 17 | 2 2 3 3 2 2 2 1 | Rabaçal, Levada do Alecrim | IMG_1635, IMG_1612, IMG_1639, APP:film | the lead picks | scheduled 2026-12-10 21:00 | scheduled 2026-12-11 13:00 |
| `fanal-em-dois-dias` | 16 | 2 3 3 3 1 2 1 1 | Fanal | IMG_2639, IMG_2597, IMG_3270 | the lead picks | scheduled 2026-12-12 21:00 | scheduled 2026-12-13 13:00 |
| `quando-a-bruma-desce` | 15 | 2 1 3 3 2 2 1 1 | São Jorge | STK-sao-jorge, IMG_6892, IMG_6890 | the lead picks | scheduled 2026-12-15 21:00 | scheduled 2026-12-15 13:00 |
| `canico-a-qualquer-hora` | 16 | 2 2 3 3 2 2 1 1 | Caniço | IMG_8281, IMG_1038, IMG_1011, IMG_2563, IMG_8779 | the lead picks | yes, TikTok opens 10 Dec: 2026-12-20 21:00 | scheduled 2026-12-19 13:00 |
| `costa-norte-de-carro` | 17 | 2 2 3 3 2 2 2 1 | Seixal, São Vicente, Santana | IMG_7857, IMG_2455, IMG_3119, IMG_6763, APP:film | the lead picks | yes, TikTok opens 31 Dec: 2027-01-10 21:00 | yes, Instagram opens ~13 Dec: 2027-01-11 13:00 |
| `dia-1-e-dia-7` | 15 | 2 2 2 2 2 2 2 1 | Madeira (the map), Cabo Girão, Seixal, Caniçal, Pico do Areeiro | IMG_7687, WEEK demo map, IMG_2387, IMG_7857, IMG_5906, IMG_2665 | Lovely Day, Bill Withers (Instagram) | yes, TikTok opens 13 Dec: 2026-12-23 21:00 | scheduled 2026-12-14 13:00 |
| `fixado-demonstracao` | to score | | Madeira (the map), Pico do Areeiro | P30 demo recording | the lead picks | no (Instagram pinned post only) | pinned post 1. 11 Dec, after the lead's "I want to show users the app": three plain screen recordings of the app on the P30 at 60 fps (scrcpy), version 20 field build, demo week that leaves from and returns to Funchal: the app's own trip film, the whole Pico do Areeiro reward screen, the map with a double tap. No sound. Shows version 20's stamp page (BRUMA mark, Partilhar): the lead, 11 Dec: version 20 is about to go to Play, the video may go out; ready on the P30 (Movies/Bruma), the lead posts and pins it |
| `em-santa-cruz-os-avioes` | 17 | 2 2 3 3 2 2 2 1 | Santa Cruz | IMG_3477, IMG_7687, APP:map | own sound (the planes) | scheduled 2026-12-14 21:00 | scheduled 2026-12-17 13:00 |
| `isto-nao-e-o-japao` | 16 | 3 2 3 3 1 2 1 1 | Monte | IMG_7518, IMG_7522, IMG_7436, IMG_7338 | the lead picks | scheduled 2026-12-18 21:00 | |
| `almoco-em-porto-moniz` | 15 | 2 2 3 2 1 2 1 2 | Porto Moniz | IMG_2785, IMG_2486, IMG_2496 | the lead picks | yes, moved to 2027-01-02 21:00 (10 Dec), TikTok opens 23 Dec, by hand | |
| `uma-tarde-no-funchal` | 15 | 2 2 3 3 1 2 1 1 | Funchal | IMG_1447, IMG_3026, IMG_8196, IMG_8584, IMG_0050 | the lead picks | yes, TikTok opens 11 Dec: 2026-12-21 21:00 | |
| `parece-uma-cratera` | 16 | 2 3 3 2 1 2 1 2 | Curral das Freiras | IMG_0974, IMG_0985, IMG_0971 | the lead picks | yes, TikTok opens 12 Dec: 2026-12-22 21:00 | |
| `onde-a-madeira-comecou` | 16 | 2 2 3 3 2 2 1 1 | Machico | IMG_9813, IMG_5883, IMG_0073 | own sound (wind) | yes, TikTok opens 14 Dec: 2026-12-24 21:00 | |
| `casas-de-santana` | 15 | 2 2 3 3 1 2 1 1 | Santana | IMG_1207, IMG_3195, IMG_6229 | the lead picks | yes, TikTok opens 15 Dec: 2026-12-25 21:00 | |
| `nove-quilometros-de-areia` | 16 | 2 2 3 3 1 2 2 1 | Porto Santo | STK-porto-santo, IMG_0137, IMG_0121, IMG_0145 | the lead picks | yes, TikTok opens 16 Dec: 2026-12-26 21:00 | scheduled 2026-12-23 13:00 |
| `funchal-a-meia-noite` | 16 | 3 2 3 2 2 1 1 2 | Funchal | IMG_7290, IMG_4086 | the lead picks | yes, TikTok opens 20 Dec: 2026-12-30 21:00 | scheduled 2026-12-30 13:00 |
| `a-pista-da-madeira` | 15 | 2 2 3 3 1 2 2 0 | Santa Cruz (the airport) | IMG_7166, IMG_8142, APP:map | own sound | scheduled 2026-12-19 21:00 (moved from 2 Jan, the lead, 10 Dec; fresh 0: Santa Cruz on 14 Dec) | |
| `o-carimbo-do-areeiro` | 16 | 2 2 3 3 1 2 2 1 | Pico do Areeiro | IMG_0764, IMG_2627, APP:stamp | the lead picks | yes, TikTok opens 21 Dec: 2026-12-31 21:00 | |
| `o-fim-da-ilha` | 15 | 2 2 3 3 1 2 1 1 | Ponta de São Lourenço | STK-ponta-de-sao-lourenco, IMG_4032, IMG_3306, IMG_4036 | the lead picks | yes, TikTok opens 22 Dec: 2027-01-01 21:00 | |
| `la-em-baixo-ha-uma-praia` | 15 | 3 2 3 3 1 1 1 1 | Fajã dos Padres | IMG_1315, IMG_1405, IMG_2760, IMG_1503 | the lead picks | **not going out**: outside read ~11, under 15 (the lead, 8 Dec) | |
| `segue-a-agua` | 14 | 1 2 3 3 1 2 1 1 | Levada do Rei | IMG_7585, IMG_7608, IMG_7637, IMG_7668 | own sound (levada water) | **fails**: vague hook, four green frames alike (outside read ~8) | |
| `no-monte-desce-se-assim` | 15 | 2 2 3 3 1 2 1 1 | Monte | IMG_7548, IMG_2842, IMG_7514 | the lead picks | **not going out**: outside read ~10; toboggan only 1.6 s, under 15 (the lead, 8 Dec) | |
| `tres-miradouros-norte` | 16 | 2 2 3 3 1 1 2 2 | Pico do Guindaste, Rocha do Navio, Ribeira da Janela | IMG_3190, IMG_2174, IMG_7960, APP:passport | the lead picks | **not going out**: outside read ~11, under 15 (the lead, 8 Dec) | |
| `a-rocha-da-aguia` | 15 | 2 2 3 3 1 2 1 1 | Penha d'Águia | IMG_6119, IMG_6128, IMG_6207 | the lead picks | **not going out**: outside read ~9, under 15 (the lead, 8 Dec) | |
| `before-you-go` (TikTok photo post, English) | 16 | 2 3 3 3 2 1 1 1 | Pico do Areeiro, Curral das Freiras, Levada do Rei, Garajau, São Vicente, Rabaçal | IMG_0802, IMG_0974, IMG_2651, IMG_7668, IMG_6044, IMG_3119, IMG_2496, IMG_1639 | the lead picks | proposed 2026-12-11 13:00, by hand (`../archive/action-2026-12-10.md`) | scheduled grid 2026-12-16 19:00 (10 Dec, the lead's yes) |
| `quantos-ja-fizeste` (TikTok photo post, Portuguese) | 16 | 2 3 3 3 2 1 1 1 | ten stamps, from Pico do Areeiro to Porto Santo | IMG_6383, IMG_0802, IMG_2627, IMG_1639, IMG_7585, IMG_0974, IMG_2455, IMG_4032, IMG_3119, IMG_6044, IMG_0134 | the lead picks | proposed 2026-12-12 13:00, by hand | scheduled grid 2026-12-12 19:00, the 10 slide cut `quantos-ja-fizeste-ig` (10 Dec, the lead's yes) |
| `pov-window-seat` | 15 | 3 2 3 2 2 1 1 1 | Madeira airport | IMG_7166, IMG_8142 | needs one: silent | proposed 2026-12-13 13:00, by hand with a song (hook test: pov; A/B with a-pista-da-madeira) | |
| `sem-palavras` | 15 | 2 1 3 3 2 2 1 1 | Ponta de São Lourenço, Seixal, Machico | STK-ponta-de-sao-lourenco, IMG_7857, IMG_9813 | the lead picks | scheduled 2026-12-14 13:00 (10 Dec, the lead's yes; hook test: none) | |
| `liga-o-som` | 17 | 2 2 3 3 2 3 1 1 | Levada do Rei, Paul do Mar, Caniço | IMG_2280, IMG_9908, IMG_8281 | none: own sound at -18 dB | proposed 2026-12-15 13:00 (hook test: sound) | |
| `a-madeira-nao-tem-praias` | 17 | 2 3 3 3 2 2 1 1 | Caniço, Calheta, Machico, Porto Santo | IMG_8281, STK-calheta, IMG_5883, STK-porto-santo | the lead picks | scheduled 2026-12-16 13:00 (10 Dec, the lead's yes; hook test: contrarian) | |
| `espera-pelo-ultimo` | 16 | 2 2 3 3 2 2 1 1 | Caniço, Garajau, Ponta de São Lourenço | IMG_8281, IMG_2563, STK-ponta-de-sao-lourenco | the lead picks | scheduled 2026-12-17 13:00 (10 Dec, the lead's yes; hook test: open-loop) | |
| `580-metros` | 15 | 2 2 3 3 2 2 1 0 | Cabo Girão | STK-camara-de-lobos, IMG_6387 | the lead picks | scheduled 2026-12-18 13:00 (10 Dec, the lead's yes; hook test: number; A/B with por-baixo-do-cabo-girao) | |
| `flying-to-madeira` | 16 | 2 3 3 2 2 1 2 1 | São Jorge, Levada do Rei, Machico | STK-sao-jorge, IMG_2280, IMG_9813, APP:map | the lead picks | scheduled 2026-12-19 13:00 (10 Dec, the lead's yes; hook test: address) | |
| `where-the-sand-is` (grid carousel, English, N2) | 16 | 2 3 3 3 2 1 1 1 | Calheta, Machico, Prainha, Porto Santo, Praia Formosa | IMG_0134, STK-calheta-sand, IMG_5883, IMG_8485, IMG_0137, IMG_2532 | the lead picks | | **scheduled** grid 2026-12-19 19:00 (Business Suite, 10 Dec; moved from 22 Dec, off the Porto Santo Reel of 23 Dec) |
| `onde-ha-areia` (TikTok photo post, Portuguese, N2) | 16 | 2 3 3 3 2 1 1 1 | the same | the same | the lead picks | proposed 2026-12-24 13:00, by hand; slides on the P30 (Bruma carrosseis) 10 Dec (moved from 23 Dec: Calheta and Machico on TikTok 16 Dec) | |
| `fireworks-where-to-watch` (grid carousel, English, N5) | 15 | 2 2 3 3 2 1 1 1 | Funchal | IMG_7290-fireworks, IMG_8612, IMG_3092, IMG_4086 | the lead picks | | **scheduled** grid 2026-12-28 19:00 (Business Suite, 10 Dec); facts to confirm |
| `fogo-onde-ver` (TikTok photo post, Portuguese, N5) | 15 | 2 2 3 3 2 1 1 1 | Funchal | the same | the lead picks | proposed 2026-12-29 13:00, by hand; slides on the P30 (Bruma carrosseis) 10 Dec (moved from 28 Dec: Funchal on TikTok 21 Dec) | |
| `levada-what-to-bring` (grid carousel, English, N7) | 16 | 2 3 3 3 2 1 1 1 | Levada do Rei, Levada do Alecrim | IMG_2340, IMG_7668, IMG_7626, IMG_1635, IMG_7605, IMG_7637 | the lead picks | | **scheduled** grid 2027-01-05 19:00 (Business Suite, 10 Dec) |
| `levada-o-que-levar` (TikTok photo post, Portuguese, N7) | 16 | 2 3 3 3 2 1 1 1 | the same | the same | the lead picks | proposed 2027-01-04 13:00, by hand; slides on the P30 (Bruma carrosseis) 10 Dec | |
| `a-pe-e-outra-ilha` (N4) | 16 | 2 2 3 3 2 2 2 0 | Levada do Rei | IMG_2280, IMG_2340, IMG_7668, IMG_7605, APP:film | own sound (levada water) | **held**: fresh 0, IMG_2280 opens liga-o-som 15 Dec; needs a new levada walking clip | |
| `acima-das-nuvens` | 14 | 2 1 3 3 1 2 1 1 | Pico do Areeiro | IMG_0802, IMG_0766, IMG_2651, IMG_0794 | | **fails**: no reason to stay, silent, stills | |

## History (before the gate; the dates are not the plan)

| Video | Status |
| --- | --- |
| `trends/madeira-em-15-segundos.mp4` | posted 2 Dec 2026 |
| `trends/madeira-ou-acores.mp4` | ready week of 3 Dec, the lead posts from the phone with a sound (weeks/2026-12-03.md) |
| `reels/reel-4-how-many-have-you-been-to.mp4` | ready week of 3 Dec, the lead posts from the phone with a sound |
| `trends/red-flags.mp4` | ready week of 3 Dec, the lead posts from the phone with a sound (weeks/2026-12-03.md) |
| `trends/a-aterragem.mp4` | ready week of 3 Dec, the lead posts from the phone with a sound (weeks/2026-12-03.md) |
| `trends/vo-dia-1.mp4` | **held** 5 Dec: the voice videos are not good enough yet, off every schedule until improved |
| `trends/banana.mp4` | ready week of 3 Dec, the lead posts from the phone with a sound (weeks/2026-12-03.md) |
| `trends/qual-escolhes.mp4` | ready week of 3 Dec, the lead posts from the phone with a sound (weeks/2026-12-03.md) |
| `trends/vo-app-pt.mp4` | **held** 5 Dec: the voice videos are not good enough yet, off every schedule until improved |
| `trends/nao-e-a-irlanda.mp4` | ready 3 Dec, NEW, the lead posts it at once on TikTok and as an Instagram Reel (off the grid) |
| `trends/levada-ou-vereda.mp4` | ready 3 Dec, NEW, the lead posts it at once on TikTok and as an Instagram Reel (off the grid) |
| `trends/onde-vais-a-banhos.mp4` | ready 4 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Sat 5 Dec 13:00 |
| `trends/coisas-muito-madeira.mp4` | ready 4 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Sun 6 Dec 13:00 |
| `trends/da-nota-a-vista.mp4` | ready 4 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Mon 7 Dec 13:00 |
| `trends/flamingos.mp4` | ready 4 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Tue 8 Dec 13:00 |
| `trends/medo-de-alturas.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Tue 8 Dec 21:00 |
| `trends/ceus-da-madeira.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Fri 11 Dec 21:00 |
| `trends/comida-da-madeira.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Wed 9 Dec 13:00 |
| `trends/fanal-nevoeiro-ou-sol.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Thu 10 Dec 13:00 |
| `trends/levada-do-rei.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Fri 11 Dec 13:00 |
| `trends/cabo-girao.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Sat 12 Dec 13:00 |
| `trends/porto-da-cruz.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Sun 13 Dec 13:00 |
| `trends/faja-dos-padres.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Mon 14 Dec 13:00 |
| `trends/onde-e-isto-curral.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Tue 15 Dec 13:00 |
| `trends/costa-norte-de-carro.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Wed 16 Dec 13:00 |
| `trends/canico-a-qualquer-hora.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Thu 17 Dec 13:00 |
| `trends/acima-das-nuvens.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Fri 18 Dec 13:00 |
| `trends/costa-oeste.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Sat 19 Dec 13:00 |
| `trends/sao-jorge.mp4` | ready 5 Dec, NEW, the lead posts it on TikTok with a sound; Instagram scheduled Sun 20 Dec 13:00 |
| `trends/mapa-72-dias.mp4` | made 5 Dec, superseded by the trip Reels below; not for posting |
| `trends/mapa-3-dias.mp4` | ready 5 Dec, NEW, the map Reel for a 3 day trip; the lead posts it on TikTok with a sound (upload copy in tools/out/tiktok-upload); Instagram scheduled Mon 21 Dec 13:00 |
| `trends/mapa-2-dias.mp4` | ready 5 Dec, NEW, the map Reel for a 2 day trip; on TikTok not the day after the 3 day one, other formats between; Instagram scheduled Thu 24 Dec 13:00 |
| `trends/conduzir-na-madeira.mp4` | ready 5 Dec, NEW, redone the same evening in a relaxed boxed format (the serif cut was too serious); Instagram scheduled Tue 22 Dec 13:00 |
| `trends/inverno-na-madeira.mp4` | ready 5 Dec, NEW, quiet serif format: January photos dated by their own EXIF; Instagram scheduled Wed 23 Dec 13:00; best on TikTok before Christmas |
| `trends/levada-do-alecrim.mp4` | ready 5 Dec, NEW, serif, Rabaçal to the waterfall; Instagram scheduled Mon 21 Dec 21:00 |
| `trends/machico-de-cima-ou-de-baixo.mp4` | ready 5 Dec, NEW, split; Instagram scheduled Tue 22 Dec 21:00 |
| `trends/parque-tematico-santana.mp4` | ready 5 Dec, NEW, boxed; Instagram scheduled Wed 23 Dec 21:00 |
| `trends/bola-do-areeiro.mp4` | ready 5 Dec, NEW, boxed; Instagram scheduled Thu 24 Dec 21:00 |
| `trends/ponta-do-rosto-dois-dias.mp4` | ready 5 Dec, NEW, split; Instagram scheduled Fri 25 Dec 21:00 |
| `trends/um-dia-no-norte.mp4` | ready 5 Dec, NEW, serif; Instagram scheduled Sat 26 Dec 21:00 |
| `trends/praias-de-calhau.mp4` | ready 5 Dec, NEW, boxed; Instagram scheduled Sun 27 Dec 21:00 |
| `trends/ver-o-mar.mp4` | ready 5 Dec, NEW, serif; Instagram scheduled Mon 28 Dec 21:00 |
| `trends/levada-do-rei-agua-ou-vista.mp4` | ready 5 Dec, NEW, split; Instagram scheduled Tue 29 Dec 21:00 |
| `trends/um-dia-no-monte.mp4` | ready 5 Dec, NEW, boxed; Instagram scheduled Wed 30 Dec 21:00 |
| `trends/2026-mes-a-mes.mp4` | ready 5 Dec, NEW, serif; Instagram scheduled Thu 31 Dec 21:00 |
| `trends/em-2027-na-madeira.mp4` | ready 5 Dec, NEW, boxed; Instagram scheduled Fri 1 Jan 21:00 |
| `trends/serra-ou-mar.mp4` | ready 5 Dec, NEW, split; Instagram scheduled Sat 2 Jan 21:00 |
| `trends/domingo-em-porto-santo.mp4` | ready 5 Dec, NEW, serif; Instagram scheduled Sun 3 Jan 21:00 |
| `trends/fogo-de-ano-novo.mp4` | ready 6 Dec, NEW, boxed; for Instagram Mon 4 Jan 21:00, not yet scheduled (29 day limit) |
| `trends/aterrar-ou-ver-aterrar.mp4` | ready 6 Dec, NEW, split; for Instagram Tue 5 Jan 21:00, not yet scheduled (29 day limit) |
| `trends/navio-em-machico.mp4` | ready 6 Dec, NEW, boxed; for Instagram Wed 6 Jan 21:00, not yet scheduled (29 day limit) |
| `trends/agua-doce-ou-salgada.mp4` | ready 6 Dec, NEW, split; for Instagram Thu 7 Jan 21:00, not yet scheduled (29 day limit) |
| `trends/bruma-no-seixal.mp4` | ready 6 Dec, NEW, boxed; for Instagram Fri 8 Jan 21:00, not yet scheduled (29 day limit) |
| `trends/camara-de-lobos-ou-porto-moniz.mp4` | ready 6 Dec, NEW, split; for Instagram Sat 9 Jan 21:00, not yet scheduled (29 day limit) |
| `trends/domingo-no-curral.mp4` | ready 6 Dec, NEW, serif; for Instagram Sun 10 Jan 21:00, not yet scheduled (29 day limit) |
| `trends/notas-honestas.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/nao-e-o-japao.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/vo-5-erros.mp4` | **held** 5 Dec: the voice videos are not good enough yet, off every schedule until improved |
| `trends/nao-devia-partilhar.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/joias-escondidas.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/vo-app-en.mp4` | **held** 5 Dec: the voice videos are not good enough yet, off every schedule until improved |
| `trends/red-flags-2.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/notas-honestas-2.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/porto-santo-vs-algarve.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/vo-5-mistakes-en.mp4` | **held** 5 Dec: the voice videos are not good enough yet, off every schedule until improved |
| `trends/isto-e-bruma.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `reels/reel-1-how-much-have-you-seen.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/5-coisas-para-fazer.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/porto-santo.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/um-dia-no-funchal.mp4` | queued |
| `trends/ha-dias-de-bruma.mp4` | brand look (7 Dec), the first; for a day from Mon 18 Jan, not before. NEW, look before posting |
| `reels/reel-5-the-app-as-it-is.mp4` | ready week of 7 Dec (weeks/2026-12-07.md) |
| `trends/adivinha-onde.mp4` | ready 6 Dec, NEW look (quiz), the lead posts it on TikTok with a sound; Instagram 21:00 Mon 11 Jan, to schedule from 19 Dec |
| `trends/postais-da-madeira.mp4` | ready 6 Dec, NEW look (postcard), the lead posts it on TikTok with a sound; Instagram 21:00 Tue 12 Jan, to schedule from 19 Dec |
| `trends/madeira-em-cores.mp4` | ready 6 Dec, NEW look (big word), the lead posts it on TikTok with a sound; Instagram 21:00 Wed 13 Jan, to schedule from 19 Dec |
| `trends/carta-a-madeira.mp4` | ready 6 Dec, NEW look (letter), the lead posts it on TikTok with a sound; Instagram 21:00 Thu 14 Jan, to schedule from 19 Dec |
| `trends/nove-sitios.mp4` | ready 6 Dec, NEW look (grid), the lead posts it on TikTok with a sound; Instagram 21:00 Fri 15 Jan, to schedule from 19 Dec |
| `trends/bora-a-levada.mp4` | ready 6 Dec, NEW look (chat), the lead posts it on TikTok with a sound; Instagram 21:00 Sat 16 Jan, to schedule from 19 Dec |
| `trends/domingo-lento.mp4` | ready 6 Dec, NEW look (film), the lead posts it on TikTok with a sound; Instagram 21:00 Sun 17 Jan, to schedule from 19 Dec |
| `trends/porto-da-cruz-dia-de-mar.mp4` | ready 8 Dec; Instagram scheduled Fri 25 Dec 13:00 (the re-render with the sound bed since 8 Dec night; the old cut deleted); TikTok scheduled Fri 11 Dec 21:00 |
| `trends/por-baixo-do-cabo-girao.mp4` | ready 8 Dec; Instagram scheduled Sat 26 Dec 13:00 (the re-render with the sound bed since 8 Dec night; the old cut deleted); TikTok scheduled Wed 9 Dec 21:00 |
| `trends/quando-a-bruma-desce.mp4` | ready 8 Dec; Instagram scheduled Sun 27 Dec 13:00; TikTok scheduled Tue 15 Dec 21:00 |
| `trends/esta-praia-tem-teleferico.mp4` | ready 8 Dec; Instagram scheduled Mon 28 Dec 13:00; TikTok scheduled Sun 13 Dec 21:00 |
| `trends/a-oeste-onde-o-sol-se-poe.mp4` | ready 8 Dec; Instagram scheduled Tue 29 Dec 13:00 (the re-render with the sound bed since 8 Dec night; the old cut deleted); TikTok scheduled Thu 17 Dec 21:00 |

Statuses: *queued*, *ready week of D Mon* (put in a week sheet by the task), *posted D Mon*
(the lead, or the task when the lead says so), *dropped* (with a reason).
