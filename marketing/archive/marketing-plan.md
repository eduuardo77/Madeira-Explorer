# ⚠ HISTORY ONLY — ARCHIVE (banner added 11 Dec 2026)

**This file is superseded. Do not reuse any copy from it.** It is the August 2026
pre-launch plan and contains place/levada counts, privacy claims and listing text that
current rules ban. Order of authority: `BRAND.md` > `STRATEGY.md` > current plan >
`README.md` log. Current facts it does not reflect: no counts of places/levadas anywhere
(D-114; the live Play listing still shows 84/18 counts, removal pending Eduardo's
decision); Instagram business account lost its licensed music library in Dec 2026
(Sound Collection/original/ambient only on Instagram, never plan a licensed track there;
TikTok separate); Eduardo grew up in Lisbon and lives in Madeira since Oct 2025 (never
Madeiran/from Madeira); cadence max 1 post/day total, 2 to 4 strong pieces/week batched
in off blocks, no daily mandatory tasks; bio link direct to Google Play since 10 Dec 2026
(no tag, attribution trade-off, direct vs. `/get` decision pending); funnel baseline
10 Dec 2026: 3,044 profile visits, 37 bio link taps/30 days, 5 Play acquisitions/28 days
(bio taps ≠ redirect clicks); Reels 10 to 15 s, end card 1 to 1.5 s, CTA on screen,
product in first 2 s; caption line "Mapa grátis no Google Play, para Android. Link na
bio."; language follows the audience; frame-by-frame x/y badge/count check with contact
sheet review before delivery.

---

# Marketing — a free app, no budget, and one channel that matters

**Written 2026-08-17**, after D-072 settled the app as **free on Google Play**. That decision
changes marketing completely: there is now a single channel worth working, it is free, and it is
learnable — which is what the project lead asked for.

⚠ **Read `docs/archive/distribution-options.md` (OD-10) alongside this.** That document asks *which channels
exist*; this one is *what to actually do* on the one that is live.

---

## 0. A correction I have to make first, because the copy depends on it

⚠ **I twice told the project lead that a paid app would keep "zero outbound requests" literally
true. That was wrong**, and the repository already knew it. D-057 says so in its own text:

> *"the app makes no network requests at all, and that is no longer true: the map streams tiles."*

Since the app moved to Google's map, the phone fetches map tiles as you pan. **"Nothing leaves your
phone" has not been accurate since 2026-08-14.** The IAP argument in `monetization-options.md` still
holds in its narrow form — billing adds requests *on our account*, tied to a purchase — but the
absolute claim was already spent.

**The privacy policy is exact where I was sloppy, and its wording is what the marketing must use:**

> *"The app never sends your trip to us."*
> *"Google sees which part of the island you are looking at. The app never sends your trip to the map."*
> *"There is no account and no server."*

⚠ **Changed 2026-09-24 (T-216, review N6).** The policy used to say Google *"does not see your
trip"*, and this section quoted it. The app cannot promise that: on Android the position itself
comes from Google Play services. It can promise that **it** never sends the trip anywhere. And
*"your trip never leaves the phone"* was never the policy's wording: sharing and the walk report
(D-069) both let it leave when the user chooses.

⚠ **Never write "works offline" or "nothing leaves your phone" in the listing.** Both are false now.
What is true, and still worth saying loudly: **recording keeps working with no signal** — GPS needs
no network, so the trip is captured in a levada valley even when the map cannot draw.

---

## 1. The only channel: the Play listing

- **~65% of installs start with a search.** For a free app with no budget, ASO is not *a* channel,
  it is *the* channel.
- **Google Play indexes roughly 4,110 characters**: title 30, short description 80, full description
  4,000 — and unlike Apple, **the full description is indexed for keywords**.
- ⚠ **Stuffing is a suspension risk**, not merely bad taste: repetitive or irrelevant keyword use in
  the title or description can get an app removed.
