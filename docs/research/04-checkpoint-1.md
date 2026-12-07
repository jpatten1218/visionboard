# Checkpoint 1 research — against the app as built (after loop 25)

The first three reports in this folder were written against a blank page.
This one was written against the app as it stood after 25 loops, by two
independent reviewers who were asked to be strict: one on whether the app
makes its owner more likely to hit goals, one on whether the interface
stands beside the best current iPhone apps. Their scores were lower than the
loop log's own (see `docs/LOOP-LOG.md`, Checkpoint 1) and are the ones the
loops now work from.

Sourcing marks: **[read]** = the page or PDF was fetched and the figure comes
from it; **[abstract]** = abstract or publisher summary only; **[snippet]** =
search-result excerpt only; **(unverified)** = from memory, not checked;
**(judgement)** = the reviewer's inference.

## Behaviour: new research, only where it changes a conclusion

### 1. Why people abandon habit and goal apps at 4–8 weeks

- **Base rate.** Across mental-health self-help apps, the median share of installers still opening the app was 3.9% at day 15 and 3.3% at day 30 [snippet of abstract, Baumel 2019]. Stopping at six weeks is the normal outcome, not a personal failing.
- **The mechanism is disruption plus avoidance, and it takes the behaviours down with it.** Renfree et al. interviewed 16 users of the habit app Lift. All had stopped at least once. The causes were holidays, job changes, young children, "everything got a bit hectic and overwhelming and I just stopped using it". One said: "the times I stopped using it were because some of my behaviors… I wasn't doing them and I don't want to face up to the fact I'm failing… but then I can get in a mode where I stop doing any of them." Participants tracked 3 to 15 behaviours; the ones that stuck "tended to be specific and easy to perform (e.g. 5 push ups), and were often added to existing behavior chains" [read].
- **Abandonment is mostly not permanent.** In 159 former activity-tracker users the leading reasons were loss of motivation to track and disrupted routines or changed priorities, and most did not regard the decision as final [abstract, Attig & Franke 2020]. So the design problem is re-entry, not prevention alone.
- **Game elements dip at week 4 and recover around week 6–10.** In a 14-week study of 756 students, the effect of a gamified system "started to decrease after four weeks", the decrease lasted two to six weeks, then partly recovered; the authors call four weeks the "safe period" and recommend adapting the design during the dip [read, Rodrigues et al. 2022]. Education setting with leaderboards and narrative; transfer to a solo adult is (judgement).
- **Reminders bring an open, not retention.** In a 30-day micro-randomised trial of an alcohol-reduction app (n = 349 randomised daily), an 8pm notification made opening the app within the hour 3.5 times more likely, but "time to disengagement was not significantly different" between a fixed daily notification, a varied one and none at all. The authors recommend sending in response to the user's state, for example only when engagement patterns show risk of dropping out [read, Bell et al. 2023].
- **The same message wears out.** Duolingo's notification paper: "the more often and recently a template is used for a given user, the less impact it will have"; they model recovery with a 15-day half-life and penalise recently used templates. Result: +0.5% daily actives, +2% new-user retention [read, Yancey & Settles 2020]. Small effects, and the metric is opens.
- **Reminders and streaks create dependency.** Renfree: reminders and streaks "are effective at supporting repetition… but at the same time create a dependency" [read]. Stawarz et al.: in a 4-week study "relying on reminders supported repetition but hindered habit development, while the use of event-based cues led to increased automaticity; positive reinforcement was ineffective" [abstract].
- **What Duolingo says moved retention of existing users:** leagues, a late-night streak-saver notification, and making the streak easier to keep [read, long excerpt, Mazal 2023]. The first two are a social comparison and a loss-framed prompt, both already ruled out here for good reasons. The honest conclusion is that the proven retention levers are mostly ones this app should not use, so it cannot rely on mechanics to hold its owner.

**What this changes:** the question for this app is not "how do we stop the lapse" but "what do they come back to, and what brings them back". And a list they are failing at is itself a cause of leaving.

### 2. Teachers: anything previously unverified that would change a decision

- **Matt Vincent.** Nothing new is public. The sales page still confirms only Universal and Atomic by name, floor and ceiling, and avoidance patterns [snippet, re-checked]. It does restate the point the app most directly contradicts: discipline is "daily contact with the life you're building — without needing another app, screen, or dopamine hit. This is about going analog on purpose." The tier names, the Avoidance List as parked ideas and "evidence" remain workbook-only (unverified publicly).
- **Jesse Itzler.** Only video descriptions: "Design your year – misogi – 1 big year defining thing, 1 winning habit… add 1 every quarter", and "why self-focus comes first on the calendar" [snippet]. Consistent with the earlier report; no change.
- **Martell, Goff, Acuff.** Not re-researched; nothing marked unverified in the earlier report would change a design decision. Acuff's percentages remain his own survey figures.

