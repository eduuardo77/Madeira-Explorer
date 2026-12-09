# Downloads plan, 9 Dec 2026

The lead, 9 Dec: *"We've only had 5 downloads. That's unacceptable. We need downloads."*
This file is the answer: what the numbers say, where the installs are lost, and what to do, in
order of installs per hour. Copy to send is in §5, ready to paste. Follows `BRAND.md` (no dashes,
no counts, no battery, *download* never alone).

## 1. The numbers, read today (9 Dec), last 28 to 30 days

| Where | Number | Source |
| --- | --- | --- |
| Instagram reach | 2.9K accounts | Business Suite, Insights |
| Instagram views | 9.4K | same |
| **Instagram profile visits** | **about 3,000** | same, Results |
| **Instagram link clicks** | **1** | same, Results |
| Instagram follows | 610 (13 unfollows) | same |
| Instagram following | **1,295** (README said 621 on 8 Dec) | the profile |
| TikTok followers | 10 | the lead |
| Play listing impressions | 631 | Play Console, Grow users |
| **Play listing visitors** | **21** (down 46% on the month before) | Play Console, Store listings |
| Install clicks from those visitors | 5, so **24%** convert | same |
| Installs from Play's own Explore | +2 in 90 days | same |

**bruma.lol, read in Vercel Analytics on 9 Dec (last 30 days):** 198 visitors, 136 of them on
the home page, bounce 75%. Referrers: Instagram 39, Facebook 14 (someone shared it), Google
Play's own reviewers 2, search 2. Countries: USA 63% (mostly crawlers and Play review: Linux
is 26% of devices), Portugal 23%. **Phones split evenly: iOS 22%, Android 22%.** So about half
of the real people who come from Instagram are on an iPhone and cannot install at all. That is
the biggest cap on installs and no post fixes it; what posts can do is say *Android* plainly so
iPhone users are not sent on a trip that ends at "not available".

