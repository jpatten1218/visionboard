# Improvement loops

Each loop does two things: go back to the research, then ship one improvement
in each of **Effectiveness**, **Simplicity** and **UI**. This file is the
record — what the research said, how the app is scored, and what every loop
changed and why.

## Checkpoints

At loops **25, 50 and 75** the loop cadence stops for a checkpoint before the
next loop begins. Each checkpoint is three things, written up in this file:

1. **A full debug.** Every screen and every flow exercised end to end —
   empty board, active board, lapsed board, past-day fill-in, both themes —
   plus type-check, lint, tests and a production build. Anything broken is
   fixed before the loops resume.
2. **A feature review.** The complete list of what the app does, checked
   against what it is for: what is earning its place, what is redundant, what
   is missing.
3. **A fresh round of research**, this time against the design as it stands
   rather than against a blank page — what the teachers, the evidence and the
   best current apps would say about *this* app.

The point is that at each stage what has been built is top-notch, meets the
need, and works — not merely that loops have been counted.

**At loop 50 the loops stop** (owner's instruction, given during loop 35):
a final full debug, then an audit of where the app stands, written for the
owner. Loop 51 does not begin until the owner says so.

## Research

Three reports, kept in full under `docs/research/`:

| File | What it covers |
| --- | --- |
| `01-teachers.md` | The named systems of Matt Vincent, Dan Martell, Jesse Itzler, Bob Goff, Jon Acuff, plus Hyatt, Moran (12 Week Year), 4DX, Clear, Fogg, Bloom and Hardy — each with a source and an app implication. |
| `02-behavioural-science.md` | What the evidence supports (and what is folklore): goal-setting theory, if-then plans, WOOP, progress monitoring, streak research, self-determination theory, gamification meta-analyses. |
| `03-iphone-ui.md` | How the best iPhone apps build their daily loop, current Apple design guidance, and what an installed web app can and cannot do on iOS. |

### The principles the loops build toward

1. **The floor comes first.** A day is won by doing the minimum, not the
   maximum. Every daily item has a floor version; the day after a miss, the
   floor is what is asked. (Vincent; Clear; Fogg; Acuff's "day after perfect")
2. **Never reset to zero.** A broken streak that visibly resets cut
   continuation to below the no-tracking baseline in the research. Streaks here
   carry reserve days, sit beside totals that only grow, and reward the
   return. (Silverman & Barasch; Sharif & Shu on emergency reserves)
3. **Five-second scoreboard.** Opening the app answers "am I winning today?"
   before anything is read. (4DX; Harkin et al. on progress monitoring, d≈0.40)
4. **Few things in focus.** One to three goals in focus, a daily Big 3, a
   short floor. More than that and each one gets less. (Hyatt; 4DX; Shah on
   goal shielding)
5. **Every goal has a next step and an obstacle plan.** A picture of the
   outcome alone lowers effort; the picture plus the obstacle plus the next
   action raises it. (Oettingen's WOOP; Gollwitzer's if-then plans)
6. **Measure backward.** The evidence pile is the default mirror — what has
   already happened — not the gap to the goal. (Hardy; Amabile's progress
   principle; Bandura on mastery experiences)
7. **A weekly ritual, wins first.** Ten minutes, a score, three wins, one
   plan rewritten. (Vincent's Saturday; 12 Week Year's 85%; Di Stefano & Gino)
8. **Gamify with information, not bribes.** Rings, runs, levels and badges
   here report what you did; nothing is handed out for the tap itself, nothing
   is random, and nothing is taken away. Celebration is kept for moments that
   earn it. (Deci & Ryan; Sailer & Homner)

The user asked for gamification and the research warns about one kind of it.
Both are honoured: the app is built around visible score, momentum and earned
milestones, and deliberately leaves out points-for-tapping, variable rewards
and loss-framed streak pressure.

## Scorecard

Ten checks per category, each worth one point (half points allowed). The
score for a category is the sum; the app's score is the lowest of the three,
so no category can be carried by another.

**Effectiveness**

| # | Check |
| --- | --- |
| E1 | Opening the app shows one obvious next action. |
| E2 | The daily loop takes under a minute and every tap answers instantly. |
| E3 | The floor is protected: a floor version per item, never-miss-twice, a run with reserve days, no shame on return. |
| E4 | Every goal in focus shows progress and a concrete next step; a stalled goal asks for a decision. |
| E5 | Work in progress is capped: goals in focus and a daily Big 3. |
| E6 | A guided weekly review exists and produces next week's plan. |
| E7 | Habits carry an if-then cue; goals carry a why and an obstacle plan. |
| E8 | Wins are captured without effort and resurfaced when they are needed. |
| E9 | The vision is visual, and is seen daily rather than visited. |
| E10 | Score, momentum and milestones are visible and tied to real behaviour, with no dark patterns. |

**Simplicity**

| # | Check |
| --- | --- |
| S1 | Four primary destinations or fewer, plus one add button. |
| S2 | Today answers "what now" without scrolling on a 393×852 screen. |
| S3 | One way to add anything. |
| S4 | One daily list; the workbook's taxonomy is not something the user has to operate. |
| S5 | Editing happens in a sheet, not in a form folded under every row. |
| S6 | Rarely used tools are out of the daily path. |
| S7 | No dead ends: every empty state offers its first step. |
| S8 | Primary screens carry no paragraphs of instruction. |
| S9 | One set of components — one card, one button, one sheet, one row. |
| S10 | Navigation and actions feel immediate (optimistic updates, skeletons). |

**UI**

| # | Check |
| --- | --- |
| U1 | A coherent design system in light and dark. |
| U2 | Clear hierarchy: one big number per screen, rings and bars over text. |
| U3 | Imagery leads the vision board, with good-looking covers when there is no photo. |
| U4 | Feels native on iPhone: floating bar, sheets, safe areas, 44pt targets, thumb-reach actions. |
| U5 | Motion: springy checks, sheet and page transitions, celebration — all honouring reduced motion. |
| U6 | The game layer is visible: run, level, milestones. |
| U7 | Data is drawn well: heatmap, week strip, trend. |
| U8 | Colour and icon per life area, used consistently. |
| U9 | Polish: skeletons, designed empty states, no layout shift, press states. |
| U10 | Accessible: contrast, labels, focus, reduced motion. |

### Baseline (before loop 1)

| Category | Score | Notes |
| --- | --- | --- |
| Effectiveness | 2.0 | Wins were captured (E8 ½) and the workbook's rules were enforced, but Today was an eleven-row checklist with no score, the board had one photo, every goal wore a red "Stalled" badge, and the saved North Star never rendered. Real usage had stopped four weeks earlier. |
| Simplicity | 1.5 | Six tabs, three kinds of daily thing with a paragraph explaining them, an "Edit" link under every row, add forms in five places. |
| UI | 2.0 | Careful but document-like: serif on beige, thin bordered rows, small grey capitals, no imagery, no motion beyond a swipe. |

## Loops

### Loop 1 — a shell worth opening

- **Effectiveness — the North Star shows up.** The identity statement was
  being looked up under a key imported from a client module, which a server
  component receives as an opaque reference; the saved sentence never matched
  and the card always read "Name who you're becoming." The key now lives in a
  shared module and the statement renders. (E9)
- **Simplicity — four tabs, and Today is home.** Board, Today, Evidence,
  Programs, Parked, Compass became Today, Vision, Wins, More. The launch
  screen is the one where the work happens; the monthly tools sit behind More.
  Old paths redirect. (S1, S6)
- **UI — a new design system.** Dark-first neutral canvas with a light
  counterpart, one loud colour (ember) reserved for the next action, a
  gradient pair per life area, Outfit for headings and numerals, one card
  shape, press states, spring easing, and a floating blurred tab bar that
  clears the home indicator. (U1, U4)

### Loop 2 — the day at a glance

Research this loop: 4DX's "compelling scoreboard" (you should know in five
seconds whether you are winning), Harkin et al. on progress monitoring, and
how Apple Fitness and Streaks lead with rings rather than lists.

- **Effectiveness — a three-ring score that answers at a glance.** Floor,
  Habits and Big 3 each get a ring; the centre counts what is closed. One
  plain sentence says what to do next ("3 to go on the floor. Keep it
  small."), and the next open floor item is marked. (E1, E2, E10)
- **Simplicity — one daily list, one tap.** Non-negotiables, habits and
  one-offs were three separately styled lists with an "Edit" link under every
  row. They are one list of identical rows; the whole row is the button, the
  chevron opens its history, and editing lives where the item lives. Logging
  an extra is a single field. Filling in a past day now dates the extra to
  that day rather than to today. (S4, S8)
- **UI — the tap answers on the same frame.** Ticks are optimistic: the
  check fills, the tick pops on a spring, and the ring advances before the
  server replies. Rows are 64pt with 32pt checks drawn in the colour of the
  ring they close. (U2, U5)

### Loop 3 — a run that survives real life

Research this loop: Silverman & Barasch on what a broken streak does to
continuation, Sharif & Shu's emergency reserves ("7 with 2 skips" beats "5 of
7"), Acuff's "day after perfect", and how Duolingo and Gentler Streak handle
a missed day.

- **Effectiveness — a run with two reserve days a week, and totals that
  never fall.** A day counts if anything was done. A missed day spends a
  reserve and the run holds; a third miss in a week ends it, but days banked
  and best run only grow. After three days away the screen opens on "Welcome
  back" with what is banked and one instruction, instead of a wall of misses.
  The rule is pure code with tests (`npm test`). (E3, E10)
- **Simplicity — the days are the navigation.** The previous/next arrows and
  their banner are gone. A strip of the last fourteen days shows each day's
  ring; tapping one opens that day to fill in. (S2, S9)
- **UI — the flame and the strip.** A run chip sits opposite the title, lit
  when there is a run and quiet (not red) when there is not. Reserve days are
  drawn dashed in blue: held, not earned. (U6, U7)

### Loop 4 — three things that move a goal

Research this loop: Hyatt's Daily Big 3, 4DX's rule of at most two wildly
important goals, Shah on goal shielding, and Oettingen/Gollwitzer on why a
goal without a named next action stays a wish.

- **Effectiveness — a Big 3, capped, fed by each goal's next step.** Today
  has three numbered slots and no fourth. The picker lists every goal in
  focus with its open steps; a goal with none asks "What's the first step?"
  right there, and the step you write arrives already picked — so "no micro
  goals yet" stops being a dead end. Steps under a goal you dropped or
  shelved are no longer offered as today's work. (E4, E5)
- **Simplicity — choosing happens in a sheet.** The picker was a fold-out
  that pushed the page around and listed steps by due-date bucket. It is one
  bottom sheet, grouped by goal, that closes itself when the third slot
  fills. (S5, S7)
- **UI — the sheet.** A native-feeling bottom sheet built on `<dialog>`:
  slides up on a spring, drags down to dismiss, traps focus, and lifts above
  the keyboard. It is the one sheet every later form will use. The page now
  reads in priority order — Floor, Big 3, Habits. (U4, U5)

### Loop 5 — a board you can see

Research this loop: Oettingen on why an outcome picture alone lowers effort
(and what fixes it: the next action beside it), Pham & Taylor on process over
outcome visualisation, and how Strava, Copilot and Apple Fitness use full-bleed
cards.

- **Effectiveness — every goal shows its next step, and "stalled" became a
  decision.** Each card carries the step the calendar says is next, or
  "Write the first step" when there is none. The red "Stalled 106d" badge —
  worn by every goal on the board — is now a quiet "decide" chip that leads to
  recommit, shelve or drop. (E4, E9)
- **Simplicity — the board is just the board.** Category headings, the
  dream-board line, the add-goal box and two paragraphs of instruction are
  gone. What remains: the North Star, the goals in focus, one row to the dream
  board, one add button. (S8)
- **UI — covers.** A goal wears its photo, or its life area's two-colour
  gradient when it has none, with the title set on it and a progress dial in
  the corner. A board with no photos still looks like a board. (U3, U8)

### Loop 6 — the record, as a scoreboard

Research this loop: Sailer & Homner's gamification meta-analysis and Deci,
Koestner & Ryan on rewards (informational feedback helps; rewards contingent
on the task hurt), Bandura on mastery experiences, Hardy's "measure backward",
and the goal-gradient work on showing the nearest finish line.

- **Effectiveness — levels and milestones that are facts, not prizes.** A
  level is a count of wins that happened; a milestone is something true about
  the record (a 7-day run, a goal finished, coming back after a week away).
  Nothing is given for tapping, nothing is random, nothing can be lost. The
  three nearest unearned milestones are shown with their distance, one per
  ladder. Totals are now counted in full — the old page silently capped the
  "wins stacked" figure at 200. (E8, E10)
- **Simplicity — one page that reads top to bottom.** Two list modes, four
  charts with captions, a fold per category and a fold-out add form became:
  the number, the run, the heatmap, milestones, photos, one memory, and the
  recent wins by day. Adding a win is the plus, in the sheet. (S3, S5, S8)
- **UI — the game layer.** A level card with a progress bar to the next
  level, run tiles, a 17-week heatmap with reserve days outlined, a medal
  shelf, and photo-first rows. (U2, U6, U7)

### Loop 7 — a goal with a plan behind it

Research this loop: Oettingen's WOOP (wish, outcome, obstacle, plan; g≈0.34)
and Gollwitzer & Sheeran on if-then plans (d≈0.65 in the classic
meta-analysis), Acuff on naming what will get in the way, Bloom's anti-goals.

- **Effectiveness — why, obstacle, plan.** Each goal can now hold three
  sentences: why it matters, what is most likely to get in the way, and what
  you will do when it does. They read back on the goal as "When the calendar
  fills up before I book, I will book the dates on the 1st." A quiet goal
  asks one question — still on, or shelve — instead of showing a paragraph.
  *(Database: three nullable text columns added to `goals` — `why`,
  `obstacle`, `obstacle_plan`. Additive; nothing existing depends on them.)*
  (E4, E7)
- **Simplicity — one sheet instead of five fold-outs.** Image controls, the
  edit form, the three checks, "waiting on" and the drop form each had their
  own disclosure on the page. They are one settings sheet behind a single
  button. A step's rename, date, sub-steps, photo and delete are in that
  step's sheet. Deleting a goal returns to the board instead of a not-found
  page. (S5, S9)
- **UI — hero cover and a checklist.** The goal opens on its picture with
  the title, due date and progress bar set on it; steps are a tick list with
  the same optimistic check as Today. The swipe-to-complete card is retired:
  one way to finish things, everywhere. (U3, U5)

### Loop 8 — moments that are earned, and one way in

Research this loop: the peak-end rule, Fogg's "celebrate immediately",
Duolingo's tiered celebration screens, and the research file's warning about
confetti for trivial actions. Apple's guidance that tab bars are for places,
not actions.

- **Effectiveness — three sizes of moment, and most taps get none.** The
  first tick of the day gets one line ("Day 10. You showed up."). Holding the
  whole floor, or closing every ring, gets a confetti burst and a line.
  Finishing a goal takes over the screen and asks for the photo while you
  still have it. Nothing else celebrates, so these still mean something.
  (E2, E10)
- **Simplicity — one plus.** A win, a step, a daily item, a goal and a
  parked idea were each added from a different screen with a different form.
  The plus beside the tab bar opens one sheet for all five, from anywhere.
  (S1, S3)
- **UI — confetti, toast, haptic.** A small canvas burst launched from where
  the thumb was, a toast that animates in and out on its own, and a haptic
  tick on check-off (the switch-control trick on iOS, vibration on Android).
  Reduced-motion users get the words without the confetti. (U5, U9)

### Loop 9 — the week, closed on purpose

Research this loop: the 12 Week Year's weekly scorecard (85% is executing,
65% is still in the game), 4DX's cadence of accountability, Vincent's weekly
reset, Hyatt's Weekly Preview, and Di Stefano & Gino on reflection (a review
only pays if it ends by changing a plan).