- **Store listing experiments are free A/B testing** on real store traffic — icon, feature graphic,
  screenshots, short and full description, up to three variants against the current listing, and up
  to five localised experiments at once.

## 2. What NOT to compete on, and why it would actively hurt

WalkMe owns *levada*, *trails* and *hiking in Madeira*: fourteen years, 100,000+ installs, and the
top result for all of them. **Fighting that head-on is a losing keyword war.**

⚠ **And winning it would be worse than losing it.** Play's most heavily weighted negative signal is
**uninstall rate**. If this app ranks for *"levada navigation"* and a user arrives expecting turn-by-
turn directions, they find an app that **deliberately never navigates** (D-018, D-055) — and they
uninstall, which costs ranking on every other term too.

**So: rank honestly for what the app is.** The split that matters:

| | |
|---|---|
| **Keywords get you into the pool** | Destination terms — *Madeira*, *levada*, *walk*, *map*, *trip* |
| **Screenshots and the short description convert** | The trace filling in, the passport, the privacy |

The differentiator is **not** "trails". It is *a record of your own trip* and *nothing collected*.
That belongs in the pictures and the first line, not in a keyword list.

## 3. The name: ~~**Proa**~~ **Bruma**

⚠ **SUPERSEDED 2026-09-25 by D-092: the app is *Bruma*; the Play title is *Bruma: Madeira Walk
Tracker*.** This section and §4 still describe Proa and lead with "map", which the project lead has
ruled out: the app is about **where you have been, roads highlighted**. The copy is rewritten under
T-240. What follows is the 2026-08-17 reasoning, kept as history.

~~✅ **Decided 2026-08-17 (D-074): the app is *Proa*; the listing is *Proa - Madeira*.**~~

Brand plus keyword, so nothing is traded away: **Proa** carries the souvenir watermark — design brief
§7.2's primary distribution surface — and **Madeira** sits in the title where the search weight is.

The "could it carry a family later?" worry is answered twice: the brand survives a second island
(*Proa - Azores*), and the competitor already ships **separate listings per region** (*Walking in
Madeira*, *Portugal Trails*).

⚠ *Rasto* was rejected on meaning rather than availability — it reads as **tracking** in Portuguese,
which is what §7.2 bans on an app facing a manual background-location review. *Fanal* was rejected
because it is one of the curated 60. D-074 has the full screen.

## 4. The listing, drafted

⚠ **Superseded 2026-11-23: the text to paste is `store/listing/{en,pt,de}.txt`** (short, full,
What's new). The drafts below are history. What changed and why: *YOUR TRIP STAYS ON YOUR PHONE*
became *YOUR TRIPS ARE NEVER SENT TO US*, with the phone's own backup stated (the database is in
Android auto-backup on purpose, `plugins/withAndroidBackupRules.js`); *Removing the app deletes it
all too* went for the same reason; 80 places became 81 plus Porto Santo's 9 and its free stamp
(D-109); *you choose how often it records* went (no such setting); the save-a-copy file in
Settings is mentioned. German still unreviewed by a speaker.

### Title (30 max)

> **Bruma: Madeira Levadas & Roads** (30 characters) ✅ **set 2026-12-01 by the project lead (D-092, amended)**
>
> ~~**Bruma: Madeira Walk Tracker** (27), decided 2026-09-25 (D-092)~~
>
> ~~**Proa - Madeira** — 14 characters, decided 2026-08-17 (D-074)~~

⚠ **Superseded what this section first said.** It recommended keeping *"Madeira Explorer"* on ASO
grounds, without having read **design brief §7**, which had argued against that name since August.
D-074 is the synthesis: **brand plus keyword** — *Proa* for the souvenir watermark, *Madeira* for
the search box, and no *Explorer*, which §7.2 called generic.

⚠ **The title cannot be A/B tested** — Play's experiments cover the icon, feature graphic,
screenshots and both descriptions, but not the title. It had to be decided on principle.