**The captions never say where to get it.** The brand Reels' captions ask for the install
(*Instala o Bruma antes de voares*, *Começa a tua linha*) but none says *Google Play*,
*Android* or *link na bio*. Someone persuaded by a Reel has to work out the rest alone.
Fix: every caption ends with one line, *Grátis no Google Play, para Android. Link na bio.* /
*Free on Google Play, Android. Link in bio.* Instagram's scheduled posts can be edited in
Business Suite (with the lead's yes); TikTok's scheduled ones cannot.
**Tried 9 Dec, the lead's yes:** Business Suite will not save a caption change on a scheduled
Reel ("We're having trouble processing your reel. Please try again later.", twice, on the
11 Dec Levada do Alecrim). Nothing changed; all 11 scheduled Reels intact. A published post's
caption can be edited, so the line goes in right after each one goes out (13:00 on 11, 13, 14,
15, 19, 21, 25, 26, 28, 29 and 31 Dec); the two map Reels (21 and 31 Dec) already say Google
Play and need only *para Android. Link na bio.*

## 2. Where the installs are lost

**The store is not the problem.** 24% of the people who open the Play page install. That is a
normal rate for a new app. The problem is that **only 21 people opened it in a month.**

**Instagram sends almost nobody.** Three thousand profile visits, one link click. Three reasons,
in order of size:

1. **The followers are follow backs, not an audience.** 610 follows from 2.9K reach is a ratio no
   content earns; it is the 1,295 accounts the profile follows following back. They visit the
   profile to see who followed them, then leave. They did not come for a Madeira app, and most are
   not about to visit Madeira or do not carry an Android. **More follow for follow makes the number
   bigger and the funnel worse**: those followers do not watch, so Instagram shows the next Reel to
   fewer people.
2. **The profile does not say "app" where anyone looks.** The install line is cut at
   *"Grátis no... mais"*, the link reads *bruma.lol* (a website, one more step), and the avatar is
   a flag, which reads as a regional page. Six grid posts, mostly scenery. Someone landing there
   sees a Madeira photo account.
3. **The content sells Madeira, not the app.** The audit planned 35% discovery and 10% conversion.
   Discovery brings views; it does not bring installs unless every piece makes the app the obvious
   next step. Nothing has asked for the install in a way that can be acted on in one tap.

**And the channels where people actually decide have not been used.** Every row in README's
*Open* table that reaches visitors at the moment they plan or arrive (Facebook groups, r/madeira,
partners, press) is still open. Those are the ones that convert, because the person reading is
about to go or is on the island now, and December to March is the high season for northern
European visitors.

**A cap to keep in mind:** Bruma is Android only. Every channel loses its iPhone share. That is
not fixable in marketing; it is why every link goes through `bruma.lol/get` (it tells iPhone users
honestly) and why the targeting below prefers Android audiences.

## 3. What to do, in order

Each line: who, how long, why it is in this place.

### This week (9 to 15 Dec)

1. **Fix the profile.** **Revised 9 Dec, the lead:** the bio has an emoji per line for colour (map, pointing hand, leaf) and **the link is back to plain `bruma.lol`**: the tagged link was long and opened an almost blank page that needed a second tap to reach Play. Instagram installs are therefore not counted apart; `bruma.lol/get` no longer shows a page on Android: since 9 Dec the server redirects it straight to Play with the partner tag (`site/vercel.json`), tested live for Chrome, Instagram's browser, iPhone and desktop. The TikTok rename is locked until after 9 Dec. **First done 9 Dec by Claude, at the lead's yes:** the Instagram bio and link (set in Business Suite, since Instagram's web locks the link field) and the TikTok bio, all live and checked. TikTok has no website field below 1,000 followers on a personal account, so its bio names Google Play instead of an arrow. The TikTok name can change again from today (to *Bruma: Madeira Levadas & Roads*); not done, the lead's call. Original wording: Bio and link from §5.1 on Instagram
   and TikTok. The link becomes `bruma.lol/get?p=ig-bio&m=social&c=organic`: Android goes straight
   to Play, and every install from it is counted by source (the page now carries the source,
   medium and campaign; `site/get.html`).
2. **Stop following to be followed** (lead; ongoing). Unfollow down to under 300, about 100 a day
   so Instagram does not lock the account. Follow only Madeira accounts worth reading.
3. **Pin three posts** (lead or Claude; 10 min): the clearest *how it works* (the line drawing on
   the map, `instagram/` app posts), a stamp post, and the next *install before you fly* piece.
   Someone landing on the profile must see the app in the first row.
4. **A Story with a link sticker every day** (lead; 2 min a day). The bio link is one extra tap;
   a sticker is one tap. Last week had 28 Stories and, as far as the 1 link click says, no sticker
   that anyone used. Sticker link: `bruma.lol/get?p=ig-story&m=social&c=organic`.
5. **"Comenta MAPA" answered by hand** (lead; 5 min a day). Every Reel caption ends with it; the
   lead sends the link by DM within the hour. At this size no tool is needed, and a DM link is the
   shortest path there is. (ManyChat can automate it later; it needs an account, the lead's call.)
6. **Instagram DMs, not Facebook or Reddit** (lead; 30 min, then 10 a day). The lead has
   neither Facebook nor Reddit (9 Dec), so the trip planners are reached on Instagram itself:
   a DM to the Madeira accounts that visitors already follow, asking them to try the app and, if
   they like it, share it in a Story or make a Collab post. §5.2 has the message and
   `partners/targets.md` the accounts. Ten a day, each written to that person (one line about
   something they posted), never pasted in bulk: Instagram limits accounts that send the same DM
   to strangers.
7. **Your own people** (lead; 20 min). §5.3 to WhatsApp contacts with an Android: install it,
   leave an honest review if they use it, and pass it to one person visiting Madeira. Reviews also
   lift the Play page, which has none.

### Next two weeks (to 23 Dec)

8. **Partners on the island** (lead walks in, Claude makes the cards; a morning). The people who
   meet visitors on day one: guesthouses and Alojamento Local hosts, car rental desks, levada and
   jeep tour operators, surf and outdoor shops, cafés at trailheads (Ribeiro Frio, Rabaçal,
   Pico do Arieiro road). The A6 cards with a QR (`partners/`) exist; they need real names. The
   lead names ten in `partners/partners.json` (one tag each), Claude renders, the lead prints and
   walks in with §5.4. Each partner's installs show separately in Play Console.
9. **Local press** (lead sends; Claude drafted). The release is written; fill its three
   placeholders and send §5.5 to the Madeira outlets (Diário de Notícias da Madeira, JM Madeira,
   Funchal Notícias, RTP Madeira). *An app made in Madeira that draws your island* is a local
   story; one article reaches more Android owners in Madeira than a month of Reels.
10. ~~A paid test~~ **No money on ads or marketing at all** (the lead, 9 Dec). Every channel in
    this plan is free; keep it that way unless the lead says otherwise.
11. **Content changes** (Claude, a `BRAND.md` change the lead approves). Keep the beauty, but
    every Reel's last three seconds show the app on a phone and one action (*Comenta MAPA*, or the
    link). Conversion pieces from 10% to 25% while the account is this young, the *install before
    you fly* angle for visitors in English, the *how much of your own island have you seen* angle
    for locals in Portuguese.

### Growth that does not need posting

12. **Every shared trip should carry the way to get Bruma.** The trip picture and video people
    share are the best adverts the app has: a real person's real map. If the share sheet's text
    carried `bruma.lol/get?p=share&m=app`, each share would
    become a link. That is app work, a Play release, offered as its own task.

## 7. Free search traffic (built 9 Dec)

**The levada pages.** `bruma.lol/levadas`, `/levadas-pt`, `/levadas-de`: every levada in the
passport with its route number, distance, time and difficulty, an island map with them drawn in
the brand orange, and the Play button twice. Generated from `content/` by
`tools/build-site-levadas.mjs` (run by `build-site.mjs`), so they change when the passport does
and never claim a levada it lacks; no counts. Plus `sitemap.xml` and `robots.txt`. Search
engines take weeks to rank a new page; this is the one channel that keeps working with nobody
posting. **To speed it up (lead, 10 min, free):** add bruma.lol to Google Search Console and
submit the sitemap; it needs a DNS record at the registrar.

**Play listing, for search inside the store** (lead pastes in Play Console, or Claude with a yes).
Play search weighs the title and short description most. The title is right. The short
description has no *map*, *walk* or *hiking*, which are what people type:

| | Now | Proposed (80 max) |
| --- | --- | --- |
| EN | Every levada and road you travel in Madeira, highlighted. See where you've been. | Your Madeira trip on one map: every levada walk and road drive, drawn as you go. |
| PT | (see `store/listing/pt.txt`) | A tua viagem na Madeira num mapa: cada levada e estrada, desenhada onde vais. |
| DE | (see `store/listing/de.txt`) | Ihre Madeira Reise auf einer Karte: jede Levada und Straße, die Sie gehen. |

### 7.1 Four more store languages, and a claim that stopped being true (9 Dec)

**Sent 9 Dec, with the lead's yes.** All of it went into Play the same day, as one review with the short descriptions (Play restarted that review to fold them together). The new listings use the phone screenshots of the default language.

`store/listing/` had English, Portuguese and German. France, Poland, the Netherlands and Spain
send many of Madeira's visitors, and Play search matches a listing in the searcher's own
language, so `fr.txt`, `es.txt`, `nl.txt` and `pl.txt` are drafted from the English one. Each
says plainly that **the app itself is in English, Portuguese and German**, and names the button
as the user will see it (*Share*). All within Play's limits (30, 80, 4000).

Found on the way: all three live listings said **"no server behind Bruma"**, which stopped being
true with the trip totals a user may choose to send (T-358, the privacy policy's sharing
section). Rewritten in EN, PT and DE to match the policy: the route stays on the phone; at the
end of a trip Bruma may ask to send a few numbers, never the route, only on *Share*.

Goes into Play with the short descriptions, once version 19 is approved.

## 8. Multipliers: one yes that reaches many visitors (9 Dec)

Free, and each reply is worth more than a hundred posts, because these people already talk to
visitors every day. Nothing here is sent; the lead sends from their own email.

| Who | Address | Why |
| --- | --- | --- |
| Visit Madeira (Direção Regional de Turismo) | info.srtac@madeira.gov.pt | the official tourism site and account; a mention, a blog line or a reshare reaches every planner |
| Startup Madeira | info@startupmadeira.eu | the island's incubator; they promote local startups in their news and network |
| Property managers of Alojamento Local (for example GuestReady, which manages in Madeira) | the lead to find | one manager sends welcome messages to the guests of dozens of houses |
| Hosts the lead knows | WhatsApp | §8.3 is the snippet for their welcome message |

### 8.1 Visit Madeira (Portuguese)

Subject: **Bruma, uma app feita na Madeira para quem visita a ilha**

```
Bom dia,

Chamo-me [nome] e sou madeirense. Lancei em novembro o Bruma, uma app gratuita para Android
que grava sozinha cada estrada e levada que o visitante percorre e desenha-as no seu mapa,
com um carimbo para cada miradouro, levada, vila e praia que vale a pena, e um passaporte
próprio para o Porto Santo. Não pede conta nem tem publicidade, e a viagem nunca nos é enviada.

Escrevo para perguntar se faria sentido o Visit Madeira dar a conhecer a app aos visitantes,
numa publicação, numa Story ou no blog. Terei todo o gosto em mostrá-la a funcionar.

https://bruma.lol
Com os melhores cumprimentos,
[nome]
```

### 8.2 Startup Madeira (Portuguese)

Subject: **Bruma: app madeirense para visitantes, lançada no Google Play**

```
Olá,

Sou [nome], madeirense, e lancei sozinho o Bruma, uma app para Android que desenha no mapa
de cada visitante as estradas e levadas por onde passa, com um passaporte de carimbos da
Madeira e do Porto Santo. Está no Google Play desde 23 de novembro.

Gostava de saber se a Startup Madeira dá a conhecer projetos locais como este, nas notícias
ou nas redes, e se há algum programa ou contacto que me recomendem nesta fase.

https://bruma.lol
Obrigado,
[nome]
```

### 8.4 For hosts: the guest sheet (made 9 Dec)

`partners/host-sheet.pdf` (A4, for the house guide or the fridge) and `partners/host-sheet.png`
(1080 x 1350, to send guests on WhatsApp or add to a digital guide), from
`python tools/render-host-sheet.py`. Three languages, a photo of Pico do Areeiro, and a QR to
`bruma.lol/get?p=host`, so installs through hosts show apart in Play Console as "host". Free
to the lead: the host prints it, or sends the picture.

### 8.3 For hosts: a paragraph for their welcome message or house guide

The host pastes it; the link is plain, as the lead prefers.

```
PT: Dica para a estadia: o Bruma é uma app gratuita para Android, feita na Madeira, que
desenha no teu mapa cada estrada e levada por onde passas e dá um carimbo em cada sítio que
vale a pena. No fim levas a viagem toda num mapa. https://bruma.lol

EN: A tip for your stay: Bruma is a free Android app made here in Madeira. It draws every road
and levada you take onto your own map, with a stamp for each place worth going to, so you
leave with the whole trip on one map. https://bruma.lol

DE: Ein Tipp für Ihren Aufenthalt: Bruma ist eine kostenlose Android App aus Madeira. Sie
zeichnet jede Straße und Levada, die Sie fahren oder gehen, auf Ihre eigene Karte, mit einem
Stempel für jeden sehenswerten Ort. https://bruma.lol
```

## 4. How we will know

Every Monday, in `trends/weekly.md`'s read: Play listing visitors, installs, and installs by
source (Play Console, *Acquisition*, by UTM source: each partner's tag from `bruma.lol/get?p=`). Instagram link clicks and Story sticker taps from
Business Suite. Followers last.

Baseline: 21 visitors and 5 installs in 28 days. The measure is that each week beats the one
before (`BRAND.md` §3). A target for 31 Jan is the lead's to set once two weeks of tagged numbers
exist.

## 5. Copy, ready to paste

Every link goes through `bruma.lol/get`, each with its own `p=` so its installs can be told apart.

### 5.1 Profiles

**Instagram bio** (three lines; the second line is the one the old bio lost to *mais*):

```
Cada caminho que fazes, no teu mapa.
App grátis para Android, no Google Play ↓
Every road you take, on your map.
```

Link: `https://bruma.lol/get?p=ig-bio&m=social&c=organic`, link title *Bruma no Google Play*.

**TikTok bio** (80 max):

```
Cada caminho que fazes, no teu mapa. App Android grátis ↓
```

As set on 9 Dec, with no link field: `Cada caminho que fazes, no teu mapa. App grátis no Google Play (Android).` Link once the field appears: `https://bruma.lol/get?p=tiktok&m=social&c=organic`

**Story link sticker text:** *Bruma no Google Play*.

### 5.2 Instagram DM to a Madeira account (Portuguese or English to match theirs)

Start with one line about a post of theirs, written by hand. Then:

```
Olá! Sou madeirense e lancei há pouco o Bruma, uma app para Android que desenha no teu mapa
cada estrada e levada por onde passas, e dá um carimbo em cada sítio que vale a pena. Sem
conta, sem anúncios.

Achei que tinha a ver com o que publicas. Se quiseres experimentar numa próxima saída, diz-me
o que achas, sinceramente. Se gostares, uma Story ou uma publicação Collab ajudava imenso uma
app feita cá. https://bruma.lol
```

```
Hi! I'm from Madeira and just launched Bruma, an Android app that draws every road and levada
you take onto your own map, with a stamp for each place worth going to. No account, no ads.

It felt close to what you post. If you'd like to try it on your next walk, I'd value your honest
opinion. And if you like it, a Story or a Collab post would mean a lot to an app made here.
https://bruma.lol
```

### 5.3 WhatsApp, to people the lead knows

```
Olá! Lancei a app que andei a fazer este ano: o Bruma. Desenha no teu mapa cada estrada e
levada por onde passas na Madeira, sozinho. É grátis no Google Play (só Android por agora):
https://bruma.lol/get?p=whatsapp&m=social&c=friends

Três favores, se puderes: experimenta numa voltinha, deixa uma avaliação sincera se gostares,
e passa a quem vem visitar a Madeira. Obrigado!
```

### 5.4 Partners, walking in (Portuguese; the card does the rest)

```
Bom dia. Sou de cá e fiz uma app para quem visita a ilha: desenha no mapa cada estrada e levada
por onde a pessoa passa e dá um carimbo em cada sítio que vale a pena. É grátis, sem conta,
sem publicidade.

Trouxe uns cartões com o código. Posso deixar alguns no balcão? Os vossos clientes levam um
mapa da viagem para casa, e no cartão aparece o nome da casa. Não custa nada nem pede nada.
```

### 5.5 Press email (Portuguese; attach the release from the Claude Doc and the lead's photo)

Subject: **Madeirense lança app que desenha no mapa cada levada e estrada da ilha**

```
Bom dia,

Chamo-me [nome] e sou de [freguesia]. Lancei em novembro o Bruma, uma app para Android feita
na Madeira: grava sozinha cada estrada e levada que a pessoa percorre e desenha-as no seu mapa,
com um carimbo para cada sítio da ilha que vale a pena, e um passaporte próprio para o Porto
Santo.

Envio em anexo o comunicado, uma ficha técnica e fotografias. Terei todo o gosto em mostrar a
app a funcionar numa levada ou dar uma entrevista.

Com os melhores cumprimentos,
[nome]
[telefone]
https://bruma.lol
```

### 5.6 Where to send the press email (found 9 Dec)

| Outlet | Address | Notes |
| --- | --- | --- |
| Diário de Notícias da Madeira | secretariado@dnoticias.pt | the newsroom's own address is hidden on their page; phone 291 202 300 |
| JM Madeira | secjm@jm-madeira.pt | from the site's footer |
| Funchal Notícias | redacao@funchalnoticias.net | also funchalnoticias@gmail.com |
| RTP Madeira (TV, radio, site) | agenda.informacao@rtp.pt | RTP's news desk, national; say *RTP Madeira* in the subject. Funchal line 291 709 100 |
| Times of Madeira (English, expats and visitors) | a DM on Instagram | its page gives no address, only social |

One email each, not one with everyone in copy. Send on a weekday morning.

## 6. What this plan does not do

- No bought followers, no follow for follow, no giveaways for follows: they make the follower
  number bigger and the installs no better, which is exactly what happened.
- No claim the app has not earned: no ratings, no counts, no battery, no *works offline*.
- Nothing is posted, sent, paid or changed on an account without the lead's yes in the session.