- **Effectiveness — a guided weekly review.** A score for the week (daily
  items closed over daily items asked), days shown up and wins; then three
  answers in a fixed order: the win of the week, what got in the way, and the
  one thing to do differently. Every goal in focus is listed with its next
  step, and a goal with none is asked for one before the week is closed. It
  appears on Today when it is due — at the weekend, or early the next week if
  it was missed — and reviews the right week either way. *(Database: three
  nullable text columns on `weekly_reviews` — `biggest_win`, `lesson`,
  `next_change`.)* (E6, E4)
- **Simplicity — out of Compass, onto its own screen.** The weekly numbers
  were one of seven unrelated things on the Compass page, with a single free
  text box. They are one screen that reads top to bottom and has one button.
  (S6, S8)
- **UI — a score you can read.** The week as one large percentage with a
  plain-word verdict that never scolds ("Still standing — 47% happened.
  Celebrate it, then aim for 52%"), seven bars for the seven days, and three
  tiles. (U2, U7)

### Loop 10 — the daily list, set up to stick

Research this loop: Gollwitzer & Sheeran on implementation intentions (the
strongest result in the habit literature), Fogg's "After I…, I will…" recipe
and his fix-it order (prompt, then size, never motivation), Clear's "never
miss twice", and the teachers' shared cap of about four non-negotiables.

- **Effectiveness — a "when" for every daily item, and a second ask after a
  miss.** Each non-negotiable and habit can carry its cue ("After school
  drop-off"), shown under it on Today. An item skipped yesterday says so
  today, in gold, and offers its floor version — "the floor counts: feet on
  the floor before 6" — rather than leaving one miss to become two. It stays
  silent after a long absence, when every row would carry it. *(Database:
  nullable `cue` on `goals` and `habits`.)* (E3, E7)
- **Simplicity — one setup screen, every edit in a sheet.** Non-negotiables
  and habits were managed in the middle of Compass, each with an edit form
  folded under it and an explanatory panel about "three kinds of daily
  thing". They have their own screen: a load number, one line of advice, two
  lists, and a sheet per row. A habit's schedule is seven day chips instead
  of a repeat menu plus a separate day picker. Compass is back to what it is
  for: directions, life areas, connections. (S4, S5, S6)
- **UI — chips, rows, and an honest number.** "11 asked of you every day"
  leads the screen, with advice when the floor has outgrown itself. Rows
  flag what is missing ("Add a when") instead of hiding it. (U2, U9)

### Loop 11 — focus is a trade

Research this loop: Goff's "quit something every Thursday", Acuff's "choose
what to bomb", 4DX's two wildly important goals, Hyatt's two or three goals a
quarter, and Dalton & Spiller on why plans stop working when there are too
many of them at once.

- **Effectiveness — one in, one out.** Focus has three slots. With the
  board full, bringing a dream into focus opens "Which goal makes room?" and
  the trade is made in one tap. The override exists — a tool that refuses is
  a tool you route around — but it is small and says what it is ("Add it
  anyway and carry 5"). Being over the cap is shown, plainly, with what it
  costs. (E5)
- **Simplicity — the dream board loses its dashboard.** A hero number, six
  capacity tiles, a quote and a closing paragraph are replaced by three slot
  dots and one sentence. The three checks open in a sheet and report back as
  "2/3 strong". Parking an idea is one field; the pull rule is one card.
  (S5, S8)
- **UI — both screens join the system.** Cards, pill buttons, slot dots, a
  credit counter on Parked. The unused workbook constants and three retired
  components are deleted. (U1, S9)

### Loop 12 — the vision, every morning; a tap that always answers

Research this loop: Pham & Taylor on process visualisation, Martell's daily
look at the vision, the UI report's finding that dynamic routes without a
`loading` file are not prefetched (every tab tap waits on the server), and
Apple's guidance on one visual language across an app.

- **Effectiveness — what it's for is on Today.** The North Star is the line
  under the date, and the goals in focus sit at the foot of the daily list as
  covers, each with its next step. The picture and the action are seen
  together, every day, without visiting the board. (E9)
- **Simplicity — a tap answers at once.** A skeleton now shows the instant a
  tab or row is tapped, so navigation never sits on the previous screen
  waiting for the server. (S10)
- **UI — one visual language, everywhere.** Programs, habit and
  non-negotiable history, Strava, unlock and the error screen were the last
  screens on the old styles — thin borders, small capitals, emerald and red.
  They now use the same cards, type, buttons and colours as the rest, and
  alarms are amber rather than red. Four chart and list components no longer
  used are removed. (U1, S9)

### Loop 13 — the first five minutes

Research this loop: Acuff's Best Moments List and Hardy's Gap and the Gain
(start from what already happened), Nunes & Drèze on endowed progress (real
set-up steps count as the first progress — fake pre-filled progress does
not), Goff's three questions, and how Duolingo and Finch get to a first win
inside the first session.

- **Effectiveness — "Start here": five asks, in order.** An empty board
  opens on a guide instead of a blank page: name who you're becoming, stack a
  win you already have, put one goal in focus, give it a first step, set a
  floor with its cue and bad-day version. It starts in the past so the record
  is never empty. Each step is ticked by the thing it creates existing —
  nothing about the guide is stored — and the card is gone when all five are.
  (E1, E8)
- **Simplicity — no dead ends, one plus.** Every screen was checked against
  an empty database; each empty state now says what to do first. The second
  plus in the Vision and Wins headers is removed: the add button beside the
  tab bar is the only one. (S3, S7)
- **UI — a guide that looks like progress.** A progress bar, numbered steps
  that turn green, one "Do it" at a time, and a locked step that waits for
  the one before it. (U9)

### Loop 14 — proof when it is needed, and nothing that waits

Research this loop: Bandura on mastery experiences as the strongest source
of self-efficacy, Breines & Chen on self-compassion after a lapse (it raises
the motivation to try again), Hardy's "measure backward", and the science
file's rule 14: keep a dated log of wins and resurface it when a miss is
recorded.

- **Effectiveness — "You did this", the morning after a miss.** When
  yesterday was missed, or you are back after time away, Today hands over one
  real win from the record — with its photo if it has one — before it asks
  for anything: "Peru Arkana Retreat. 128 days ago. Same person, today." It
  is chosen by the date, so it holds still all day. A milestone or level is
  also announced at the moment it is crossed, once, rather than waiting to be
  found on the Wins page. (E8, E10)
- **Simplicity — the Big 3 behave like everything else.** Ticking a chosen
  step was the one check in the app that waited for the server. It is now
  optimistic, moves the ring on the same frame, and can be put back with one
  tap. On a returning day the weekly-review prompt stands aside and the
  welcome and the memory share one card, so the floor stays within reach.
  (S2, S10)
- **UI — arrival.** Each screen rises into place as it replaces its
  skeleton. A `.prettierrc` records the 100-column width the code was already
  written to. (U5)

### Loop 15 — pictures, icons, and text everyone can read

Research this loop: WCAG 2.2 contrast minimums (4.5:1 for text), Apple's
guidance that colour must never be the only carrier of meaning, Oettingen and
Pham & Taylor again on what a vision image is for, and the UI report's
"one colour per life area, used everywhere".

- **Effectiveness — a picture in one tap.** The board had one photo across
  every goal, because adding one meant opening a fold-out inside settings. A
  goal with no picture now carries "Add a picture" on its cover, straight to
  the photo library. (E9)
- **Simplicity — Programs joins the sheet pattern.** The last screen with a
  form folded inside a fold is now rows that open a sheet, like every other
  list. (S5, S9)
- **UI — icons per life area, and contrast that passes.** Each life area
  gets an icon chosen from its name (family, body, inner life, adventure,
  money, home, work, learning, play), drawn faintly across a bare cover and
  used on win rows and the area list — a second cue beside colour. Every text
  colour was measured: the dark theme already passed; five light-theme
  colours were below 4.5:1 and are darkened so all of them clear AA. Light
  mode was reviewed screen by screen. (U8, U10)

### Loop 16 — smaller goals, fewer round trips, a home-screen app

Research this loop: Acuff's Finish ("cut the goal in half, or double the
timeline" — his own survey found halved goals were finished far more often),
the iOS notes on installed web apps (white status-bar glyphs with
`black-translucent`; the manifest as the app's identity), and the request
path of the Today screen.

- **Effectiveness — "Or make it smaller."** A quiet goal had two answers:
  still on, or shelve. The third is often the true one — the goal is right
  and too big — so the prompt now offers to rewrite it at half the size or
  with a new date, in one sheet. (E4)
- **Simplicity — the same read, once.** Life areas, the board, the journal
  and goal titles were each fetched several times per screen by different
  components. They are cached for the length of a request, which takes Today
  from roughly two dozen round trips to about fifteen. (S10)
- **UI — it looks like an app on the home screen.** A new icon — the three
  rings — with regenerated PNGs; manifest shortcuts to Today, Vision, Wins
  and the weekly review; and a dark band the height of the status bar so the
  clock and battery stay readable on the light theme. (U4, U9)

### Loop 17 — a reason to open it tonight

Research this loop: Fogg's behaviour model (motivation and ability are not
enough without a prompt), Eyal's external trigger, Duolingo's published
findings on reminders, and the science file's limits on them — one a day,
never loss-framed, never guilt. The real record: usage of this app stopped
four weeks before these loops began, with nothing to bring it back.

- **Effectiveness — one evening reminder, only when it helps.** A daily
  scheduled check sends a single notification if today has not been counted
  ("Day 10 is one tick away — the floor version of one thing. That counts.")
  or a weekly review is waiting, and sends nothing otherwise. It is optional
  and inert until two keys are set, like the Strava integration; the README
  has the three steps. The decision of what to send is pure and tested; the
  endpoint answers 404 without its secret. *(Database: a new
  `push_subscriptions` table, RLS on with no policies like the rest.)*
  **Not verified on a device:** delivery depends on Apple's push service and
  an installed app, which cannot be exercised from here. (E3, E10)
- **Simplicity — one kind of win.** "Did something else?" on Today created a
  one-off daily item, while the plus created a win — two concepts for the same
  act. Today's field now writes a win, dated to the day on screen, listed
  under "Also today" and on Wins. (S3, S4)
- **UI — a setting that tells the truth.** The reminder row says exactly what
  is in the way — not set up on the server, needs installing to the home
  screen, blocked in Settings — instead of showing a switch that silently
  does nothing. (U9)

### Loop 18 — nothing at zero, and one place for "not now"

Research this loop: Martell's weekly pillar scores ("nothing reaches zero"),
Itzler's Kevin's Rule (an adventure every eight weeks) and his life résumé,
Acuff's "choose what to bomb" (neglect on purpose, not by drift), and Vincent
and Goff on parking ideas rather than chasing them.

- **Effectiveness — quiet areas in the weekly review.** Any life area with
  no win in eight weeks is listed in the review, with how long it has been.
  Focus means some areas get less; the review makes that a decision instead
  of something noticed a year later. (E6, E8)
- **Simplicity — one place for what you are not doing now.** Dreams to
  weigh, shelved goals, parked ideas and what you let go were split across
  two screens and two rows in More. Parked ideas now live on the dream board,
  under the goals waiting their turn; the old path redirects. (S6, S9)
- **UI — a shelf of finished goals, and rings that draw in.** Vision ends
  with the goals already finished, as covers with their proof photo — a goal
  that leaves focus no longer leaves the board. The day's rings draw
  themselves in on arrival, one a beat after the other. (U3, U5)

### Loop 19 — floor and ceiling, a second tap before deleting, a clean launch

Research this loop: Vincent's floor and ceiling ("your ceiling doesn't
matter if you can't hit your floor" — the floor is the win, the ceiling is
the bonus), Clear's two-minute rule, Nielsen's error-prevention heuristic,
and Apple's guidance on launch screens.

- **Effectiveness — a day can reach the ceiling.** A non-negotiable with a
  good-day version shows a "Ceiling" chip once its floor is ticked. Tapping
  it records that today went further; the floor tick is the win either way,
  and un-marking the ceiling never clears the day. Ceiling days are counted
  on the item's history. (E3)
- **Simplicity — nothing permanent on a single tap.** Deleting a goal with
  every step under it, a step, a habit and its history, a non-negotiable, a
  direction, a life area or a program was one tap with no way back. Each now
  arms on the first tap ("Tap again to delete") and goes through on the
  second. No dialog to read. (S7)
- **UI — launch screens.** An installed app opened on a white flash before
  its first paint. There is now a launch image — the rings on the app's dark
  ground — for each current iPhone size. (U9)

### Loop 20 — lead measures, and dates in one tap

Research this loop: 4DX's second discipline (act on the lead measures — the
repeated actions you control — not the lag measure you are waiting on),
Acuff's "guaranteed goals" (an effort count rather than an outcome), the 12
Week Year's twelve-week horizon, and Hick's law on how long a choice takes.

- **Effectiveness — "What moves it."** A goal now shows the habits that
  feed it: how many times this week, how many in all, and the last seven days
  as bars. A step is finished once; these are what the weeks are made of, and
  a habit can be added toward the goal right there. On Today, a habit with no
  cue of its own says which goal it is for. (E4, E7)
- **Simplicity — the dates people mean.** Step and goal dates get quick
  picks — This week, Next week, This month, 12 weeks, No date — beside the
  native picker, computed on the device at the moment of the tap. (S2, S9)
- **UI — a week in seven bars.** Each feeding habit draws its last seven
  days: met, asked-and-open, or not asked. (U7)

### Loop 21 — end the day on a win

Research this loop: Kahneman's peak-end rule (a day is remembered by its
best moment and its last), Vincent's gratitude practice and the "three
nightly wins" several teachers share, Hardy's Gain over Gap, and Sunsama's
and Things' evening shutdown.

