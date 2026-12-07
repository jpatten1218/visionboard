# Vision Board

An iPhone-first goal app built on Matt Vincent's Functional Vision Board:
a few goals in focus, the next step toward each, and a daily floor that
holds on a bad day. Next.js on Vercel, Postgres on Supabase.

How it got here — the research behind each decision, the scorecard it is
judged by, and what every improvement loop changed — is in
[`docs/LOOP-LOG.md`](docs/LOOP-LOG.md). Where it stands after fifty loops —
scored by an independent review, with what is and is not verified — is in
[`docs/AUDIT.md`](docs/AUDIT.md).

The app opens on one quote for the day, with a single button through to
Today. The four tabs are everything behind that.

## The four tabs

| Tab | What it is for |
| --- | --- |
| **Today** | The daily loop. Three rings — Floor, Big 3, Habits — a strip of the last fourteen days, and one list to tick. Opens on a five-step guide when the board is empty, on "Welcome back" after time away, and on the weekly review when one is due. |
| **Vision** | The board. The North Star, then the goals in focus as covers — the big one across the top, the rest two to a row — each with its number and next step. One tap draws the board as a picture for the lock screen. |
| **Wins** | The record, in four parts: wins, level and run; a 17-week heatmap; milestones as badges; and the record itself — photos, the year, and the list. |
| **More** | The slow-moving parts: weekly review, daily setup, compass, programs, the evening reminder and pause. (The dream board and parked ideas are reached from Vision.) |

The plus beside the tab bar adds anything — a win, a step, a daily item, a
goal, a parked idea — from any screen.

## The rules it runs on

- **The floor comes first.** A day counts if anything at all was done, and
  every daily item can carry a bad-day version. The day after a miss, that is
  the version it asks for.
- **A workout is three a week, not seven.** A habit is every day, on set
  days, or a number of times a week. A times-a-week habit is offered every
  day and only asked for when the week is running out — as many left as days
  left — so the day can be won without doing all of them.
  (`src/lib/habits.ts`)
- **A run, not a streak.** Two reserve days a week carry the run through a
  missed day. A third miss ends it, and takes nothing with it: days banked
  and best run only ever grow. (`src/lib/momentum.ts`)
- **Three in focus, three a day.** Bringing a fourth goal into focus asks
  which one makes room (it can be overridden, and the board says so when it
  has been). Today has three slots for work that moves
  a goal.
- **The review produces the week.** Four short steps — the score, the win,
  what got in the way and the plan for it, then up to three commitments, one
  per goal. The plan and the commitments sit on Today all week, and the next
  review opens on how they went.
- **Twelve weeks, then choose again.** A season runs from a Monday for
  twelve weeks. Today and Vision say which week it is; at the end there is a
  look back at what it held and a fresh choice — keep, shrink or swap each
  goal — so a goal is set down on purpose rather than by drift.
  (`src/lib/season.ts`)
- **A goal has a number.** "37 of 150 workouts", "3 of 4 trips booked":
  counted with a tap, or by the goal's own habits. It leads the goal's cover;
  steps ticked is only the stand-in until a goal has one. (`src/lib/measure.ts`)
- **A goal earns its place.** It comes into focus with a first step, a why
  and a plan for its likeliest obstacle, or not at all.
- **Every goal has a next step and a plan.** Why it matters, what will get in
  the way, and what you will do when it does. A goal that has gone quiet asks
  for a decision: still on, shelve, or make it smaller.
- **Levels and milestones are facts.** A win is a step or goal finished, or
  something written down; the level is a count of those. A daily tick is
  showing up — it counts the day and feeds the run, not the level. A
  milestone is something true about the record. Nothing is awarded for a
  tap, nothing is random, and a missed day takes nothing away.
  (`src/lib/milestones.ts`)
- **Universal goals can never be completed**, and **nothing leaves the parked
  list until a goal is finished.** Both are enforced, not suggested.

## Setup

### 1. Supabase

Project `visionboard` already exists (`hrhsgmqrsmyqayzlnvbt`, us-east-1) with
the schema and data applied. The migrations are recorded in the project's
migration history; `docs/LOOP-LOG.md` notes each column and table the
improvement loops added (all additive and nullable).

### 2. Environment variables

Copy `.env.example` to `.env.local` for local work, and set the same in
Vercel under **Settings → Environment Variables**:

| Variable | What it is |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://hrhsgmqrsmyqayzlnvbt.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → `service_role`. **Secret** — never prefix it with `NEXT_PUBLIC_`. |
| `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` | Optional. Without them the Strava section says so and syncs nothing. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET` | Optional — the evening reminder. See below. |

### 3. Run it

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

`npm run icons` regenerates the app icons after editing `public/icon.svg`.

### 4. The evening reminder (optional)

One notification in the evening, and only when it would help: it is sent if
today has not been counted yet or a weekly review is waiting, and not
otherwise. It names the smallest thing that would count, the words change
from night to night, and after three quiet days it stops — one message goes
on the following Monday, asking for less. To turn it on:

1. Generate a key pair and set the two values as
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`:

   ```bash
   npx web-push generate-vapid-keys
   ```

2. Set `CRON_SECRET` to any long random string. Vercel sends it with the
   scheduled call, which is how `/api/reminders` knows the caller.
3. Redeploy, open the installed app, switch on **More → Evening
   reminder**, and press **Send a test now** to see one arrive. iOS only delivers web notifications to an app that has been
   added to the home screen.

The schedule is in `vercel.json`: `30 0 * * *` is 00:30 UTC, which is 6:30pm
Central in winter and 7:30pm in summer. Change the hour to suit. Without the
keys the endpoint answers 404 and the setting says reminders are not set up.

## iPhone notes

Open the deployed URL in Safari, then **Share → Add to Home Screen**. It
launches without browser chrome and draws around the notch and the home
indicator.

- Form fields are 16px, which is what stops Safari zooming the page on focus.
- `viewport-fit=cover` is set, with `env(safe-area-inset-*)` padding on the
  floating tab bar, every screen and every sheet.
- A dark band the height of the status bar keeps the clock readable on the
  light theme, where iOS draws it in white.
- Tap targets are at least 44pt; anything tappable has a press state.
- Pinch-to-zoom is left on, and text is set in six sizes.
- Sheets are native `<dialog>` elements that drag down to dismiss and lift
  above the keyboard.
- Check-offs give a haptic tick on iOS 18+ and vibrate on Android.
- Offline, a screen that cannot be loaded becomes a plain "You're offline"
  page of the app's own; nothing else is cached, so the board is never stale.
- Motion respects **Reduce Motion**: the confetti is skipped and the words
  stay.

## Security

There is no login and no passcode: the app opens straight into Today. That
means **anyone with the address can read and change the board**, so the
address is the secret — keep it to yourself. Nothing reaches Supabase from the
browser, RLS denies the `anon` role outright, photos are served through
expiring signed links, and the app asks not to be indexed.
[`docs/SECURITY.md`](docs/SECURITY.md) has the full picture and how to put a
gate back.
