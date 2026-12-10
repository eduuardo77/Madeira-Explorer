# The numbers loop: every week decided by the last one

The lead, 10 Dec 2026: *"I need the numbers to constantly improve."* No post can promise that.
What this loop can promise is that every slot is spent on the pattern with the best record, the
rest test one change at a time, and the week is judged against the weeks before it.

## What is measured, in order

1. **Held**: average watch time over length, both platforms; on TikTok also *watched to the end*.
   This is what the algorithms push on, and the only thing a post controls.
2. **Shares per 1,000 views**: shares reach people who do not follow us (*Praias*: 21 per 1,000).
3. **Follows per 1,000 views**, and link clicks: the step towards an install.

Views are not a target. They follow from 1 and 2.

## The file and the report

`posts.csv`, one row per post per platform, overwritten with each new reading. Columns:
`opener` is what the first second shows (`motion`: something moves in the footage; `still`: a
photo, a map or a title over a frame that does not change), judged by eye from frames at 0.1 s and
1 s. `hook` is what the words do: `moment`, `place`, `claim`, `surprise`, `useful`, `list`,
`question`, `pitch`. Report: `python tools/content-scoreboard.py`.

An automatic motion measure was tried on 10 Dec (frame difference in the first second) and
dropped: titles and fades swamped it, and the plane landing scored like a quiz over a still.

## The reading: Monday and Thursday

Posts older than 48 hours only; earlier numbers have not settled. TikTok Studio (*Publicações*,
then a post's *Análise* for watch time) and Business Suite (*Insights*, *Content*), read only.
Update `posts.csv`, run the report, write three lines at the end of this file: the best, the worst,
and what changes in the next unbooked slots.

## The rules

1. **Most slots go to what holds best.** A pattern is an opener with a hook. Seven of every ten
   new pieces use the best pattern with three or more posts behind it; until one has three, the
   best so far.
2. **Three test one change.** Change one thing against the best pattern (the opener, the hook, the
   length, the place) and label it in the row, so the next reading can tell what did it.
3. **Three posts below the account median and a pattern stops.** One bad post decides nothing.
4. **The week is judged on median held** against the four weeks before it. If it is not better,
   the next week's new pieces are all rule 1, no tests.
5. **The gate still applies** (`../content-audit-2026-12-08.md` §5). The numbers choose between
   pieces that pass it; they never let a piece under 15 through.

## What the first reading says (10 Dec, 19 posts)

- **Held, TikTok:** *A aterragem* 32% and 6% to the end, the only one opening on motion; every
  still sits between 12% and 28%. **Instagram:** short pieces score high on held only because
  they are short (*Flamingos*, 9 s, 44%) and Business Suite rounds watch time to whole seconds,
  so Instagram held is a rough guide; TikTok's is the better measure.
- **Questions lose on both** (median 17% TikTok, 33% Instagram, the lowest of any hook with more
  than one post).
- **The one motion opener is one post.** That is a direction, not a result.
- **TikTok search** brought 0.2% of views, but its top terms are *madeira landing*, *madeira
  airport*, *portugal madeira airport*: half the searches that found us were for the runway.

**10 to 18 Dec is already a test.** The nine booked TikTok posts split by opener: motion
(`esta-praia-tem-teleferico`, `em-santa-cruz-os-avioes`, `a-oeste-onde-o-sol-se-poe`,
`mapa-3-dias`), barely moving (`porto-da-cruz-dia-de-mar`, `quando-a-bruma-desce`) and still
(`levada-do-alecrim`, `fanal-em-dois-dias`, `isto-nao-e-o-japao`), all with a place hook. The
reading of Thu 17 Dec says whether motion holds better with everything else alike. If it does,
the still openers booked by the 14 and 22 Dec tasks (`almoco-em-porto-moniz`,
`parece-uma-cratera`, `casas-de-santana`, `o-carimbo-do-areeiro`) give way to motion pieces.

## Readings

| Date | Best | Worst | Next slots change |
| --- | --- | --- | --- |
| 10 Dec | *A aterragem* (TikTok 32% held, 6% to the end) | *Levada ou vereda?* (14%), the app pitch (12%) | No questions; the airport theme first; the 10 to 18 Dec split read on 17 Dec |
| 10 Dec | | | Instagram: the empty days filled only where a piece moves in its first second and scores 16+: Santa Cruz planes 17 Dec, Porto Santo 23 Dec, fireworks 30 Dec. Seven days left empty |