- **Effectiveness — "What went right today?"** From late afternoon the last
  group on Today becomes "Close the day" and asks for one thing that went
  right, which goes on the stack as a win. Once one is written the heading
  reads "Day closed on a win". The day ends on what worked, in your own
  words. (E8)
- **Simplicity — the Big 3 picker is one row.** Three empty dashed slots
  took as much room as three chosen ones. The open slots are now drawn inside
  a single row, so the habits below are a thumb's reach sooner. (S2)
- **UI — a screen that knows the time.** Headings and prompts on Today
  change with the hour, in the user's own time zone. (U9)

### Loop 22 — the big one, and a list in the day's order

Research this loop: Itzler's Misogi (one year-defining thing: hard, earned,
dated), 4DX's first discipline (focus on the wildly important — one, at most
two), Keller's "one thing", and Fogg on anchoring habits to the order a day
actually runs in.

- **Effectiveness — one goal can be the year's big one.** A goal in focus
  can be marked as the one that would define the year. It wears the mark,
  takes a taller cover, and leads the board, Today's covers and the review.
  Marking another moves the title — there is only ever one. *(Database: a
  `keystone` boolean on `goals`, default false.)* (E5, E9)
- **Simplicity — the daily list is in your order.** Daily items appeared in
  the order they were created. Each row's sheet now has Move earlier / Move
  later, so Today reads top to bottom the way the day goes. (S4)
- **UI — a mark and a hierarchy.** A gold "The big one" chip, and a board
  where the most important goal is visibly the largest thing on it. (U2, U3)

### Loop 23 — wins you can go back to

