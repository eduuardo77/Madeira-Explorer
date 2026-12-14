# The agent team: research and the revised plan (14 Dec 2026)

Status: **proposal, awaiting the lead.** Asked by the lead on 14 Dec after the writer was added:
*"Run an overall research to see if we need more agents other than a separate writer."* Four
research passes (team roles, AI critics, creative direction, small-number feedback). Sources are
in the research reports; the key ones are cited inline.

## 1. What the research says

**Roles.** Small professional teams keep three jobs apart: the one who owns the idea and the bar
(creative director), the one who turns results into the next brief (strategist), and the editor.
Writing, motion, sound and colour are merged into those roles in teams under five. Quality is lost
first at the idea and the hook; a check on the finished file is too late to rescue a weak idea.

**Critics.** A model judging its own work favours it (Panickssery et al., NeurIPS 2024), and an AI
judge favours familiar, typical ideas, more so in creative writing. So a critic must not have
written the work, must judge cold, and must compare against something outside itself (reference
Reels, the lead's past verdicts). Off the shelf, AI cannot predict which video will perform: a
current model picking A/B winners scored kappa 0.14, close to chance, and human experts did no
better. Critics are defect filters, never forecasts.

**Our critics are half blind.** Claude sees still frames and reads numbers; it cannot hear the
sound or see motion. Gemini takes the whole video with its audio (sampling up to 24 fps). Its free
tier normally allows human review of inputs, but the terms say that in the EEA the paid-tier data
terms apply to all services (no use of prompts to improve products). Model names and free limits
came from live docs and are not cross-checked. Nothing that hears and sees video runs on the GTX
1060; small sound classifiers do (CLAP: "is this sea, wind, a plane"; YAMNet: speech or music).

**Sameness.** LLM ideas converge, across model families too. What measurably helps: ordinary local
personas (a taxi driver, a levada worker), asking for several ideas with their likelihood and keeping
the unlikely ones (verbalized sampling, 1.6 to 2.1x more diverse), and a "bolder, more distinct"
rewrite pass. Higher temperature and mixing models barely help. Feeding the writer real material
(the lead's voice notes, real comments, local facts) fixes the corny tone even if it does not add
originality.

**Small numbers.** With a few hundred viewers per post, post-to-post noise in hold rate is about 6
points, larger than any difference we have measured. Telling a 6-point difference apart needs about
16 posts a side; a clean pair (same footage, only the hook changed) needs far fewer. Instagram
Trial Reels show a Reel to non-followers only, with results at about 24 to 72 h: the right place to
test hooks. Our own ledger mostly rests on one to three posts; only the beaches post's shares
(9 from 361 reach) clear the noise.

**Too many agents** lose context at each handoff, cost about 15 times a single chat, and make the
output more alike. Add a role only where it fixes a known failure.

## 2. The revised team

| Role | Status | Job | Fixes |
| --- | --- | --- | --- |
| **Strategist** | the Sunday weekly review, upgraded | reads the numbers, keeps the ledger honest (pairs, counts, no single-post rankings), writes next week's briefs: 70% the best current bet, 30% tests, one variable per test, hook tests as Trial Reel pairs | briefs written from nothing; conclusions drawn from noise |
| **Writer** | exists, upgraded | works from raw material (the lead's voice notes, comments, app data, checked local facts); diverges on purpose (three local personas, ideas with their likelihood, keep one unlikely); bans the AI patterns list | corny, typical copy |
| **Creative director** | **new** | judges briefs and scripts cold, author hidden, against the reference Reels with a seven-point check (would someone send it, one idea on a post-it, tension in the first line, specific, would you stop for it, which layer fails); quotes the failing line; never rewrites. Kills most ideas, but any idea marked unusual still reaches the lead | weak ideas reach the lead at gate 1 |
| **Editor** | the producer (this chat) | the cut, rhythm, sound pass, type system | no new agent: sound and motion are editor skills at 10 to 15 s |
| **Reviewer** | exists, gains ears | Claude for frames, words and numbers, plus **Gemini as a second critic that watches and hears the video**, comparing it in pairs (in both orders) with a reference Reel and the previous cut; CLAP and YAMNet checks added to `qc.py` | nobody hears the sound or sees the motion |
| **Footage logger** | exists | unchanged | |
| **Scout** | exists, run first | builds the reference library of 15 Reels, the yardstick both critics need | critics with nothing outside to compare against |

Calibration: before trusting any critic, it scores 20 to 30 past pieces the lead has already
judged, blind, and we keep only the rubric items where it agrees with the lead.

Also from the research, not a role: **pick one series with a countable set and a fixed device**
(the way *every McDonald's in the USA, rated 1 to 10* works), so each episode changes the content
and keeps the frame.

## 3. What this needs from the lead

1. A yes to the revised team.
2. **A Gemini API key, created by the lead** (it sends our own finished videos to Google under the
   terms above). Without it the reviewer stays frames-only.
3. **Raw material for the writer:** a few voice notes saying, in the lead's own words, what they
   would tell a friend about a place or a drive. Two minutes each, any language.

## 4. Order of work

1. Scout builds the reference library.
2. Creative director agent; calibrated on past pieces.
3. Writer upgrade (raw material, personas, ban list).
4. Weekly review becomes the strategist.
5. Gemini critic and the sound checks, once the key exists.
