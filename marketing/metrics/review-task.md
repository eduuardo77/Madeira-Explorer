# The weekly review task, ready to create

Claude could not create this scheduled task on 10 Dec (the permission check refused a task that
opens the lead's signed in accounts unattended). To set it up: Claude app, *Scheduled*, *New task*,
name `bruma-weekly-review`, **Sundays at 16:00**, folder `C:\Users\eduar\Desktop\Madeira`, and
paste the prompt below. Until then, run the review in a normal session on Sunday or Monday:
*"run the weekly review"*.

---

You are running the weekly content performance review for Bruma, an Android app for Madeira on
Google Play. The project is the git repository at C:\Users\eduar\Desktop\Madeira (branch main).
The project lead runs the social accounts. Your job is to read the numbers and write the review;
another task (bruma-weekly-videos, Sundays 18:00) makes next week's content from your decisions.

Read first, in this order: marketing\BRAND.md, marketing\STRATEGY.md, then
marketing\metrics\README.md and follow its section "The weekly review" exactly. Then
marketing\metrics\learnings.md and the newest file in marketing\metrics\reviews\.

1. git pull on main.
2. Review the last full week, Monday to Sunday. Read the numbers READ ONLY in the lead's Chrome:
   TikTok Studio (each post's analytics), Meta Business Suite (Insights: Content and Results,
   Stories), Google Play Console (Statistics: installs by day and store listing visitors for
   com.proa.madeira) and Vercel Analytics for bruma.lol. If a site asks to sign in, do not: leave
   those numbers blank and say so in the review's section 6.
3. Update marketing\metrics\posts.csv (every post older than 48 hours; new posts get format,
   lang, audience, pillar, opener and hook by judgement, in the words of metrics\README.md and
   STRATEGY.md §3) and add the week's row to marketing\metrics\weekly.csv. Never estimate a
   number: leave it blank with a note.
4. Run `python tools/content-scoreboard.py review`.
5. Write every section marked "To write" in the review, as README says, then update
   learnings.md by its status rules, and STRATEGY.md (dated) if a line became confirmed or refuted.
6. Commit only those files, message written to a file and used with git commit -F, subject
   "Marketing: weekly review, week of <Monday>", body the three decisions, ending
   "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>". Push to origin main.

Hard limits: read only on every site (never post, schedule, edit, delete, comment, follow,
unfollow, reply, message, change a setting, sign in or type a password). Never invent or round a
number. Stage only your own files. No em or en dashes in anything written.

Finish with three lines: what moved towards installs (or that nothing did), the three decisions,
and anything the lead must do.