Research this loop: the science file on accountability (make it optional,
and about progress done rather than intentions announced — Gollwitzer's work
on stated intentions; Matthews' weekly progress reports), Itzler's life
résumé, and how Strava and Day One treat an entry as something you return to.

- **Effectiveness — send the week to someone.** A closed review offers one
  optional button that opens the system share sheet with the week in three
  lines: the score, the win, the change. It reports what was done; nothing is
  posted anywhere by the app. (E6)
- **Simplicity — a win opens.** A hand-written win could only be deleted, or
  given a photo from a button in its row. Tapping a win or a finished goal now
  opens it: the photo large, add or replace it, and for a win its title, note,
  life area and date — with the delete behind a second tap. The list defaults
  to Highlights (what was finished and what was written down) with Everything
  one tap away, and "Show earlier" reaches the whole record. (S5, S8)
- **UI — highlights first.** The recent list had become eleven daily ticks a
  day; the things worth reading back were buried under them. (U2)

### Independent review (between loops 23 and 24)

The whole diff since the loops began was handed to a separate reviewer with
no stake in it, asked for correctness defects only. It returned fifteen, all
of which are fixed:

| # | Defect | Fix |
| --- | --- | --- |
| 1 | **The passcode gate was bypassed by the shared layout.** The add sheet lives in the layout the unlock screen also uses, so life areas and goal titles were in the unlock page's payload and four write actions were callable there without the passcode. Introduced in loop 8. | The layout loads and renders nothing about the board until the request is let in, and **every server action now checks the gate itself** before doing anything. Verified with a passcode set: the unlock page carries no board data and an anonymous action call is refused. |
| 2 | The add-win sheet closed on submit, so a failed save was reported inside a closed sheet; a failed photo could lead to a duplicate win on retry. | The sheet closes after the save lands; a photo failure no longer fails the win. |
| 3 | "Move later" re-inserted the open row, stranding its sheet so the row could not be reopened. | Reordering closes the sheet; a sheet left open but no longer modal resets itself. |
| 4 | A tall sheet was lifted by the keyboard but not shortened, pushing its header off-screen. *(Needs a device to confirm.)* | The sheet's height now subtracts the keyboard. |
| 5 | A screen left open past midnight wrote to — and could un-tick — yesterday. | The app re-reads the current screen whenever it returns after a minute away (loop 24). |
| 6 | History paging had no unique tiebreaker; totals could wobble past 1,000 rows. | Paged queries order by date, then id. |
| 7 | A week with nothing asked was stored as 0%. | Stored as no score. |
| 8 | "Came back" was awarded for a win back-dated during set-up. | Comebacks are counted from days something was ticked. |
| 9 | One failing push subscription aborted the whole reminder run. | Each device is tried on its own. |
| 10 | "Every ring closed" fired with the Big 3 ring empty. | It needs all three; otherwise it says one ring is left. |
| 11 | A step marked done on a past day left no trace on that day. | It is filed under the day it happened. |
| 12 | Early-week review looked back at a week with nothing in it. | It looks back only at a week that had activity. |
| 13 | The Big 3 cap could be exceeded from two other screens. | The cap is enforced where steps are picked, on the server. |
| 14 | The reminder switch could read "On" with nothing saved on the server. | The subscription is re-saved on every visit. |
| 15 | Archiving a habit from Daily setup could not be undone from there. | Archived habits are listed with "Bring back". |

**Afterwards, at the owner's request, the passcode gate was removed
altogether** (see "No gate" below), which supersedes fix 1: there is no
unlock screen and no passcode check any more.

Also fixed from its notes: a habit added in the evening started "tomorrow"
because the database's date is UTC; and a tapped notification now opens the
right screen even when it cannot steer an existing window.

### Loop 24 — rest on purpose, and always current

Research this loop: Sharif & Shu on planned slack, Gentler Streak's rest
days and Duolingo's streak freeze for illness and travel, Breines & Chen on
self-compassion and re-engagement, and the UI report's note that an installed
web app is resumed, not reopened.

- **Effectiveness — Pause.** Sick, travelling, resting: pause through a date
  (up to a month). A paused day is not asked for — it spends no reserve and
  ends no run — and anything ticked on one still counts. Today shows the
  pause with a Resume button, the second-ask nudges go quiet, and no reminder
  is sent. Past pauses are kept, so a run recounted later still honours them.
  The rule is pure and tested. (E3)
- **Simplicity — nothing to refresh.** Returning to the app after more than a
  minute away re-reads the screen from the server. Today is today, the rings
  are right, and there is no pull-to-refresh to know about. (S10)
- **UI — a pause you can see.** A pause card on Today and a row on More that
  says how long is left. (U9)

### No gate (owner's decision, between loops 24 and 25)

The owner asked for no login and no passcode: open the app and work. The
optional passcode gate is removed outright — the unlock screen, the proxy
that redirected to it, and the check on every server action — so nothing is
asked for even if a passcode is still set on the deployment.

What that costs is stated plainly in `docs/SECURITY.md`: anyone with the
address can read and change the board, so the address is the secret. What
still holds: nothing reaches the database from the browser, RLS denies
everyone, photos are served through expiring signed links, the two machine
endpoints keep their own keys, and the app now asks search engines not to
index it.

### Loop 25 — the long view

Research this loop: Itzler's life résumé ("build your life résumé" — judge a
year by what it held), Hardy's Gap and the Gain measured over a year rather
than a week, Strava's Year in Sport, and Miller's law for how a menu is read.

- **Effectiveness — the year so far.** A page that reads the record as a
  year: what was finished and what was written down, month by month, photos
  first — with a link back to earlier years. The daily ticks are counted and
  left out; this is the page for seeing what the year was actually made of.
  (E8, E9)
- **Simplicity — More in three short groups.** Rhythm (weekly review, daily
  setup), The board (compass, dream board, programs) and Settings (reminder,
  pause) instead of one list with two cards floating above it. (S6, S8)
- **UI — a résumé with pictures.** Month headings, photo tiles two across
  with the win set on them, and a compact dated list for the rest. (U3, U7)

## Checkpoint 1 (after loop 25)

The loops stopped here for the three things a checkpoint is: a full debug, a
feature review, and a fresh round of research against the app as built. The
short version: it works, it is far better than where it started, and two
strict outside reviewers scored it lower than this log had — **UI 6,
Effectiveness 5, Simplicity 5**. Those are the numbers the loops now work
from.

### 1. Full debug

| Check | Result |
| --- | --- |
| Type-check, lint | Clean — no errors, no warnings. |
| Unit tests | 21 pass (run rules, reserve days, pauses, milestones, reminder choice). |
| Production build | Passes; 18 routes. |
| End-to-end, production build, 393×852 | 101 checks pass: every screen in both themes with no console or server errors and no sideways scroll, the old addresses redirecting, then every flow — tick and un-tick, Big 3 pick and finish, the plus in all five modes, a goal from dream to finished, daily setup, weekly review, editing a win, pause and resume, compass. |
| Not checkable here | A real iPhone. Haptics, the keyboard lifting a sheet, safe areas, and whether the evening notification is delivered all still rest on reading the documentation rather than on a device. |

A second independent code review found fifteen defects. All fifteen are
fixed and covered by the run above.

| # | What was wrong | Fix |
| --- | --- | --- |
| 1 | Highlights and the year page read only the newest 200 entries of the record, so on an active board older highlights silently vanished. | Highlights are read from the whole record, paged. |
| 2 | Habit history stopped at the database's 1,000-row page, undercounting long-running habits. | Paged, through one shared helper (`src/lib/paging.ts`). |
| 3 | A pause protected the run but not the rest of the screen: paused days showed as missed in the strip, broke per-item counts, and produced "skipped yesterday" nudges the morning after. | The strip, the per-item counts and the nudges all treat a paused day as rest. |
| 4 | Closing last week's review after the week had rolled over could file the answers under the wrong week, and then showed the new empty week instead of the one just closed. | The review names the week it is closing, and returns to it. |
| 5 | A pause had no upper bound, and starting a second pause discarded the days the first had already covered. | Thirty days at most; days already rested are kept. Tested. |
| 6 | The Big 3 cap counted steps differently from how Today drew them, so a step under a goal no longer in focus could hold an invisible slot. | The cap counts exactly what Today shows. |
| 7 | Reopening a step finished on a past day left it filed under that day. | It returns to the pool. |
| 8 | Naming "the big one" cleared the old one before setting the new; a failure in between left none. | Set first, clear second. |
| 9 | Reordering daily items rewrote every row every time. | Only the rows that moved. |
| 10 | The reminder endpoint would post to whatever address a subscription claimed. | Only the push services browsers actually use, and five devices at most. |
| 11 | Photo uploads accepted an id for a goal or win that did not exist. | The id is checked for shape and existence first. |
| 12 | A phone left open over midnight kept showing yesterday; coming back offline flashed an error. | The screen re-reads at midnight and on return, and waits when offline. |
| 13 | The date field offered due-date choices ("12 weeks") when asking how long to pause. | Its own choices for a pause: tomorrow, three days, a week, two weeks. |
| 14 | Three small deletes went through on a single tap. | Two taps, like the others. |
| 15 | Dead code from features removed in earlier loops (a reading list, an unused week summary, three unused components). | Removed. |

And the "looks broken" list from the interface review, also fixed:

- The tab bar sat flush against both edges of the screen (one utility was
  cancelling another). It is inset again.
- "of 13" collided with the inner ring on the main scoreboard. The hole is
  wider and the label fits.
- Big 3 read 0/2 in the rings and 0/3 beside its heading. One count.
- "The big one" chip was unreadable in the light theme. Fixed gold.
- The first ring in the week strip was sliced by the screen edge. It fades.
- The seven-day bars on a goal's feeders were close to invisible. Height
  carries them now, not a faint tint.
- Two milestones wore the same camera. Each rung of a ladder now carries its
  number.
- "Highlights" appeared twice, as a heading and directly under it as a
  choice. The heading is "The record".
- A single photo or finished goal sat half-width beside a hole. A lone tile
  takes the row.
- A truncated subtitle on More; placeholders in the weekly review that read
  as answers already given; a "Mark the whole goal finished" button that
  looked switched off; a daily count on Daily setup that disagreed with
  Today without saying why.

### 2. Feature review

What the app does, and the verdict on each part.

| Part | Verdict |
| --- | --- |
| Today: rings, strip, one list, Big 3, wins field, evening close | The core. **But it measures taps on a list, not movement on a goal**, and on an overloaded board the rings cannot close. First priority. |
| The run with reserve days, pause, welcome back | Earning its place; the best-grounded part of the app. |
| Per-item streak flames and the per-item history screens | Contradict the run. A classic streak on every row is the thing the run was built to replace. Cut or redraw. |
| "Skipped yesterday" nudges | Right idea, wrong at volume: on a long list most rows carry one. One nudge, not six. |
| Vision: covers, North Star, dream board, finished shelf | Earning its place; needs to become a board (several goals to a screen), and a goal needs a number. |
| Goal: why, obstacle, plan, steps, feeders | Sound. The plan fields are optional free text, which is the weakest form of the strongest idea. |
| Three checks, "blocked by", the mini tier | Rarely needed; candidates to fold away. |
| Wins: level, run tiles, heatmap, milestones, photos, year, list | Too many sections for one screen. Levels count ticks; milestone ladders overlap. Trim toward four sections. |
| Weekly review | Exists, but **does not produce the week**: nothing chosen in it appears on Today. Too long; the only button is far below the fold. |
| Evening reminder | Unverified on a device, and the same words every night. |
| Programs, Compass (directions, life areas, Strava) | The owner's own earlier features. Kept, out of the daily path. |
| Plus button, sheets, optimistic taps | Earning their place. |