### Short description (80 max) — the most weighted field after the title, and what shows in search

> **Every levada and road you travel in Madeira, highlighted. See where you've been.** (80 characters) ✅ **since 2026-12-01, to match the title's levadas (D-092 amended)**
>
> ~~Every road you walk or drive in Madeira, highlighted. See where you've been.~~ (76)
> ✅ **Chosen by the project lead, 2026-09-26** (candidate 1 of 4). It replaced D-092's first draft,
> *"Every road you walk or drive is highlighted, so you can see where you've been."*, which did not
> say Madeira.
>
> ~~Your map of Madeira fills in as you walk. Collect the island's 60 best places.~~ It led with
> "map" and with the stamps, and the project lead has put *where you have been* first.

### Full description — the first 167 characters carry the hook, before "Read more"

**Rewritten 2026-09-26 for D-092. ✅ Approved as is by the project lead the same day ("for now").** 2,300 characters
of 4,000, no dashes. Leads with *where you have been*, not "map"; the stamps come fifth; 80 places
with today's counts. Every claim checked against the privacy policy: no battery figure (D-041), the
map is not claimed offline (D-073). **"What Bruma is not"** is there for marketing plan §2: someone
who installs expecting directions uninstalls, and uninstalls cost ranking. The August draft is in
git history.

```
Bruma highlights every road and trail you travel in Madeira, so you always know where you've
been. Walk a levada or drive a mountain road: both show up.

YOUR ROADS, HIGHLIGHTED
Every road, path and levada you travel is drawn over the map as you go. After a few days you
can see at a glance which corners of the island you know, and which you have not seen yet.

RECORDS IN YOUR POCKET
Turn on automatic recording once and Bruma keeps recording while the app is closed. Prefer to
be in charge? Press the button to start and stop a walk yourself. It works fine if you only
allow location while the app is open. GPS is used only while recording, and you choose how
often it records.

NO SIGNAL, STILL RECORDING
Recording needs no mobile data. It carries on under the laurel forest and deep in the valleys,
and your trip appears on the map once you are back online. The map itself needs a connection
to load.

YOUR TRIP STAYS ON YOUR PHONE
There is no account, no sign-up and no server behind Bruma. Your trip is never sent to us, so
there is nothing of yours for us to see, sell or lose. No ads, and no analytics of our own.
The map underneath comes from Google, which sees which part of the island is on your screen and
how you move the map, never your trip.

80 PLACES WORTH GOING TO
19 viewpoints, 18 levadas, 19 villages, 8 beaches and 16 landmarks, chosen one at a time.
Reach one and you collect its stamp. Your passport shows what you have found and what is
still out there.

YOUR TRIP, DAY BY DAY
Open any trip to see each day's roads and stamps, watch the whole trip back as a timelapse,
and share a picture of it. Where you slept is found and removed first, every time, so your
address never goes with it.

FREE TO START
The highlighted roads and the recording are free forever, with no limit. Your first five
stamps are free, and your first levada is always free. One payment unlocks all of Madeira,
forever: every stamp, and a medal for each set you complete. No subscription.

DELETE IT ANYTIME
One button in Settings erases everything, at once. Removing the app deletes it all too.

WHAT BRUMA IS NOT
Bruma does not give directions or plan routes. It records where you have been and shows it
back to you. For turn-by-turn trail directions, use a hiking app alongside it.

In English, Portuguese and German. Made in Madeira.
```

⚠ **The FREE TO START paragraph is a compliance surface, not just copy** (kept word for word in the 2026-09-26 rewrite, bar "the highlighted roads" for "the map"). Google requires the free/paid
boundary to be stated accurately, and it must match what T-155 actually builds. If the numbers
change, this changes. *Redrafted 2026-09-25 for D-089 (5 + first levada). No price in the text (OQ-6): Play shows each
buyer the price in their own currency. "No subscription" without "ever": ruled out today, not
promised for all time. During the
founder window, the first 3 months after launch, a line may add that buyers also get a founder
stamp nobody can earn later; it comes out the day the window closes.*

