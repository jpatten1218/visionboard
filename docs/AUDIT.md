# Audit after loop 50

Written when the loops stopped, at the owner's instruction, after loop 50.
Loop 51 has not been started.

## Where it stands

**7 out of 10**, by a strict independent review — not the 10 that was asked
for.

| Category | Start | After loop 25 | After loop 34 | After loop 50 |
| --- | --- | --- | --- | --- |
| Effectiveness | 2.0 | 5 | 6.5 | **7.5** |
| Simplicity | 1.5 | 5 | 6 | **7** |
| UI | 2.0 | 6 | 7 | **8** |

The app's score is the lowest of the three. The scores from loop 25 on were
given by reviewers who had not built any of it and were asked to be strict;
the starting scores are the builder's own reading of the owner's "2 out of
10".

The reviewer's answer to "is it far enough along to stop looping?" was
**yes**. Their reasoning: the marginal loop is now polishing screens nobody
has lived in; ten more would buy about half a point per category; and every
question above an 8 can only be answered by using it on a real phone for
real weeks.

## What it is now

- **Today** — a three-ring scoreboard that is the screen; a floor that
  folds away once held; Big 3 that opens on the week's commitments or the
  goal that has gone quietest; habits that can be "three times a week" and
  are offers until the week needs them; the run with its two reserve days
  and next rung; one notice at a time.
- **Vision** — a board: the big one across the top, the rest two to a row,
  each with its number; a twelve-week season; one tap to put the board on
  the lock screen.
- **A goal** — a number drawn as a path with four stages, steps, the habits
  that move it, and a why. It cannot enter focus without a first step, a
  why and a plan for its likeliest obstacle.
- **The weekly review** — four short steps or a one-tap quick close; ends
  in up to three commitments and one if-then plan that sit on Today all
  week; can be sent to one named person.
- **Wins** — a level that counts things finished or written down (never
  daily ticks), a seventeen-week heatmap, badges, the record and the year.
- **Around it** — a reminder that reads the situation and goes quiet after
  silence; pause; an offline page; both themes; six type sizes.

## Final debug

| Check | Result |
| --- | --- |
| Type-check, lint, formatting | Clean |
| Unit tests | 53 pass |
| Production build | Passes |
| End-to-end, production build, iPhone-sized, both themes | 164 of 164 pass |
| Every screen on an empty board | Clean |
| Every screen after twelve days away, season over | Clean |
| Every screen while paused | Clean |
| Live database | Has every column and table the code reads |

The final review found no serious defect, one medium and six small ones.
Fixed before this audit was written:

| Severity | What was wrong | Fix |
| --- | --- | --- |
| Medium | A goal read as "quiet for 106 days" however much its number moved. | Counting one more, or a habit pointed at the goal being done, is movement. |
| Low | A closed review showed the score it closed on above counts recounted since. | A closed week shows "Closed on 71%" and not the live counts. |
| Low | A review closed on Saturday froze a six-day score. | A score is kept only once the week is over. |
| Low | Bringing a goal into focus could add its first step twice, or set one aside and bring nothing in. | Safe to run twice; brings in before it sets aside. |
| Low | "Committed for this week" on an old review meant some other week. | Named by its dates. |
| Low | Picking a step for a day did not check what it was given. | Checked. |

Still open, and known:

- **The level can fall** if a win is deleted, and a badge's date can shift
  if history is edited. Both are recounted from the record rather than
  stored.
- Three small truncations and look-alike covers on goals without photos
  (see below).

Also added during the debug: **"Send a test now"** on the evening reminder,
so delivery can be checked on the phone itself.

## What has not been verified — and cannot be from here

Everything below rests on documentation and a desktop browser sized like an
iPhone, not on a phone:

- **Whether the evening reminder arrives.** It needs three settings on the
  deployment (see the README) and the app installed to the home screen.
  Nobody has seen one delivered.
- **Haptics.** The tick on check-off uses a technique reported to work on
  iOS 18 and later; untested.
- **Keyboard, safe areas, standalone mode, motion at 120Hz, the share sheet
  accepting the lock-screen picture.** Fallbacks exist; none have been seen
  on a device.
- **Any of the behaviour-change claims.** They are design claims backed by
  research; none has a week of real use behind it.

## What still separates it from a 10

**More building could fix:**

1. The four goals already in focus were never asked for a first step, a
   why or a plan — the new gate applies to goals coming in. One has had no
   first step for over a hundred days.
2. The reminder goes at one fixed hour, not one the owner chose.
3. Covers without photos are still close to interchangeable; three of four
   goals in focus have no photo.
4. It is still a lot of ideas at once: floor, habits, Big 3, commitments,
   offers, dreams, parked ideas, weighing, season, compass, programs. Some
   could go.
5. With the floor held, the step the headline points at is below the first
   screen.

**Only real use can show:**

1. Whether the reminder arrives, and whether it helps.
2. Whether the week actually gets closed, three weeks in four.
3. Whether a floor of five survives, or needs to be three.
4. Which screens are never opened (Programs, Compass and parked ideas are
   the likely ones) and can be removed.
5. How it feels in the hand.

## Before using it

1. **It is live.** On 30 November 2026 this work was merged into `main`
   and deployed. `main` had meanwhile gained a daily quote as the opening
   screen; that was kept. The app opens on the quote, and one button leads
   to Today at `/today`. The older board that sat at `/board` is replaced
   by Today, and that address now leads there. The lock-screen picture
   moved to `/lock-screen`.
2. **The live database has already been changed**, in ways that only add: new empty columns for a habit's weekly number, a step's
   committed week, a goal's number, and (earlier) a goal's why and plan, a
   review's answers, a cue, the big one, and a table for reminder devices.
   Nothing was removed or rewritten.
3. **There is no login**, by choice: anyone with the address can read and
   change the board.
4. Add it to the home screen, turn on the reminder and press **Send a test
   now**.
5. Let the three one-time passes run on Today as they appear: close out
   last week, give each habit its weekly number, give each item a moment.
6. Bring the board inside its own rules: three in focus, a first step on
   each.

## If the loops resume

In order: the reminder's hour; photos asked for at the gate into focus;
put existing goals through the gate; cut what three weeks of use show is
never opened; store the highest level reached.