Missing, in order of expected effect: habits that are "N times a week"
rather than daily; a one-time "right-size the day" pass when a board is over
its own limits; a number on each goal; weekly commitments that the review
sets and Today shows; a named person the week is sent to; the board visible
without opening the app; a twelve-week season that ends in a re-choice.

### 3. Fresh research, against this design

Written up in full, with sources and what was and was not verified, in
[`docs/research/04-checkpoint-1.md`](research/04-checkpoint-1.md). What it
changes:

- **The risk is a list that reports failure daily.** Interviews with people
  who quit a habit app: they stopped opening it when they were not doing the
  behaviours and "didn't want to face up to" it — and then stopped all of
  them. The habits that survived were specific, easy, and attached to
  something already happening. An overloaded daily list is itself a cause of
  leaving.
- **Stopping is normal, and usually not final.** The design problem is the
  way back, not only prevention.
- **Game elements dip at about week four** and recover later. The mechanics
  cannot be what holds someone through weeks four to ten.
- **A reminder buys an open, not retention**, and the same message wears
  out. Send on state, vary the words, and stop after silence.
- **If-then plans: most people skip them when optional, a vague one is worse
  than none, and picking from a list beats writing.** One good plan tied to
  a daily moment, kept for a long time.
- **A weekly plan of about eight minutes** — three goals, a cue, one
  obstacle and its if-then — reduced unfinished work in a field experiment.
  Start of the week, short, ending in something visible during the week.
- **The source system's own objection**: daily contact with the board
  "without needing another app". The board should be visible without
  opening this one.

### Scores at Checkpoint 1

| Category | Baseline | Independent, strict, after loop 25 |
| --- | --- | --- |
| Effectiveness | 2.0 | **5** |
| Simplicity | 1.5 | **5** |
| UI | 2.0 | **6** |

The app's score is the lowest of the three: **5 out of 10**. Twenty-five
loops moved it from 2 to 5. The scorecard's checks stay, but from here a
point is only counted when a reviewer who did not build the feature agrees.

### Agenda for loops 26 to 50

1. **A winnable day.** Habits as "times a week"; a right-size pass for a
   board over its limits; one nudge at most; the scoreboard's centre says
   the floor is held.
2. **Goals measured, weeks planned.** A number per goal; the review sets up
   to three commitments and one if-then plan, and Today shows them.
3. **The way back.** Varied reminder words, quiet after silence, a lighter
   restart; the board as an image for the lock screen.
4. **Fewer things.** Row flames and per-item history redrawn or removed;
   Wins to four sections; Today toward two groups; fewer nouns.
5. **A drawn game.** A larger ring hero with a "won" state; rows that show
   their own week; the run as a chain; real badges; a board that is a board;
   one job per colour; a smaller type scale; the weekly review as paged
   steps.

## Loops, continued

### Loop 26 — a day that can be won

Research this loop: the Checkpoint 1 findings on overload (people stop
opening an app that shows them failing, and take every habit down with it);
Beshears et al. 2021 on flexible routines beating rigid ones; Strava's weekly
goal and Gentler Streak for how a weekly target is drawn; and a read of the
owner's actual board — five floor items and six habits, all six marked
"every day", none with a cue. On that board the day asked for fourteen
things, the rings could not close, and most rows opened the morning with
"skipped yesterday".

- **Effectiveness — a habit can be "times a week".** A habit is now every
  day, on set days, or one to six times a week on whichever days they turn
  out to be. A times-a-week habit sits on Today every day as an offer, with
  its week drawn beside it (two of three), and joins the day's count only
  when it is done — or when the week is running out and today is needed to
  reach the number. Early in the week with days in hand, the Habits ring
  reads "On track" and is closed. Meeting the week's number says so once.
  The rule is pure and tested; the strip, the weekly score and the review
  all use it. One additive column, `habits.weekly_target`. (E2, E3, E10)
- **Simplicity — one sheet to right-size, one nudge, no streak machinery.**
  While more than three habits ask every day, Today leads with one card:
  a sheet listing each with Daily, 2×, 3×, 4×, 5× — workouts start on 3× —
  and one save. "Skipped yesterday" is said on the first open row it applies
  to and nowhere else. And the per-item streak, longest streak, days missed,
  consistency percentage and streak chart are gone: an item's history is one
  screen, the same for a habit and a floor item, made only of things that
  happened. (S4, S8, S9)
- **UI — rows that show their own week.** Each daily row ends in seven small
  marks for the last seven days, or pips for the week's target, in the
  colour of the ring it feeds — the list reads as a scoreboard. The history
  screen leads with days done, this week as seven circles, the last twelve
  weeks as bars and the months as a calendar, all in green with nothing
  drawn for a day that didn't happen. The wall of red is gone. (U2, U7)

Verified: 31 unit tests (ten new, for the weekly rule); 110 end-to-end
checks on a production build, including setting a habit to twice a week,
right-sizing five habits in one save, and the day's count moving only when
an offer is taken up.

### Loop 27 — a review that produces the week