### ⚠ Revised 2026-10-07 (T-269): the title approved, the descriptions pending the project lead

Three changes to the approved listing, in all three languages:

1. **The Portuguese now says *tu*,** as the app has since D-098; it was approved in the formal
   voice before that. The German keeps *Sie*, as the app does.
2. **The privacy paragraph no longer says "nothing measuring how you use the app".** Google's map
   component measures map use (panning and zooming), and the Data safety form now declares it under
   *Analytics* (T-268). Listing and form must not contradict each other. It says *"no analytics of
   our own"* and that Google sees how the map is moved. True under D-100 (no data collected by
   the developer); if that is ever reopened, this sentence changes with it.
3. **YOUR TRIP, AS A PICTURE became YOUR TRIP, DAY BY DAY:** the trips list, the day pages, the
   timelapse and the share of any trip (T-253, T-261, T-275).

**Portuguese title and short description in *tu*** (counted; Play's limits are 30 and 80):

| | Draft | Length |
|---|---|---|
| Title, ✅ **since 2026-12-01, to match the English (D-092 amended)** | **Bruma: Levadas e Estradas** | 25 |
| ~~Title, approved by the lead 2026-10-07~~ | ~~Bruma: Madeira por onde passei~~ (first person, as the app's own *"Apagar tudo o que registei"*) | 30 |
| Title, alternative | Bruma: a tua Madeira no mapa | 28 |
| Short, ✅ **since 2026-12-01** | **Cada levada e estrada que fazes na Madeira, destacada. Vê por onde andaste.** | 75 |
| ~~Short, before~~ | ~~Cada estrada que fazes a pé ou de carro na Madeira, destacada. Vê onde andaste.~~ | 79 |

Full descriptions after the revision: 2,335, 2,436, 2,744 characters (English, Portuguese, German), all
within 4,000. The founder line is still not added: the founder window does not exist yet.

### The Portuguese (Portugal) and German listings

**Translated 2026-09-26 from the approved English.** ✅ **Portuguese approved as is by the project lead the same day.** German Provisional. The project lead asked for
**European Portuguese**: *telemóvel*, *ecrã*, *definições*, *partilhar*, *registar*; formal address
without *você*, as the app itself writes. The words match the app's own: *carimbo*/*Stempel*,
*passaporte*/*Reisepass*, *passeio*/*Ausflug*, *registo automático*/*automatische Aufzeichnung*,
and the app is *o Bruma*, as in the privacy policy. ⚠ **Nobody on the project speaks German**
(`strings.ts` says the same of the app's `de`), so the German is unreviewed.

**The titles are adapted, not literal.** "Walk Tracker" has no natural short form in either
language, and a literal one read like a trail guide, the misreading the English was chosen to avoid.

| | Portuguese (Portugal) | German |
|---|---|---|
| **Title** (30) | **Bruma: Madeira, onde já esteve** (30). *"Madeira, where you have been"*; *já esteve* is the app's own word for a collected place. Literal fallback: *Bruma: Registo de passeios* (26), which drops Madeira | ✅ **Bruma: Madeira Levadas & Wege** (29), since 2026-12-01 to match the English (D-092 amended). Was *Bruma: Ihre Wege auf Madeira* (28) |
| **Short** (80) | **Cada estrada que faz a pé ou de carro na Madeira, destacada. Veja onde esteve.** (78) | ✅ **Jede Levada und Straße auf Madeira, markiert. Sehen Sie, wo Sie waren.** (70), since 2026-12-01. Was *Jede Straße auf Madeira, zu Fuß oder im Auto, markiert. Sehen Sie, wo Sie waren.* (80) |
| **Full** (4,000) | 2,371 characters, below | 2,632 characters, below |

The FREE TO START paragraph is the compliance surface in both: no price, "no subscription"
(*Sem subscrição*, *Kein Abo*) without "ever".

```
O Bruma destaca cada estrada e trilho que percorres na Madeira, para saberes sempre por onde já passaste. Faz uma levada ou sobe uma estrada de montanha de carro: tudo aparece.

AS TUAS ESTRADAS, DESTACADAS
Cada estrada, caminho e levada que percorres fica desenhado sobre o mapa, à medida que avanças. Ao fim de poucos dias vês de relance que cantos da ilha já conheces e quais ainda te faltam.

REGISTA NO TEU BOLSO
Liga o registo automático uma vez e o Bruma continua a registar com a aplicação fechada. Preferes decidir tu? Carrega no botão para começar e terminar um passeio. Também funciona se só permitires a localização com a aplicação aberta. O GPS só é usado enquanto regista, e escolhes com que frequência o faz.

SEM REDE, CONTINUA A REGISTAR
O registo não precisa de dados móveis. Continua debaixo da Laurissilva e no fundo dos vales, e a viagem aparece no mapa quando voltares a ter rede. O mapa, esse, precisa de ligação para carregar.

A TUA VIAGEM FICA NO TEU TELEMÓVEL
Não há conta, nem inscrição, nem servidor por trás do Bruma. A tua viagem nunca nos é enviada, por isso não temos nada teu para ver, vender ou perder. Sem anúncios, e sem estatísticas nossas. O mapa por baixo é da Google, que vê que parte da ilha está no teu ecrã e como mexes no mapa, nunca a tua viagem.

80 LUGARES QUE VALEM A VISITA
19 miradouros, 18 levadas, 19 aldeias, 8 praias e 16 monumentos, escolhidos um a um. Quando chegas a um, ganhas o seu carimbo. O passaporte mostra o que já encontraste e o que ainda falta.

A TUA VIAGEM, DIA A DIA
Abre qualquer viagem para ver as estradas e os carimbos de cada dia, revê-la inteira em timelapse e partilhar uma imagem dela. O sítio onde dormiste é encontrado e retirado primeiro, sempre, para que a tua morada nunca vá junto.

GRÁTIS PARA COMEÇAR
As estradas destacadas e o registo são grátis para sempre, sem limite. Os primeiros cinco carimbos são grátis, e a primeira levada é sempre grátis. Um único pagamento desbloqueia toda a Madeira, para sempre: todos os carimbos, e uma medalha por cada conjunto que completares. Sem subscrição.

APAGA QUANDO QUISERES
Um botão nas Definições apaga tudo, de imediato. Desinstalar a aplicação também apaga tudo.

O QUE O BRUMA NÃO É
O Bruma não dá indicações nem planeia percursos. Regista por onde passaste e mostra-to. Para indicações passo a passo nos trilhos, usa também uma aplicação de caminhadas.

Em português, inglês e alemão. Feito na Madeira.
```

```
Bruma markiert jede Straße und jeden Weg, den Sie auf Madeira zurücklegen, damit Sie immer wissen, wo Sie schon waren. Eine Levada zu Fuß oder eine Bergstraße mit dem Auto: beides erscheint.

IHRE WEGE, MARKIERT
Jede Straße, jeder Pfad und jede Levada, die Sie zurücklegen, wird unterwegs auf der Karte eingezeichnet. Nach ein paar Tagen sehen Sie auf einen Blick, welche Ecken der Insel Sie kennen und welche noch nicht.

ZEICHNET IN DER TASCHE AUF
Schalten Sie die automatische Aufzeichnung einmal ein, und Bruma zeichnet weiter auf, auch wenn die App geschlossen ist. Lieber selbst entscheiden? Starten und beenden Sie einen Ausflug per Knopfdruck. Es funktioniert auch, wenn Sie den Standort nur bei geöffneter App erlauben. GPS wird nur während der Aufzeichnung genutzt, und Sie wählen, wie oft aufgezeichnet wird.

KEIN EMPFANG, TROTZDEM AUFZEICHNUNG
Die Aufzeichnung braucht keine mobilen Daten. Sie läuft im Lorbeerwald und tief in den Tälern weiter, und Ihre Reise erscheint auf der Karte, sobald Sie wieder online sind. Die Karte selbst braucht zum Laden eine Verbindung.

IHRE REISE BLEIBT AUF IHREM HANDY
Kein Konto, keine Anmeldung und kein Server hinter Bruma. Ihre Reise wird nie an uns gesendet, also gibt es nichts von Ihnen, das wir sehen, verkaufen oder verlieren könnten. Keine Werbung und keine eigene Nutzungsanalyse. Die Karte darunter stammt von Google. Google sieht, welcher Teil der Insel auf Ihrem Bildschirm ist und wie Sie die Karte bewegen, aber nie Ihre Reise.

80 ORTE, DIE SICH LOHNEN
19 Aussichtspunkte, 18 Levadas, 19 Dörfer, 8 Strände und 16 Sehenswürdigkeiten, einzeln ausgewählt. Erreichen Sie einen Ort, erhalten Sie seinen Stempel. Ihr Reisepass zeigt, was Sie gefunden haben und was noch auf Sie wartet.

IHRE REISE, TAG FÜR TAG
Öffnen Sie eine Reise, um die Wege und Stempel jedes Tages zu sehen, die ganze Reise als Zeitraffer anzusehen und ein Bild davon zu teilen. Wo Sie übernachtet haben, wird vorher erkannt und entfernt, jedes Mal, damit Ihre Adresse nie mitgeht.

KOSTENLOS ZUM START
Die markierten Wege und die Aufzeichnung sind für immer kostenlos und unbegrenzt. Ihre ersten fünf Stempel sind kostenlos, und Ihre erste Levada ist immer kostenlos. Eine einmalige Zahlung schaltet ganz Madeira frei, für immer: jeden Stempel und eine Medaille für jedes Set, das Sie vervollständigen. Kein Abo.

JEDERZEIT LÖSCHEN
Ein Knopf in den Einstellungen löscht alles, sofort. Wenn Sie die App entfernen, wird ebenfalls alles gelöscht.

WAS BRUMA NICHT IST
Bruma gibt keine Wegbeschreibungen und plant keine Routen. Es zeichnet auf, wo Sie waren, und zeigt es Ihnen. Für eine Wegführung auf Wanderwegen nutzen Sie zusätzlich eine Wander-App.

Auf Englisch, Portugiesisch und Deutsch. Gemacht auf Madeira.
```

## 4b. The feature graphic and the store icon (T-269)

✅ **Replaced 2026-11-24: G2, the island as a light map, the name on its left.** B (below) read as
the icon again at banner size. G2: pale sea, the island in soft greens with a shadow, the south coast
drive lit in deep blue, levadas in green dashes, six places pinned, "Bruma" with MADEIRA under it,
which reads the same in every language. Drawn against D, E, F (dark) and G, H (light). Same files and
build as below; the text needs system fonts, so build on Windows.

Before that, **chosen 2026-10-07: B, the flag as drawn**, the icon at banner size: blue, gold and blue, the cross,
the island and its lit road, no text (nothing to translate). Drawn against A (the island on slate
with the name), C (the island's road network) and three quieter versions of B
(`tools/preview-feature-graphic.mjs`). The files Play takes are `store/feature-graphic.png` and
`store/icon-512.png`, written by `node tools/build-icon.mjs`.

## 5. Screenshots — where the converting happens

The first two are what appear in search results; most people never swipe.

| # | Shot | Why |
|---|---|---|
| **1** | **The map with the trace across Funchal** | This is the product. It is also the one image no competitor has |
| **2** | **The passport, part-filled** | The collection, and the reason to keep the app |
| 3 | A place card | Shows the curation is real |
| 4 | The souvenir card | The payoff, and the shareable |
| 5 | Settings / the privacy line | The differentiator, stated |

⚠ **Use real screenshots, not mockups.** The ones taken on 2026-08-17 (`tools/out/shots/`) are
already close: the decluttered light map with the blue trace reads well at thumbnail size, which is
the size that matters.

## 6. ⚠ The biggest free lever is blocked, and it is worth knowing now

**Madeira's visitors are Portuguese 20.3%, British 14.9%, German 14.8% of overnight stays.** Play
lets you localise the listing per language at no cost, and run five localised experiments at once.
Localising into **Portuguese and German** addresses ~35% of the market for the price of translation.

⚠ **But the app has no internationalisation at all** — no `i18n`, no `expo-localization`, every
string English. A German listing pointing at an English-only app produces exactly the mismatch that
causes an **uninstall**, which is the most heavily weighted negative ranking signal there is.

**So the sequence is: app localisation first, listing localisation second.** Portuguese especially —
an app made in Madeira that cannot speak Portuguese is a strange thing to hand a Portuguese visitor.
Filed as **T-160**.

## 7. The learning project: free A/B testing

The project lead named learning as the upside. **Store listing experiments are the right first
exercise**: real traffic, free, reversible, and they answer a question rather than a hunch.

Run them **one at a time**, in this order:

1. **Short description** — cheapest to change, high weight, three variants from §4.
2. **First screenshot** — trace-on-map versus passport. This is the real question: does the *map*
   or the *collection* sell the app? Nobody knows.
3. **Icon** — last, and only once there is enough traffic to read a result.

⚠ **Wait for enough installs to make a result mean anything.** With tens of installs a week, an
experiment is noise, and acting on noise is worse than not testing.

## 8. What to measure, all of it free

From Play Console, collecting nothing ourselves:

- **Store listing conversion rate** — impressions to installs. The number ASO moves.
- **Acquisition source** — organic search vs browse vs referral, so a partner link can be told apart.
- **D1 / D7 retention, and uninstall rate.**
- **Android Vitals per device model** — which doubles as the OEM-survival evidence T-053/T-054 need.

⚠ **Expect D30 retention to look terrible, and do not chase it.** The audience is a tourist who stays
a week and leaves. The retention curve is **holiday-shaped**; the store's metrics were designed for
apps used daily forever. Optimising against D30 here means optimising against holidays ending.

## 9. The channels, re-weighted now the app is free

| Channel | Change |
|---|---|
| **Partners** (hotels, quintas, rental cars) | ⚠ **Much easier than it was.** Recommending a *free* app costs a hotel nothing and risks no guest complaint. This was the hardest ask when the app was paid; it is now the easiest |
| **Store listing** | Promoted from formality to **primary channel** |
| **The souvenir share** | Works as designed — the still image is free and always will be (D-072) |
| **Press, forums, local blogs** | Cheap, learnable, and the honest angle is *"a Madeiran built a private one"* |
| **Use it yourself for one real trip** | ⚠ **Still first, and still not done.** OD-10's recommendation stands: nobody has completed a single trip with this app |

## 10. Sequence

1. **Record one real trip yourself.** Everything below is guesswork until then, and it is also how the
   screenshots stop being emulator shots of a replayed route.
2. **Ship the listing in English**, with the §4 copy and the §5 screenshots.
3. **Watch conversion, retention and Vitals for a few weeks.** Change nothing.
4. **Localise the app** (T-160), then the listing.
5. **Then experiments**, once traffic can carry them.
6. **Then partners**, with a tagged install link per partner so the channel is measurable.

## 11. What not to do

- **Do not buy ads.** No budget, and with no analytics the attribution would be guesswork anyway.
- **Do not claim offline or "nothing leaves your phone."** Both are false (§0), and a false privacy
  claim in a store listing is the one lie this project cannot survive.
- **Do not target navigation keywords.** The app deliberately does not navigate, and ranking for them
  buys uninstalls.
- **Do not launch before one real trip exists.** OD-10 §A, unchanged.