**What this changes:** one thing. Vincent's "without another app" argument is now the best-supported public statement of his position, and the app has no answer to it (see the Checkpoint 1 agenda in the loop log).

### 3. Weekly reviews: do people do them, and what makes them

- I found **no study measuring voluntary weekly-review adherence** in self-directed adults. Claims about how many people keep up a GTD-style review are practitioner lore (unverified).
- The nearest field evidence: 208 employees did a structured Monday-morning planning form for five weeks, median **7.9 minutes**: three goals for the week ranked, steps with a situational cue, one obstacle and an if-then plan for it. Planning weeks had fewer unfinished tasks and less rumination. The benefit ran through **contingency planning**, and people got better at it with repetition [read, Uhlig et al. 2023]. Participants were recruited and prompted by researchers, so it shows a short review works when done, not that people do it unprompted.
- From the earlier report, still standing: reporting progress to someone raises the effect of monitoring (Harkin 2016), and 12 Week Year and 4DX both make the weekly session a meeting with another person.

**What this changes:** the review should be under eight minutes, land at the start of the week as a plan rather than at the end as a retrospective essay, end in an if-then plan that is then shown during the week, and be anchored to a person or a calendar slot.

### 4. If-then prompts in apps: do people fill them in, and what phrasing works

- **Most people do not, unless it is required.** Two alcohol studies were excluded from a meta-analysis because "few participants (<20%) formed implementation intentions… when asked to do so" [read, Cooke, McEwan & Norman 2022].
- **A weak plan is worse than none.** In a 42-day micro-randomised trial (357 children, vocabulary study), a plan was written on 37% of days. Writing any plan did not help on average (OR 1.07, n.s.). Plans naming a specific situation more than doubled next-day studying (OR 2.41); plans with no situation, or invalid ones, **halved** it (OR 0.52 and 0.50). Plan quality fell over the six weeks. The authors recommend "one high-quality plan linked to a daily-occurring situation" used for a long time, with examples and feedback, instead of fresh daily planning [read, 2025 MRT in *Contemporary Educational Psychology*]. Children; direction is consistent with adult work.
- **Picking beats writing.** In the same alcohol meta-analysis, a "volitional help sheet" (choose a situation and a response from prepared lists) gave d = −0.34 against d = −0.07 for self-written if-then plans, a significant difference [read]. One behaviour domain.
- **Specific cue, flexible response.** "More specific behavioural responses resulted in lower plan enactment, suggesting that flexibility over behaviour is needed" [read, same source, citing Fleig et al.].

**What this changes:** an optional free-text "When?" field is the weakest way to ship the strongest idea in the app. It should be required for floor items, chosen from a short personal list of daily anchors, and the behaviour side should be the floor version.


## Interface: where it is still a list, and what would lift it

None of these pay for a tap, add randomness, or frame a loss. Each draws something
that is already true.

1. **Today hero — make the day's state an object.** Ring at about 190px, full
   width. Centre shows the floor ("1/5") or a status word, with the status sentence
   promoted to a 20–22px headline under it. When the floor closes, the card itself
   changes state: ring glows, headline becomes "Floor held", a check replaces the
   numeral. The day visibly has a "won" state, like closed rings in Fitness.
2. **Today rows — a row should show its own record.** Leading 36px life-area icon
   tile; trailing seven small dots for the last seven days (filled = done, hollow =
   asked, absent = not asked). The list becomes a scoreboard, as in Streaks.
   Completed rows settle into a collapsed "Done · 3".
3. **Week strip — draw the run as a chain.** A line joins consecutive counted days;
   a reserve day is a dashed blue link; today is larger. The run becomes a thing you
   can see growing, and a reserve day visibly holds it.
4. **Milestones — real badges.** A distinct silhouette per ladder (flame hexagon for
   runs, star for wins, frame for photos, flag for finished goals), a metal rim per
   tier, the number on the badge, the date earned underneath. Show all 25 in a grid;
   unearned ones are embossed outlines with a progress arc on the rim. This replaces
   the separate "next three" bar list.
