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
6. **Post in the places people plan the trip** (lead posts, Claude drafted; 1 hour once).
   §5.2 to §5.4: r/madeira, two or three Facebook groups (search *Madeira levadas*, *Madeira
   travel tips*, *Madeira expats*, *Madeira walks*; read each group's rules, pick the ones with
   posts this week and no ban on apps). One post each, as the maker, asking for feedback. Then
   answer questions there for real, every few days.
7. **Your own people** (lead; 20 min). §5.5 to WhatsApp contacts with an Android: install it,
   leave an honest review if they use it, and pass it to one person visiting Madeira. Reviews also
   lift the Play page, which has none.

### Next two weeks (to 23 Dec)

8. **Partners on the island** (lead walks in, Claude makes the cards; a morning). The people who
   meet visitors on day one: guesthouses and Alojamento Local hosts, car rental desks, levada and
   jeep tour operators, surf and outdoor shops, cafés at trailheads (Ribeiro Frio, Rabaçal,
   Pico do Arieiro road). The A6 cards with a QR (`partners/`) exist; they need real names. The
   lead names ten in `partners/partners.json` (one tag each), Claude renders, the lead prints and
   walks in with §5.6. Each partner's installs show separately in Play Console.
9. **Local press** (lead sends; Claude drafted). The release is written; fill its three
   placeholders and send §5.7 to the Madeira outlets (Diário de Notícias da Madeira, JM Madeira,
   Funchal Notícias, RTP Madeira). *An app made in Madeira that draws your island* is a local
   story; one article reaches more Android owners in Madeira than a month of Reels.
10. **A paid test, small and measured** (the lead decides the money). An app campaign on Google
    Ads (linked from Play Console) serves only Android for an Android app, which removes the iPhone
    waste. Proposal: €5 a day for 14 days (€70), locations Portugal, UK, Germany, Netherlands,
    Poland, plus *people interested in Madeira*; English, Portuguese, German. Stop rule decided
    now, not after: after 7 days, if the cost per install is over €2, stop and keep the money for
    partners. Meta's app install ads are the second choice (they can target Android and *interest
    in Madeira*, but cost more per install for unknown apps). **No figure for what it will cost per
    install is promised here; seven days will measure it.**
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

## 4. How we will know

Every Monday, in `trends/weekly.md`'s read: Play listing visitors, installs, and installs by
source (Play Console, *Acquisition*, by UTM source: `ig-bio`, `ig-story`, `tiktok`, `reddit`,
`fb-<group>`, each partner's tag, `share`). Instagram link clicks and Story sticker taps from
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

### 5.2 r/madeira (English; flair *Discussion* or whatever the sub uses for this)

Title: **I live in Madeira and made an app that draws every road and levada you take onto your own map**

```
Hi all. I'm from Madeira and I've spent this year building Bruma, a small Android app.

You leave it running (or press record), and every road you drive and every levada you walk
gets drawn onto your own map. After a week you can see at a glance which corners of the
island you know and which you've never been to. Reach one of the places in its passport
(viewpoints, levadas, villages, beaches) and you get a stamp for it.

A few honest notes, because this sub knows the island better than I do:
- It does not give directions or plan hikes. It only remembers where you've been.
- Recording keeps working with no signal, so the laurel forest is fine. The map itself
  needs a connection to load.
- No account and no ads. Your trips are never sent to me.
- The map and recording are free with no limit. Your first levada stamp is free; one
  payment unlocks the rest of the stamps.
- Android only for now. I'd rather say that than pretend.

I'd love feedback from people who walk here, especially which places you think deserve a
stamp and aren't in it.

https://bruma.lol/get?p=reddit&m=social&c=organic
```

### 5.3 Facebook group, English

```
Hi everyone. I'm Madeiran and I made a small Android app for walking and driving here, and I'd
value this group's opinion.

It's called Bruma. Every road you drive and every levada you walk gets drawn onto your own map,
and you collect a stamp at each viewpoint, levada and village worth going to. At the end of a
holiday you have the whole trip on one map.

It doesn't navigate or plan routes, it just remembers where you went. Recording works with no
signal. No account, no ads. Free to start, Android only for now.

If you're coming over this winter, install it before you fly and tell me what you think:
https://bruma.lol/get?p=fb-GROUPNAME&m=social&c=organic
```

Replace `GROUPNAME` with a short tag per group (`fb-levadas`, `fb-expats`...), so each group's
installs show apart.

### 5.4 Grupo de Facebook, português

```
Olá a todos. Sou madeirense e fiz uma app para Android para quem anda pela ilha, e gostava da
opinião deste grupo.

Chama-se Bruma. Cada estrada que fazes de carro e cada levada que percorres fica desenhada no
teu mapa, e ganhas um carimbo em cada miradouro, levada e freguesia que vale a pena. Ao fim de
umas semanas vês de uma vez que cantos da ilha conheces e quais nunca viste.

Não dá direções nem planeia percursos, só se lembra por onde andaste. Grava sem rede. Sem
conta, sem anúncios. Grátis para começar, só Android por agora.

Quanto da tua própria ilha é que já viste? https://bruma.lol/get?p=fb-GROUPNAME&m=social&c=organic
```

### 5.5 WhatsApp, to people the lead knows

```
Olá! Lancei a app que andei a fazer este ano: o Bruma. Desenha no teu mapa cada estrada e
levada por onde passas na Madeira, sozinho. É grátis no Google Play (só Android por agora):
https://bruma.lol/get?p=whatsapp&m=social&c=friends

Três favores, se puderes: experimenta numa voltinha, deixa uma avaliação sincera se gostares,
e passa a quem vem visitar a Madeira. Obrigado!
```

### 5.6 Partners, walking in (Portuguese; the card does the rest)

```
Bom dia. Sou de cá e fiz uma app para quem visita a ilha: desenha no mapa cada estrada e levada
por onde a pessoa passa e dá um carimbo em cada sítio que vale a pena. É grátis, sem conta,
sem publicidade.

Trouxe uns cartões com o código. Posso deixar alguns no balcão? Os vossos clientes levam um
mapa da viagem para casa, e no cartão aparece o nome da casa. Não custa nada nem pede nada.
```

### 5.7 Press email (Portuguese; attach the release from the Claude Doc and the lead's photo)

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

## 6. What this plan does not do

- No bought followers, no follow for follow, no giveaways for follows: they make the follower
  number bigger and the installs no better, which is exactly what happened.
- No claim the app has not earned: no ratings, no counts, no battery, no *works offline*.
- Nothing is posted, sent, paid or changed on an account without the lead's yes in the session.