Research this loop: Uhlig et al. 2023 (a Monday planning form of about eight
minutes — three goals, a cue, one obstacle and its if-then — cut unfinished
work, and the benefit ran through the contingency plan); the 4DX weekly
cadence (report on last week's commitments, make new ones); the 12 Week
Year's score (planned things done, not things ticked); and the Checkpoint 1
finding that an if-then box left optional and blank is skipped by most, and
that picking a plan beats writing one.

- **Effectiveness — commitments, and a plan, that follow you into the
  week.** The review now ends in up to three commitments: one step per goal,
  picked from its open steps or written on the spot. They sit in Today's
  Big 3 all week as offers — done on any day, counted on the day they are
  done — beside the plan written for the week's likeliest obstacle. The next
  review opens on how many were kept. Scorecard check E6 ("produces next
  week's plan") was being claimed; now it is true. One additive column,
  `goals.committed_week`. (E4, E6, E7)
- **Simplicity — four steps, mostly taps.** One long form with its only
  button far below the fold became four short screens: the week, the win
  (tap one of the week's highlights), what got in the way (tap one of six,
  and a plan for it arrives already written, to edit rather than compose),
  and the commitments. A closed week is a summary with one way back in to
  change it. (S5, S8)
- **UI — a ritual with a shape.** Progress bars across the top, one question
  to a screen, the button always in reach; the week's bars in green; the
  closed week as a card of its answers and commitments that is also what
  gets sent. (U2, U4)

Verified: 119 end-to-end checks on a production build, including the whole
review from open to closed, a step written inside it, re-opening a closed
review, and a commitment offered on Today moving the day's count and the
week's when done.

### Loop 28 — a number on the goal, and a day that looks won

Research this loop: 4DX's "from X to Y by when" and its rule that the
scoreboard shows the lag measure beside the lead; Acuff's effort counts
("150 workouts", cut in half if needed); Locke and Latham on feedback
against the goal being what makes a goal work; Apple Fitness's closed rings
and Gentler Streak for a day having a visible finished state; and the
Checkpoint 1 note that Today stacked up to four cards above the first row.

- **Effectiveness — one number per goal.** A goal can be given a measure:
  how many, of what. It is counted with a tap on the goal, or by the goal's
  own habits — every day one of them is done adds one, from the day it is
  switched on. The number leads the goal's cover on the board and its own
  page; steps ticked over steps written, a denominator you make up, is now
  only the stand-in. Pure and tested (`src/lib/measure.ts`); additive
  columns on `goals`. (E4, E10)
- **Simplicity — one notice at most.** Above Today's scoreboard there is now
  a single slot, filled by the most useful thing: setting up, a pause, a
  welcome back, right-sizing the week, or the weekly review — never a stack
  of them. (S2, S8)
- **UI — the scoreboard says where the day stands.** The card leads with a
  headline — "Floor first", "2 to go", "Floor held" — instead of ending in a
  small sentence. When the floor is held the centre of the rings becomes a
  check, the card takes an ember edge and glow, and when every ring closes
  the check turns gold. A won day now looks different from an open one.
  (U2, U5, U6)

Verified: 35 unit tests (four new, for the measure); 123 end-to-end checks
on a production build, including giving a goal a number, counting it by tap
and by habit, and the board showing it.

### Loop 29 — the way back, and a Wins screen in four parts

Research this loop: the micro-randomised trial in which an evening
notification made an open 3.5 times more likely but did nothing for how
long people stayed (Bell et al. 2023); Duolingo's finding that a template
loses effect the more recently it was used (Yancey and Settles 2020); the
interview work showing reminders create dependency rather than habit
(Renfree et al. 2016); Attig and Franke on abandonment usually not being
final; and, for the screen, the Checkpoint 1 critique of the game layer as
"told rather than drawn".

- **Effectiveness — a reminder that reads the room.** It names the smallest
  thing that would count (the first floor item, in its bad-day version).
  Four wordings rotate so no two nights are the same. After three quiet
  days it stops — a nightly message into silence is noise, then guilt — and
  one message goes on the next Monday: "New week. One thing. Everything you
  banked is still there." None of it is framed as a loss, and a test holds
  that. (E3, E8)
- **Simplicity — Wins in four parts.** Nine sections became four: what has
  been stacked, the last seventeen weeks, what has been earned, and the
  record. The level card and three run tiles are one card; photos and the
  year sit inside the record; "Remember this" and "Where it came from" are
  gone from here (the first already appears on Today when it is needed).
  The ladder of milestones for the count of wins is removed — the level
  already is that ladder. (S6, S8)
- **UI — a game layer that is drawn.** The level is a gold shield with its
  number. Every milestone is on one shelf as a badge: a hexagon for runs, a
  shield for finished goals, a tile for days, a lens for photos, each with
  the number it took; those not yet earned are the same shapes embossed with
  how far along they are. The heatmap is green, names its months, and
  outlines today. (U6, U7)

Verified: 38 unit tests (the reminder rule's eight among them); 123
end-to-end checks on a production build. Still not verifiable here: that a
notification actually arrives on an iPhone.

### Loop 30 — a moment to hang it on, and a dream board with pictures

Research this loop: the if-then findings from Checkpoint 1 — fewer than one
in five people write an implementation intention when it is optional, a plan
with no specific situation does worse than no plan, and choosing a situation
from a list beat writing one (Cooke, McEwan and Norman 2022; the 2025
plan-quality trial); Stawarz et al. 2015 on event-based cues building
automaticity where reminders do not; Fogg's anchors; and the interface
critique's verdict on the dream board ("no imagery on the dream board; five
ember buttons").

- **Effectiveness — "when" is a pick, and the floor needs one.** A daily
  item's cue is now chosen from the moments that already happen — after I
  wake up, after coffee, after drop-off, at lunch, when I get home, after
  dinner, before bed — with a box for one of your own. A floor item cannot
  be added without one. On the owner's real board not one of eleven daily
  items had a cue; the empty optional box was the weakest way to ship the
  strongest idea in the app. (E7)
- **Simplicity — one tap per dream.** Each dream was a card with a "weigh
  it" pill and two buttons, and focus was a list with a Shelve button per
  row. Now a dream is a tile, and everything that can be done with it —
  weigh it, bring it in (or choose what makes room), set it aside, open it —
  is in its sheet. (S5, S9)
- **UI — a dream board that looks like one.** Dreams are two-up covers in
  their life area's colour (or a colour of their own until they have one);
  focus is three square covers with an open place drawn where there is room,
  and a gold edge on the one that is over. (U3, U8)

Verified: 125 end-to-end checks on a production build, including that a
floor item is refused without a cue and saved with a picked one, and the
whole dream-to-focus path through the new sheet.

### Loop 31 — the board, where you will actually see it

Research this loop: the source system's own argument — discipline is "daily
contact with the life you're building, without needing another app" — which
Checkpoint 1 recorded as the one objection the app had no answer to; the
evidence that a cue you meet in the world beats a reminder you are sent
(Stawarz et al. 2015); how wallpapers are laid out around the iOS clock and
the two bottom buttons; and the interface critique of Vision ("one goal per
screen is a feed, not a board") and of the goal page ("leads with a nag and
hides the next step").

- **Effectiveness — the board on the lock screen.** One tap on Vision draws
  the board as a picture sized for an iPhone: the North Star, the goals in
  focus as their covers with their numbers, and the floor — the top third
  left clear for the clock. On a phone it goes to the share sheet to be
  saved; elsewhere it is shown in place to be saved by hand. It is the one
  screen looked at a hundred times a day, and it needs no app opened.
  (E9)
- **Simplicity — a goal page in the order it is used.** The cover, then the
  goal's number, then its steps, then what moves it, then why — instead of
  a large "quiet" card and the plan standing between the cover and the next
  step. A quiet goal now asks in one line with three answers: still on,
  shelve, smaller. (S2, S8)
- **UI — Vision is a board.** The big one (or the first) runs across the
  top; the rest sit two to a row with their progress and next step, so
  everything in focus is on one screen. "Quiet" is a plain grey note, not a
  gold warning on every card. (U2, U3)

Verified: 129 end-to-end checks on a production build, including the
picture being drawn (a real PNG) and shown, the board's layout, and a quiet
goal recommitted in one tap. Not verifiable here: that the iPhone share
sheet accepts the picture after the moment it takes to draw — if it does
not, the app falls back to showing it in place.

### Loop 32 — someone who gets the week, one word per thing, one job per colour

Research this loop: Harkin et al. 2016 (monitoring progress works better
when it is reported to someone); the weekly accountability meeting at the
centre of both 4DX and The 12 Week Year; Itzler's "tell your friends";
Gollwitzer 2009 for the caveat — announcing an intention can stand in for
doing it, so what is sent reports what was done; Miller and the Checkpoint 1
count of roughly twenty-five nouns to learn; and the critique's finding that
"gold is the warning colour" in an app that also uses gold for what is
earned.

- **Effectiveness — a named person.** The week can be given one recipient:
  a name, and optionally a number. A closed week then leads with "Send the
  week to Sam" — with a number it opens a message already written and
  already addressed; without one, the share sheet. It carries the score,
  the win, the plan and the commitments. Still one tap and still skippable.
  (E6, E8)
- **Simplicity — one word per thing.** "Floor" had been both the list of
  daily must-dos and each item's small version, and the same items were
  also "non-negotiables". Now the list is the floor, an item is a floor
  item, and its two versions are "bad day" and "good day". The dream board
  has one door (from Vision) instead of two. (S4, S6)
- **UI — gold means earned.** Gold had been doing two jobs: marking what was
  earned (the level, a ceiling reached, a remembered win, the big one) and
  warning (a nudge, an idle program, unused money, a goal over the focus
  cap). The warnings are now plain weight and neutral colour; gold is only
  ever something you got. (U1, U8)

Verified: 130 end-to-end checks on a production build, including naming a
person and the message link being addressed to them.

### Loop 33 — change the ask, not the effort

Research this loop: Fogg's order of fixes when a behaviour is not happening
(check the prompt, then make it easier, and only then look at motivation);
Acuff on cutting the goal in half and on "hiding places"; the Lift
interviews, in which a list that kept showing failure was what people
stopped opening (Renfree et al. 2016); and Apple's large-title navigation
bar for how a sub-screen keeps its way back in reach.

- **Effectiveness — one question for what keeps slipping.** A daily item
  missed five times more than it was done in a finished week — or a
  times-a-week habit that did not happen once — gets one question in the
  weekly review, with what happened stated plainly ("happened 2 of 7
  days"): keep it, make it smaller (a floor item gets a two-minute version;
  a habit gets a weekly number), or let it go. The answer is applied when
  the week is closed. Until now the same nudge simply repeated each morning.
  A floor item that is let go is kept and can be brought back from Daily
  setup. (E3, E6)
- **Simplicity — settings that fit a screen.** A goal's settings no longer
  carry the three "is it the right goal?" questions (those are asked where
  the decision is made, on the dream board), and "does something have to
  happen first?" waits behind a tap unless it is in use. (S5, S6)
- **UI — a bar that stays.** Every sub-screen has a bar across the top that
  stays put as the page scrolls: the way back at the leading edge, the
  goal's settings at the trailing one. At the top of a page it is clear;
  as the large title scrolls away the bar takes a blurred ground and the
  screen's name fades into it — driven by the scroll position itself, with
  a plain fixed bar where the browser cannot do that. (U4, U5)

Verified: 132 end-to-end checks on a production build, including the
question appearing for a habit done two days in seven and its answer
changing the habit.

### Loop 34 — a season with an end

Research this loop: The 12 Week Year (a year is too long to feel; twelve
weeks keeps the end in sight, and week thirteen is for looking back);
Itzler's "add one every quarter"; Vincent's ninety days; Dai, Milkman and
Riis on the fresh-start effect of a new period; the finding that the pull of
game elements dips around week four and recovers later (Rodrigues et al.
2022), which argues for a horizon that is itself the thing being counted;
and the owner's own history — several goals dropped in one batch as "feels
forced", which is what drift looks like without a set point to choose again.

- **Effectiveness — twelve weeks, then choose again.** A season starts on
  this week's Monday with whatever is in focus. Vision carries it as twelve
  marks; Today's date line says "Week 5 of 12". Its page reads the record —
  wins, days shown up, reviews closed, weekly commitments done, goals
  finished — and at the halfway week asks whether these are still the right
  three. When it ends, the page becomes the look back and the choice: keep,
  shrink or set down each goal, then start the next. A closed season is
  kept and listed. Pure rule, seven tests. (E4, E6, E10)
- **Simplicity — a shorter Today.** A floor already held when the screen
  opens folds to one line ("Floor held · 5/5"), so what is still open is on
  the first screen instead of a scroll away; it never folds under a finger.
  And the "did something else?" field no longer sits at the foot of Today
  all day — the plus is the one way to add a win — appearing only when it
  has a job of its own: closing the day in the evening, or filling in a day
  gone by. (S2, S3)
- **UI — a horizon you can see.** The season bar: twelve segments, the ones
  behind you filled, this week lit, on Vision and on the season page above
  the goals as covers. (U2, U7)

Verified: 45 unit tests; 138 end-to-end checks on a production build,
including starting a season, the week showing on Today and Vision, and a
restart keeping the season before it.

### Loop 35 — still want it, and a run you can see

Research this loop: Goff's habit of quitting something every Thursday and
Acuff's three dials (cut it, give it longer, or let it go) for choosing
before a goal goes stale; self-concordance (Sheldon and Elliot 1999 —
recalled, not re-read): goals still wanted are the ones that keep getting
effort; Streaks and Gentler Streak for how a run is drawn rather than
stated; and the interface critique's verdict on Programs ("six tiles", "the
scolding lines").

- **Effectiveness — "still want it?", every week.** In the review's last
  step each goal in focus carries a "Set down" beside its name. One tap and
  it goes back to waiting its turn when the week is closed, its commitment
  with it; a second tap keeps it. The owner's last batch of dropped goals
  were all marked "feels forced" — this asks before it gets that far. And
  the run chip never reads zero: with no run standing it says "Day 1", what
  today would be. (E4, E6)
- **Simplicity — Programs in three figures.** Six tiles became three (money
  running, not opened, stopped), and the lines that scolded — "it's a
  receipt", "what is it for?" in red — are plain statements. (S6, S8)
- **UI — the run as a chain.** In the week strip a day that counts is
  joined to the next one that does: a solid link between two days done, a
  dotted blue one where a reserve day held it. The run is a thing you can
  see growing, and a reserve day is visibly what kept it. (U6, U7)

Verified: 140 end-to-end checks on a production build, including setting a
goal down from the review and finding it shelved when the week closes.

### Independent review (after loop 34)

Two reviewers who had not built any of it looked at the app as it stood
after loop 34: one scored the product and interface, one hunted bugs in the
nine loops since the checkpoint.

| Category | Checkpoint 1 | After loop 34 |
| --- | --- | --- |
| Effectiveness | 5 | **6.5** |
| Simplicity | 5 | **6** |
| UI | 6 | **7** |

The app's score is the lowest of the three: **6**. What they said still
separates it from a 10, and what loops 36 to 50 work from:

- **Effectiveness.** Two definitions of a won day (the run counts one tick;
  the scoreboard said "won" only at a full floor). Existing items never got
  cues or bad-day versions. The level counts daily ticks, which contradicts
  "nothing is awarded for a tap". Nothing anchors the weekly review. A day
  can be held for weeks with no goal moving.
- **Simplicity.** Too many words for the same act (shelve, set down, not
  now, waiting, drop, let go, archive). The same count printed three times.
  Back goes to a fixed parent rather than where you came from. The dream
  board has five sections. The review is not a focused flow.
- **UI.** The lock-screen picture is partly unreadable. The score card was
  a widget rather than the screen. Covers without photos are
  interchangeable. Twenty-six type sizes. Locked badges vanish in the dark
  theme; text ghosts through the bars.
- **The game.** "A good scoreboard for showing up, not yet a game for
  hitting goals": make the week the level you play, move the level onto
  goal movement, and put reserves and the next rung on Today as objects.

The bug hunt found eighteen defects, two serious; they are fixed in the
commit after loop 36 and listed there.

### Loop 36 — one definition of the day, and a scoreboard that is the screen

Research this loop: the reviewers' first finding in each category; Apple
Fitness for a ring that is the screen rather than a widget on it; and the
rule this app already states — a day counts if anything at all was done.

- **Effectiveness — one definition of a day.** The run has always counted a
  day on its first tick, but the scoreboard only said "won" when every
  floor item was done — rare on a floor of five. Now they agree: nothing
  done reads "Floor first — one tap and today counts"; one tick reads "2 to
  go — today counts already, now hold the floor"; a held floor points past
  itself, "now the one thing that moves a goal", instead of declaring the
  day won with no goal touched. (E1, E3, E5)
- **Simplicity — each count said once, and what is open comes first.** The
  folded floor no longer repeats the count the scoreboard shows; a goal's
  cover carries steps done only until the goal has a number of its own, and
  the Steps heading no longer repeats it. Floor rows still open lead the
  list, in an order fixed when the screen opens so a row never jumps from
  under a finger. The notices above the scoreboard are one line each. (S2,
  S8)
- **UI — the scoreboard is the screen.** The rings are larger and centred,
  the state is a headline beneath them, and the three counts are tiles
  under that. A closed ring no longer shows a seam at twelve o'clock, and
  the held state — a thicker ember edge and a glow from the top — reads in
  the light theme as well as the dark. The first thing to tick is still on
  the first screen. (U2, U5)

Verified: 140 end-to-end checks on a production build.

### The eighteen defects from the review after loop 34

All fixed; the two serious ones have end-to-end checks of their own.

| # | Severity | What was wrong | Fix |
| --- | --- | --- | --- |
| 1 | High | Changing a closed review un-committed any step already finished, so "1 of 3 done" became "0 of 2" and the closed week's list shrank as steps were done. | Only open commitments are replaced; finished ones stay, count toward the three, and are listed struck through. |
| 2 | High | A times-a-week habit read "happened 0 of 3 times" in any review done before Sunday, with "let it go" one tap away. | Nothing is judged until all seven days are in; a paused week and a habit that ended mid-week are not judged at all. |
| 3 | Medium | The lock-screen picture had no dark scrim behind its text. | Edges named explicitly (the renderer ignores `inset`); a heavier scrim on photos. |
| 4 | Medium | The picture's overlay scrolled with the page instead of covering the screen. | A native dialog, above everything, closed by Escape. |
| 5 | Medium | A closed week's score changed after it was saved, when a slipping item was let go. | A closed week shows the score it was closed on. |
| 6 | Medium | Restarting a season lost its name and filed a season with an end date in the future. | The name carries over; a season is filed for the days it ran; restarted in its first week, nothing is filed. |
| 7 | Medium | A "when" picked for one new item carried into the next. | The picker clears with its form. |
| 8 | Low | "1,000" as a target removed the goal's number; a removed number came back at its old count. | Commas and spaces accepted; nonsense changes nothing; a removed number resets. |
| 9 | Low | Days left in the week counted rest days and days after a habit ends; "today keeps the week at 3" on a Sunday with none done. | Only days it can still happen on are counted, and the row says "one today still counts" when the number is out of reach. |
| 10 | Low | Un-ticking a week's commitment turned it into one of today's Big 3. | It goes back to being the week's offer. |
| 11 | Low | The folded floor's state leaked from one day to another. | Each day is its own panel. |
| 12 | Low | A commitment outside a goal's first three steps counted toward the three but could not be seen. | A chosen step is always shown; ones that cannot be shown are not carried. |
| 13 | Low | "Prune inbox" and "Brunch" were guessed to be runs. | Whole words only. |
| 14 | Low | Someone who had never logged anything got a reminder every night for ever; the record was read once per device. | Treated as long away: one a week. Read once per time zone. |
| 15 | Low | Unchecked input: the size of a count change, what could be committed to, a malformed week in the address. | Clamped, restricted to steps under goals, and validated. |
| 16 | Low | Long titles clipped on the picture; emoji needed a font fetched mid-render; a fourth goal was dropped. | Text is fitted and stripped of emoji; all goals in focus are drawn. |
| 17 | Low | Focus was lost when the floor unfolded; review steps were not announced. | Focus moves to what was revealed; each step opens at its top with its heading focused. |
| 18 | Low | A list rebuilt for every log line; logs re-filtered for every habit. | Built once. |

### Loop 37 — a moment for everything already there, and a Back that goes back

Research this loop: the reviewer's finding that nine of eleven daily items
had no cue because the question was only asked of new ones; Stawarz et al.
2015 and the plan-quality trial on why the cue is the part that matters;
Apple's navigation rule that Back returns to where you were, not to where a
screen is filed; and the note that two goals in one life area were "the same
tile".

- **Effectiveness — a moment for every item that has none.** One sheet on
  Today lists each daily item without a "when" and offers the same seven
  moments as chips; one save ties them all. Asked once, skippable per item.
  The strongest technique in the app now reaches the items that were there
  before it was asked for. (E7)
- **Simplicity — Back means back.** A habit opened from Today returns to
  Today, and its Back button says "Today"; opened from Daily setup it says
  and does that. Arrived at directly, a screen falls back to its parent.
  (S7, S10)
- **UI — covers with faces of their own.** A cover with no photo is dressed
  one of four ways — the angle of its colour, where its light falls, where
  its symbol sits — fixed by the goal, so two goals in one life area no
  longer look identical. The last tile of an odd row takes the row on the
  board and the dream board, and sideways rows of chips fade at their edge
  instead of ending in a cut. (U3, U9)

Verified: 149 end-to-end checks on a production build, including moments
saved to a floor item and a habit in one pass, and Back naming and
returning to the screen it was opened from.

### Loop 38 — a level that moves when a goal does

Research this loop: the reviewer's quote back of this app's own rule
("nothing here is awarded for tapping") beside the code that added one to
the level for every floor tick; self-determination theory on rewards that
track the task rather than the outcome; and the count of words in use for
the same two acts.

- **Effectiveness — wins are things finished, not things ticked.** The
  level used to rise with every daily tick, which made it a reward for
  tapping and let it climb for weeks with no goal moving. A win is now a
  step or goal finished, or something written down; the level counts those,
  on a ladder sized for them. Daily ticks still do what they are for — they
  count the day, feed the run and fill the heatmap. The weekly review and
  the season count wins the same way. (E8, E10)
- **Simplicity — one word per act.** Shelve, set down, not now and "waiting
  their turn" are all **set aside**. Drop, archive and let go are all **let
  go**. Delete is delete. A tile that has been set aside says so instead of
  asking to be weighed again. (S4, S8)
- **UI — badges you can read and ask.** A badge not yet earned was nearly
  invisible in the dark theme; it now has a ground of its own in both.
  Tapping any badge says what it is and how far off, and the shelf opens on
  the nearest one still ahead. The tab bar and the bar on sub-screens are
  more opaque, so text no longer ghosts through them. (U6, U10)

Verified: 47 unit tests; 150 end-to-end checks on a production build.

### Loop 39 — a week you close, and a season you fill in

Research this loop: the reviewer's finding that at week five of a season no
review had been closed and nothing anchored one; Uhlig et al. 2023 on a
weekly plan working when it has a fixed slot; the 12 Week Year's score being
commitments kept rather than items ticked; and the suggestion to "make the
week the level you play".

- **Effectiveness — the review has a slot, and leads with what was
  chosen.** On Sunday and Monday evenings a review that is waiting is what
  the reminder is about, whether or not the day is counted; on Today it
  comes ahead of the one-time passes. Inside, the first thing shown is the
  commitments — "2/3 commitments done", each named — and the daily score
  follows. (E6)
- **Simplicity — the review is one thing, start to finish.** No tab bar or
  plus floats over it; the way out is the bar at the top. Back and Next sit
  at the foot of the screen however long a step is, and each step opens at
  its top. (S2, S5)
- **UI — a season you fill in.** The season is now a board of twelve weeks.
  Closing a week's review stamps it — solid, with the score it closed on
  and a pip for each commitment, kept or not. A week gone by without one
  stays plain. On Vision the season's bar fills the same way: by weeks
  closed, not by time passing. (U6, U7)

Verified: 48 unit tests; 152 end-to-end checks on a production build.

### Loop 40 — the quiet goal, in front of you

Research this loop: the reviewer's finding that a day could be held for
weeks with two goals untouched for eighty and a hundred days; goal-gradient
work (Kivetz, Urminsky and Zheng 2006 — recalled, not re-read) on effort
rising as a marked point nears, and why sub-goals help long pursuits; and
"move the level onto goal movement and draw each goal as a path".

- **Effectiveness — the goal that has gone quietest gets the first slot.**
  When nothing has been picked for today, Big 3 opens on the goal in focus
  that has gone longest with nothing finished, with its next step and one
  button: "Do it today". A goal with no next step is asked for one. The
  floor being held no longer hides a goal that is not moving. (E1, E4)
- **Simplicity — one wall of dreams, one way to add.** Dreams not yet
  weighed and dreams set aside are one grid, each tile saying which it is.
  The parked-ideas list lost its own add field — the plus parks an idea,
  like everything else — and only appears when there is something in it.
  Five sections became three. (S3, S6)
- **UI — a goal's number as a path.** The line toward a goal's number is
  marked at a quarter, half, three quarters and the end; the marks behind
  you are ticked, the next is ringed, and the line says how far it is
  ("three quarters at 30 — 10 to go"). Arriving at one is marked the moment
  the count lands on it. A long count now has places to get to. (U2, U6)

Verified: 51 unit tests (stages among them); 153 end-to-end checks on a
production build.

### Loop 41 — the run as an object, and one type scale

Research this loop: Apple's own type ramp (caption 11, footnote 13, subhead
15, body 17, titles at 20 and up) as the scale an iPhone app is read
against; the reviewer's count of twenty-six sizes; and "put reserves and the
next rung on Today as objects".

- **Effectiveness — the run shows what protects it and what is next.** The
  run chip on Today now carries the week's two reserve days as tokens —
  whole while in hand, hollow once spent — and a line along its foot filling
  toward the next run length that is marked (3, 7, 14, 30…). What had been a
  sentence on another screen is on the first one, as a thing. (E3, E10)
- **Simplicity — one type scale.** Twenty-six sizes became six for text —
  11, 13, 15, 17, 20, 24, the steps iOS uses — plus the large numbers on
  scoreboards. They are defined once, by redefining the framework's own
  size names, so no screen can drift to a seventh. (S9)
- **UI — a fully closed day is gold.** In the week strip a day on which
  everything asked for was done is drawn as a gold disc rather than an
  ember one: gold is what was earned, and that is the day that earned it.
  (U6, U8)

Verified: 153 end-to-end checks on a production build.

### Loop 42 — what the app says, held to what the app believes

Research this loop: the reviewer's list of places where the app's words
contradicted its own rules; the evidence behind those rules (loss-framed
prompts raise opens and lower how people feel about returning — the reason
the run has reserve days at all); WCAG's contrast and zoom requirements;
and the reviewer's "looks unfinished" list.

- **Effectiveness — a small version for the floor that was already there.**
  The one-time pass that ties items to a moment now also asks each floor
  item with no bad-day version for one ("on a bad day, just…"). On the real
  board one floor item of five had one; a floor is only a floor if it
  survives the worst day. (E3, E7)
- **Simplicity — the words agree with the rules.** "Every day, no
  exceptions" (in an app built on reserve days) is "every day, as small as
  it needs to be". Programs no longer opens with "buying it was the easy
  part", money is not "parked", and a date that has passed is stated in
  plain weight rather than painted red. The review's second step is "The
  win", and it is five minutes everywhere it is mentioned. Nine ember "add a
  when" chips on Daily setup are a quiet "no moment yet". (S8)
- **UI — the unfinished edges.** Pinch-to-zoom is allowed again and
  placeholder text meets contrast. The week strip shows seven whole days
  with no sliver of an eighth. The heatmap's outlined squares are explained
  ("reserve"). History screens lose the chip that repeated their heading,
  hide the "week met" key when no week was, and link to where the item is
  changed. Vision says "4 · room for 3" when focus is over. The year page
  no longer shows an all-time figure under a year's heading. (U9, U10)

Verified: 153 end-to-end checks on a production build.

### Loop 43 — tomorrow, lined up tonight; and the states nobody visits

Research this loop: implementation intentions again — a decision made the
night before is one the morning does not have to make (Gollwitzer; the
weekly-planning field experiment's "steps with a cue"); Martell's and
Hyatt's planning the next day before ending this one; the peak-end rule
already behind the evening close; and a pass through the states the tests
do not normally reach: a brand-new empty board, twelve days away, and a
season that has ended.

- **Effectiveness — tomorrow starts with one thing.** In the evening, when
  Today asks what went right, it also offers the one thing tomorrow could
  start with — a commitment still open, else the quiet goal's next step —
  and one button lines it up. Tomorrow's Big 3 opens with it already there.
  (E1, E5)
- **Simplicity — nothing at zero, in the places it had crept back.** An
  empty Wins screen showed "0 wins stacked" over three more zeros; it now
  says "Your first win goes here" and what makes one. A finished season
  with no reviews showed twelve tiles reading "Not closed" — twelve small
  failures; a week gone by now says what it held ("5 days") or nothing, and
  figures at zero are left out. (S7)
- **UI — found in the state pass.** The weekly review's step heading drew a
  focus ring on arrival; it is focused only on a change of step, and never
  ringed. "Set it down" on the season page is "set it aside", like
  everywhere else. (U9)

Verified: 155 end-to-end checks on a production build, including the
evening state, tested in whichever time zone it is evening in when the
checks run.

### Loop 44 — what today asks, and only that

Research this loop: the bug reviewer's note that Today read the whole habit
log three times; Doherty's threshold (a response inside 400 ms keeps
attention; a slow screen is one that gets opened less); Hick's law and
progressive disclosure for a list that should show what is owed first; and
task significance — a step labelled with what it is for gets done more
readily than one that is only a title.

- **Effectiveness — every step says what it is for, and the screen stays
  fast.** Each Big 3 row names the goal it moves, where it used to name
  only a life area. And the habit log is read once per screen and shared —
  Today's list, the run, the heatmap and a goal's number had each been
  reading all of it — so the app does not slow as the record grows. (E2,
  E4)
- **Simplicity — offers folded to one row.** Weekly habits with days in
  hand are an offer, not an ask, and there can be five of them. They are now
  one row — "5 more on offer this week" — until wanted. Today's list shows
  what today asks. (S2, S4)
- **UI — Programs rows like every other row.** The disclosure arrow is at
  the trailing edge, and a finished program says "Finished", not "No
  sessions logged". (U9)

Verified: 156 end-to-end checks on a production build.

### Loop 45 — the reason beside the step, and no dead end offline

Research this loop: WOOP and self-concordance again — the "why" does its
work at the moment of resistance, not on a settings page; Vincent's daily
contact with the life being built; and what an installed app owes when
there is no connection (Apple's guidance: never leave someone on a system
error they cannot act on).

- **Effectiveness — the why, where it is needed.** When Today puts a quiet
  goal's next step in front of you, the goal's own "why" is quoted beside
  it — the sentence written for exactly the moment a step is being put off.
  (E7)
- **Simplicity — no dead end offline.** With no connection, opening a
  screen used to end in the browser's error page. It now lands on a plain
  page of the app's own — "You're offline. Your board is safe" — with one
  button to try again. Only that one page is stored; the board itself is
  always read fresh. (S7)
- **UI — the strip at the foot of Today says how far along.** "What it's
  for" leads with the big one, and each cover carries a thin line for its
  number or its steps, so the vision seen every day also shows movement.
  (U2, U3)

Verified: 157 end-to-end checks on a production build, including going
offline and landing on the app's own page.

### Loop 46 — a finished step says what it moved

Research this loop: goal-gradient again — the pull rises when what is left
is visible ("2 steps to go" does more than "done"); the progress principle
(Amabile and Kramer: the most motivating event in a working day is visible
progress on something that matters); and a visual pass over every screen
in both themes after twenty loops of change.

- **Effectiveness — a finished step names its goal and what is left.**
  Ticking a Big 3 step now says "Win stacked — Plan the trips: 2 steps to
  go", or "that was its last step" when it was. Finishing a step used to
  say nothing unless it was the first or last tick of the day; it is the
  one tap that moves a goal, and it now says how far. (E4, E8)
- **Simplicity — a week's figures without the zero.** With wins now
  meaning things finished, a quiet week showed "0 wins" in its summary. A
  figure at zero is left out, here as everywhere else. (S7, S8)
- **UI — a visual pass.** Every main screen was looked at again in both
  themes after the changes since the last checkpoint; what it found is
  fixed in this loop and the two before it. (U9)

Verified: 158 end-to-end checks on a production build.

### Loop 47 — the way into focus, a shorter habit form, a heatmap you can use

Research this loop: the reviewer's conditions for the next point in each
category; WOOP (wish, outcome, obstacle, plan) as the minimum a goal needs
before it is worth a place; the plan-quality finding that a picked,
specific plan beats a blank one; and progressive disclosure for a form
whose last four fields are almost never changed.

- **Effectiveness — a goal earns its place in focus.** Bringing a goal into
  focus now asks for whatever it lacks of three things: its first step, why
  it matters, and what will be done when the likeliest obstacle turns up —
  picked from five, with a plan that arrives already written. If focus is
  full, the same form names the goal that makes room (or says it will be
  carried anyway). A goal no longer enters focus as a title and a picture;
  on the real board one of four had neither a first step nor a why. (E4,
  E5, E7)
- **Simplicity — a habit in four fields.** Name, when, how often, toward.
  Times a day, time of day, life area and an end date wait behind "More
  options". (S5, S8)
- **UI — a heatmap that is read and used.** The rows are labelled by
  weekday, the months sit over the right columns, and any square in the
  last thirty days opens that day to be filled in. (U7)

Verified: 161 end-to-end checks on a production build, including a goal
refused entry until it has its three answers.

### Loop 48 — a week that always gets closed

Research this loop: the reviewer's condition that a review be closed "in at
least three of four weeks, helped by a two-minute quick close"; BJ Fogg's
point that a behaviour survives by having a version small enough for the
worst day — the same floor-and-ceiling idea, applied to the review itself;
and the grouped-list pattern iOS Settings uses for rows that are set once.

- **Effectiveness — a floor for the review.** The review's first screen
  now has a small second way out: "Short on time? Close the week as it
  stands". One tap closes the week on its score, stamps it on the season
  and keeps next week's commitments as they were. The full five minutes is
  the ceiling; this is the version that survives a bad Sunday. (E3, E6)
- **Simplicity — More in two lists.** Rhythm (the weekly review, daily
  setup) and Settings (compass, programs, the reminder, pause) — where
  there had been three groups, one of them holding two unrelated screens.
  (S1, S6)
- **UI — settings rows like every other row.** The reminder and pause were
  two loose cards under a heading; they are rows of the same grouped card
  as the links above them. (U1, U9)

Verified: 163 end-to-end checks on a production build.

### Loop 49 — what comes next, and when it was earned

Research this loop: the "what the hell" gap after a finish — the moment a
goal is done is when the next one is easiest to choose and most often
isn't; Itzler's "add one every quarter"; and the reviewer's note that
badges had no dates.

- **Effectiveness — an open place is said out loud.** When there is room
  in focus and something waiting, Vision's dream-board row reads "A place
  is open in focus — 3 waiting, choose what comes in". Finishing a goal now
  points at starting the next. (E4, E5)
- **Simplicity — one door into focus.** A goal that had been set aside
  could be put straight back from its own page, skipping the three answers
  every other goal is asked for. It now goes back the same way as any
  other: from the dream board. (S3)
- **UI — badges with their dates.** Tapping an earned badge says when:
  "30 days in — showed up on 30 days, earned Fri, Oct 30". The record is
  read for the day the thirtieth day, the third goal or the fifth photo
  happened. (Runs have no single day to give.) (U6)

Verified: 52 unit tests; 163 end-to-end checks on a production build.

### Loop 50 — the week's commitment, in the reminder

Research this loop: the same finding that has shaped every reminder
decision here — a notification buys an open, so it should be about the
thing most worth opening for; the 4DX observation that commitments slip
from Thursday on, when the week still looks long; and a last pass for dead
code and for the newest screens in the dark theme.

- **Effectiveness — the reminder names what the week is still owed.** From
  Thursday to Saturday, on an evening when the day is already counted and a
  commitment for the week is still open, the reminder is about that: "Still
  open this week — 'Book the permit'. Tomorrow could start with it." An
  uncounted day still gets the smallest ask first; Sunday and Monday still
  belong to the review. (E6)
- **Simplicity — nothing left over.** A search for anything exported and
  used nowhere found one helper; it is now what the goal's cover uses to
  describe its number, rather than a second copy of the same sentence.
  (S9)
- **UI — the newest screens, in the dark.** The season board, the way into
  focus and the goal's path were checked in the dark theme; nothing needed
  changing. (U1)

Verified: 53 unit tests; 163 end-to-end checks on a production build.

## Stop at loop 50

The loops stopped here on the owner's instruction. The final debug and the
audit — the independent scores (Effectiveness 7.5, Simplicity 7, UI 8;
overall 7), what was fixed, what has not been verified, and what still
separates the app from a 10 — are in [`docs/AUDIT.md`](AUDIT.md). Loop 51
does not begin until the owner says so.