5. **Level — an emblem, not a pill.** A drawn level mark (number in a shield or
   ring) on the Wins hero and, small, beside the run chip on Today.
6. **Goal covers — show the journey.** Replace the "0/1" dial with step pips along
   the bottom edge of the cover (four pips, three filled), or a bold white ring with
   a percentage. A goal's progress becomes a path.
7. **Vision — an actual board.** The Big One full width, the other goals in a 2-up
   mosaic, so the whole focus set is one screen. Finished goals as a horizontal
   trophy row with proof photos.
8. **Dream board — tiles, not forms.** Dreams as 2-up gradient/photo tiles with the
   life-area icon. Tap opens a sheet with the actions. Focus slots drawn as three
   cover thumbnails (and one spilling over) instead of dots and a Shelve list.
9. **Weekly review — a paged ritual.** Score → win → what got in the way → next
   week, one per screen, progress dots, a sticky button above the keyboard, ending on
   a week card that is the thing shared.
10. **Habit history — lead with what was banked.** Hero is total days hit. Calendar
    filled in green for done, plain for the rest. Best run and current run as two
    tiles. A year heatmap replaces the streak bars.
11. **Wins "Where it came from" — a segmented ring** by life area instead of a
    stacked bar, with the area icons on the segments.
12. **Year — a cover.** A photo collage header with the year's totals, and a month
    scrubber.


## Interface: the twenty highest-impact changes, ranked

| # | Screen | Element | Change | Why | Effort |
| --- | --- | --- | --- | --- | --- |
| 1 | Global | Tab bar + add button | Restore the side inset (`pad-safe-x` is overriding `px-4`; use `max(1rem, env(safe-area-inset-*))`), shrink the add button to 56px, add a bottom fade behind the bar | Flush to both edges on every screen; content shows through the gaps | S |
| 2 | Global | Colour meaning | One job per colour. Ember: Floor ring, next open item, one filled button per screen. Green: all "done" data (heatmap, weekly bars, calendars, streak bars). Gold: earned only (level, milestones, Big One). Attention states become a neutral chip with a dot. No red | The stated language is not what is drawn; nothing can stand out | M |
| 3 | Habit / non-negotiable history | Whole screen | Hero = days hit; drop "Days missed"; calendar done = green fill, missed = plain; replace streak bars with best/current run tiles + year heatmap; add "Log today" and edit; say "run" | Weakest screen; a wall of red that contradicts principles 2 and 6 | M |
| 4 | Today | Above the fold | Ring to ~190px as the hero with floor count or status in the centre; status sentence as a 20px headline; weekly-review prompt becomes a slim pill; first row up by ~100px | The answer to "what now" is the smallest text in the card | M |
| 5 | Today | Daily rows | Leading life-area icon tile, trailing seven-day dots, done rows collapse into "Done · n" | Twelve identical grey circles is a checklist | M |
| 6 | Dream board | Whole screen | Dreams as 2-up cover tiles; actions in a sheet; focus slots as cover thumbnails; one filled button | No imagery on the "dream board"; five ember buttons | M–L |
| 7 | Wins | Milestones | Distinct badge per ladder with tier rims and dates; full grid of 25 with locked outlines and progress arcs; fold the "next three" list into it | The game layer is flat discs; two are identical | M–L |
| 8 | Vision | Goal covers | No scrim on gradient covers; replace the "0/1" disc with step pips or a white percentage ring on every card; one neutral "decide" treatment, not a gold chip on all four | Muddy covers; a warning on everything | M |
| 9 | Light theme | Gold and ember fills | Add a bright gold fill token for chips/bars/dots; brighter ember for large fills, keep the dark values for text | "The big one" fails contrast; light reads brown and brick | S |
| 10 | Goal detail | Section order | Steps directly under the hero; "Quiet" becomes a slim banner; "Mark finished" gets a real enabled style | The page leads with a nag and hides the next step | S–M |
| 11 | Weekly review | Flow | Four paged steps, sticky button, labels above empty fields (examples as helper text), finish on a week card | Long form; only button 1,800px down; placeholders pass as answers | L |
| 12 | Global | Detail-screen header | Sticky bar with a 44pt back button and inline title; large-title collapse on tab roots | Back and settings are corner text links that scroll away | M |
| 13 | Global | Rows, headers, tiles, plus | One row spec (grouped, leading tile, trailing chevron or control), one section header, one stat tile, one plus style; right-hand chevrons in Programs | Six accessories, three header styles, five plus buttons | M |
| 14 | Global | Type scale | Six sizes plus one hero; 11px floor; loosen Outfit tracking under 22px | Twelve sizes at or under 24px; cramped headings; 10px labels | M |
| 15 | Today | Week strip | Join counted days into a chain, dashed blue for reserve, larger today; fix the clipped first ring with a fade or seven whole cells | Draws the run as an object; removes a clipped edge | S–M |
| 16 | Wins | Heatmap | Month and weekday labels, today outlined, tap a cell to open the day, green scale | Unlabelled grid in the "next action" colour | S |
| 17 | Today / past day | Rings | Stop the "of N" label colliding with the inner ring; Big 3 always out of 3; a closed-state for the card | Visible collision and a mismatched count on the main screen | S |
| 18 | Vision | Board layout | Big One full width, others 2-up; finished goals as a trophy row | One goal per screen is a feed, not a board | M |
| 19 | Year | Photo tiles and rows | Lone photo goes full width; rows to 44pt; collage header and month scrubber | Half-empty rows look unfinished | S–M |
| 20 | Programs, Compass, More | Copy and small fixes | Neutral instead of gold for unused money; drop the scolding lines; three tiles not six; replace the Strava developer copy; fix the truncated subtitle; put controls on settings rows | Tone and polish gaps on the secondary screens | S |


