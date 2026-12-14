# The numbers loop: every week decided by the last one

The lead, 10 Dec 2026: *"I need the numbers to constantly improve."* No post can promise that.
What this loop can promise is that every slot is spent on the pattern with the best record, the
rest test one change at a time, and the week is judged against the weeks before it.

## What is measured, in order

**The week is judged on installs and bio link taps** (`weekly.csv`, `../BRAND.md` §3). Bio link
taps are Instagram's count of taps on the bio link (37 in the 30 days to 10 Dec 2026); Business
Suite "link clicks" is a different, smaller metric and is not comparable (note of 11 Dec 2026).
The `weekly.csv` column `ig_link_clicks` still has its old name: its 2026-11-30 row (1) is the
old metric. The post
numbers below explain the week; they are not its goal. **Each post is judged on its own pillar's
number** (`../STRATEGY.md` §4): a useful carousel on shares and saves, a Reel of the line on
follows, discovery on held.

1. **Held**: average watch time over length, both platforms; on TikTok also *watched to the end*.
   This is what the algorithms push on, and the only thing a post controls.
2. **Shares per 1,000 views**: shares reach people who do not follow us (*Praias*: 21 per 1,000).
3. **Follows per 1,000 views**, and bio link taps: the step towards an install.

Views are not a target. They follow from 1 and 2.

## The files

- `posts.csv`: one row per post per platform, overwritten with each new reading. `opener` is
  what the first second shows (`motion`: something moves in the footage; `still`: a photo, a map
  or a title over a frame that does not change), judged by eye from frames at 0.1 s and 1 s.
  `hook` is what the words do: `moment`, `place`, `claim`, `surprise`, `useful`, `list`,
  `question`, `pitch`, `line`, `maker`, and the test types in `hooks.md`. Since 10 Dec also
  `format` (`reel`, `carousel`, `photo`), `lang` (on screen: `pt`, `en`, `de`), `audience`
  (`visitor`, `local`, `walker`, `collector`, `maps`) and `pillar` (`discovery`, `experience`,
  `useful`, `emotional`, `conversion`), the words of `../STRATEGY.md`.
- `weekly.csv`: one row per week (its Monday), the account and the funnel: reach, profile visits,
  bio link taps, Story sticker taps, followers and following, TikTok views and profile views, site
  visitors, **Play listing visitors and installs**. Blank where not read; never estimated.
- `learnings.md`: the ledger of what the numbers have proved, each line a hypothesis, supported,
  confirmed or refuted.
- `reviews/<Monday>.md`: one review a week.

Report of every post and pattern: `python tools/content-scoreboard.py`.

An automatic motion measure was tried on 10 Dec (frame difference in the first second) and
dropped: titles and fades swamped it, and the plane landing scored like a quiz over a still.

## The weekly review: every Sunday at 16:00

The lead, 10 Dec: *a weekly content performance review so the strategy gets smarter every week.*
A scheduled task (`bruma-weekly-review`, its prompt in `review-task.md`, created 10 Dec, Sundays
at 16:00) runs it two hours before the Sunday production run
(`../trends/weekly.md`), which then reads its decisions. The lead reads it on Monday and can veto
any decision.

1. **Read the week, read only.** TikTok Studio (*Publicações*, then each post's *Análise*: views,
   average watch time, watched to the end, shares, saves, new followers), Business Suite
   (*Insights*, *Content*: views, reach, shares, saves, follows, average watch time; *Results*:
   reach, profile visits, bio link taps; Stories: link sticker taps), Play Console (*Statistics*:
   installs by day, store listing visitors) and Vercel Analytics for bruma.lol (visitors). Update
   `posts.csv` for every post older than 48 hours, and add the week's row to `weekly.csv`. A number
   that cannot be read stays blank, with a note.
2. **Draft:** `python tools/content-scoreboard.py review` writes `reviews/<Monday>.md` with the
   funnel, every post against its own pillar's number, the patterns, rules 3 and 4, and the pillar
   mix against the strategy.
3. **Read it, in this order, and write the open sections:**
   1. Did anything move towards installs? If not, say so.
   2. The best two and worst two, and **why** in the strategy's terms (hook source, audience,
      footage, sound). *It did well* is not a reason.
   3. The ledger: which lines this week's posts touch. Move them in `learnings.md` by its rules.
      If one became confirmed or refuted, change `../STRATEGY.md` the same day and date it.
   4. **At most three decisions** for next week: repeat, stop, test. Each names a ledger line.
   5. For the lead: only what needs them.
4. Commit the review, `posts.csv`, `weekly.csv`, `learnings.md` and any strategy change.

**What makes it smarter, not just longer:** every decision names a ledger line, every test is
labelled so the next review can read it, and a line that has not moved in four weeks is tested on
purpose or dropped. Thursday stays a quick reading, only while a test is running (`hooks.md`).

## The rules

1. **Most slots go to what holds best.** A pattern is an opener with a hook. Seven of every ten
   new pieces use the best pattern with three or more posts behind it; until one has three, the
   best so far.
2. **Three test one change.** Change one thing against the best pattern (the opener, the hook, the
   length, the place) and label it in the row, so the next reading can tell what did it.
3. **Three posts below the account median and a pattern stops.** One bad post decides nothing.
4. **The week is judged on median held** against the four weeks before it. If it is not better,
   the next week's new pieces are all rule 1, no tests.
5. **QC still applies** (`../PRODUCTION.md`: the three gates and the QC reviewer, which replaced
   the 15/20 gate of 8 Dec on 14 Dec). The numbers choose between pieces that pass it; they never
   let a failed piece through.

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