## Sources read this session

- Renfree, Harrison, Marshall, Stawarz & Cox (2016), "Don't Kick the Habit: The Role of Dependency in Habit Formation Apps", CHI EA. Full PDF. https://discovery.ucl.ac.uk/1477627/1/Chi%202016%20LBW%202.1%20camera%20ready.pdf
- Bell et al. (2023), "How Notifications Affect Engagement With a Behavior Change App: Results From a Micro-Randomized Trial", JMIR mHealth uHealth 11:e38342. https://mhealth.jmir.org/2023/1/e38342
- Yancey & Settles (2020), "A Sleeping, Recovering Bandit Algorithm for Optimizing Recurring Notifications", KDD. https://research.duolingo.com/papers/yancey.kdd20.pdf
- Rodrigues et al. (2022), "Gamification suffers from the novelty effect but benefits from the familiarization effect", Int J Educ Technol High Educ 19:13. https://link.springer.com/article/10.1186/s41239-021-00314-6
- Cooke, McEwan & Norman (2022), "The effect of forming implementation intentions on alcohol consumption: a systematic review and meta-analysis", Drug and Alcohol Review 42(1). https://pmc.ncbi.nlm.nih.gov/articles/PMC10087331/
- "Planning promotes studying – The higher the plan quality the better: A micro-randomized trial" (2025), Contemporary Educational Psychology 83:102422. https://www.sciencedirect.com/science/article/pii/S0361476X25000876
- Uhlig, Baumgartner, Prem, Siestrup, Korunka & Kubicek (2023), "A field experiment on the effects of weekly planning behaviour…", J Occup Organ Psychol 96(3). https://pmc.ncbi.nlm.nih.gov/articles/PMC10952538/
- Mazal (2023), "How Duolingo reignited user growth", Lenny's Newsletter (long excerpt). https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth

Abstract or excerpt only:

- Attig & Franke (2020), "Abandonment of personal quantification", Computers in Human Behavior 102. https://www.sciencedirect.com/science/article/abs/pii/S0747563219303127
- Stawarz, Cox & Blandford (2015), "Beyond Self-Tracking and Reminders", CHI. https://discovery.ucl.ac.uk/id/eprint/1468224/
- Baumel et al. (2019), "Objective User Engagement With Mental Health Apps", JMIR 21(9):e14567. https://www.jmir.org/2019/9/e14567/
- Matt Vincent, Functional Vision Board sales page. https://mattvincent.net/fvb
- Jesse Itzler, video descriptions via search results (no page read).

## Not verified

- The owner's board itself: not queried. Counts are as supplied with the task.
- Whether the owner's items currently have cues, floors, or a why / obstacle / plan filled in. Worth one query; it would confirm or weaken the findings on cues and plans.
- Push delivery on the owner's device.
- Voluntary weekly-review adherence rates: no study found.
- Sheldon & Elliot (1999) on self-concordant goals: from memory.
- Transfer of the Rodrigues novelty timings (students, leaderboards) and the plan-quality trial (children) to one adult.
- Mekler 2017, Beshears 2021, Dalton & Spiller, Silverman & Barasch, Sharif & Shu, Harkin, Gollwitzer 2009: taken from the earlier science file, not re-read.
