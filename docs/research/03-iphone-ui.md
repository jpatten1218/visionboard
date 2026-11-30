# UI research: turning a document-style goal/habit PWA into a visual, gamified iPhone app

Researched 2026-11-30. Target: Next.js 16.3.1 (App Router) + Tailwind v4 PWA, installed to the iPhone home screen, iPhone 15 and newer, iOS 18 / 26 (and now 27).

**How to read the evidence labels**

- **[V]** — I opened and read this source in this session; the claim is taken from it.
- **(unverified)** — from prior knowledge, or from a weak/secondary source (forum comment, vendor marketing, a search snippet). A URL is given where one exists, but treat the claim as something to confirm before relying on it.
- **[local]** — verified against the Next.js docs bundled in this repo at `node_modules/next/dist/docs/` (the docs for the exact installed version, 16.3.1).

Things I could not check at all are listed at the end under "Not verified / could not check".

---

## 0. What the app looks like today (read from the repo, for context)

- Six tabs: Board, Today, Evidence, Programs, Parked, Compass (`src/components/tab-bar.tsx`). The code comments that six tabs on a 390pt screen leaves little room for labels.
- Fonts: Inter (sans) + Instrument Serif (headings) via `next/font/google` (`src/app/layout.tsx`).
- Palette: beige `#faf8f5` background, terracotta `#b4552d` accent, dark mode `#0c0b0a`; eight category colours and five "tier" colours already exist as CSS variables (`src/app/globals.css`).
- Already in place: `viewport-fit=cover`, `100dvh` shell, safe-area utilities, `overscroll-behavior-y: none`, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, 16px inputs, `statusBarStyle: "black-translucent"`, a `prefers-reduced-motion` block, `display: standalone` manifest.
- `export const dynamic = "force-dynamic"` in the root layout, and no `loading.tsx` files found. This matters for perceived speed (see C.14).

So the plumbing is mostly right. The gap is visual language, information hierarchy, feedback and reward.

---

# Part A — What the best apps actually do

## A.1 Cross-app patterns (the short version)

1. **The home screen leads with one visual state object, not a list.** Rings (Apple Fitness), three dials (WHOOP), a flame + number (Duolingo), a path with a "you are here" dot (Gentler Streak), a pet (Finch), a coloured timeline (Tiimo, Structured), a grid of big circles (Streaks). Text is secondary.
2. **One daily "minimum success" action** closes the loop, and the reward is delivered *inside* the completion flow, not on a stats page.
3. **Celebration is tiered.** Routine completion gets a small tick/haptic; milestones get the full-screen moment. Duolingo reserves its big animation for milestone days.
4. **Forgiveness is built in and automatic.** Streak freezes that deploy without being asked (Duolingo), pausing rings for up to 90 days (Apple), rest days that keep the streak (Gentler Streak), no penalty at all (Finch). The only app here that actively punishes misses is Habitica.
5. **Big rounded numerals, saturated colour on dark, generous radii.** Colour encodes category or state; grey uppercase micro-labels are almost absent.
6. **Input happens in a bottom sheet from a single prominent "+"**, not in inline disclosure forms.
7. **A daily ritual frames the day** (Sunsama plan/shutdown, Finch "Start Today" mood check, Things "This Evening").

## A.2 App by app

### Duolingo
- **Leads with:** the learning path with one obvious next node; a top stat strip with the streak flame + number, gems, hearts/energy.
- **Loop:** push/widget trigger → one lesson → XP + streak increment screen → streak, league position, quest progress and friend streaks raise the cost of leaving.
- **Evidence:**
  - The streak update is part of the post-lesson sequence on the first lesson of the day: XP, small celebration, then a full-screen flame with a counter tick-up. Onboarding ends with the user committing to a streak goal (7, 14 or 30 days) before signup. [V] https://duolingo.deconstructoroffun.com/mechanics/streaks
  - "Special animations are reserved for milestone days only" (7, 30, 100, 365); a regular day gets the standard counter tick. [V] same source
  - Duolingo's own blog: the new streak-extension animation raised the chance a new learner was still active 7 days later by +1.7%; learners can equip up to two Streak Freezes. [V] https://blog.duolingo.com/how-duolingo-streak-builds-habit/
  - The milestone redesign had three goals: make the streak universal, celebratory and shareable; milestones were treated like video-game "power ups" where the character physically changes (the phoenix); it ships with a simple share card. "Timing is everything in animation." (Jan 2022) [V] https://blog.duolingo.com/streak-milestone-design-animation/
  - Freezes are applied silently while the user is away; the user sees a snowflake on the missed day afterwards. Cap is 2 for free users, up to 5 with Streak Society bonuses. An "Earn Back" path restores a broken streak if a few lessons are done soon after. [V] deconstructoroffun (third-party analysis, not Duolingo itself)
  - Widget: the same widget cycles through different character moods as the day runs out, with the streak count always visible. Streak-saver push e.g. "Your 84 day streak ends in 10 minutes." [V] deconstructoroffun
  - Friend Streaks (launched Aug 5 2024): shared streaks with up to five friends; learners with at least one are 22% more likely to do their daily lesson. [V] https://blog.duolingo.com/friend-streak/
  - Friends Quests: weekly random pairing with a friend, five days to finish a shared challenge; counts toward the monthly badge. [V] https://blog.duolingo.com/friends-quests/
  - Leaderboards/leagues: +17% overall learning time and 3x highly-engaged learners. The streak-saver notification was the first big streak win. A copied "moves counter" from a match-3 game did nothing — "we had borrowed successful features from other products, but the wrong way." Push rule: "protect the channel." [V] https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth
  - 7-day streak holders are 3.6x more likely to complete their course; allowing two freezes raised DAU by 0.38%. [V] https://yukaichou.com/gamification-study/master-the-art-of-streak-design-for-short-term-engagement-and-long-term-success/ (secondary, quoting Duolingo)
  - Streak Society is a tiered club for streak holders. [V, fan wiki] https://duolingo.fandom.com/wiki/Streak_Society
  - Daily Quests are three small daily goals with chest rewards feeding a monthly badge; lessons use distinct correct/incorrect sounds and haptics. (unverified — prior knowledge, no source opened)
- **Missed day:** auto freeze → earn-back/repair → reset. Bounded forgiveness.
- **Takeaway for a single-user app:** leagues and friend streaks do not transfer (Duolingo's own lesson about context). The streak-in-the-completion-flow, milestone-only big animation, automatic bounded freeze and streak-at-risk nudge all do.

### Apple Fitness
- **Leads with:** three concentric rings (Move, Exercise, Stand) — "One goal: Close them every day." [V] https://www.apple.com/watch/close-your-rings/
- **Loop:** stand/move reminders → activity → ring fills and closes with an animation → awards "fill the digital trophy case", plus seasonal limited-edition awards and 7-day competitions. [V] same
- **Missed day:** since iOS 18 you can "pause your Activity rings for up to 90 days without breaking your award streak". Ring goals are adjustable. [V] https://support.apple.com/guide/iphone/adjust-your-activity-ring-goals-iph9a08e004e/ios
- **Trends:** compares recent 90 days against the last year with up/down arrows per metric. (unverified — prior knowledge)
- **Takeaway:** three rings is the most copyable device for a goals app — one ring per daily commitment type, "close all three" as the daily win, and a perfect-week badge.

### Strava
- **Leads with:** the activity feed; kudos is a one-tap acknowledgement (14 billion kudos given in 2025). [V] https://press.strava.com/articles/strava-releases-12th-annual-year-in-sport-trend-report-2025
- **Streaks are weekly, not daily** — a week counts if it contains at least one activity. [V, third-party] https://www.pruvi.app/blog/strava-streaks.html
- **Year in Sport:** an annual personalised recap. [V] press release above
- **Trophy case / challenges / PR medals on segments:** (unverified — prior knowledge)
- **Takeaway:** weekly streaks are far more forgiving than daily ones and suit goals that are not daily. An annual/monthly recap is cheap to build from data the app already holds (evidence, proof photos).

### Streaks (Crunchy Bagel)
- **Leads with:** a grid of large circular task icons; the ring around each fills as the task progresses; tap-and-hold to complete. Apple Design Award winner. [V] https://streaks.app/
- Tasks can complete themselves from Health data; progress numbers sit above and below the icon; the Activity Rings task auto-pauses when rings are paused. [V] https://crunchybagel.com/now-available-streaks-10/
- Themes ("A look for every season"), widgets, shared tasks. [V] streaks.app
- Task count limit (12 originally, raised later): (unverified)
- **Takeaway:** a hard cap on active habits and a press-and-hold completion gesture are both deliberate; the app already has a `swipe-to-complete` component in the same spirit.

### Finch
- **Leads with:** the pet, with today's goals beneath it. A "Start Today" button opens a mood check (rain cloud → sunshine) before the list. [V] https://www.yogajournal.com/lifestyle/finch-self-care-app/
- **Loop:** complete a goal → earn energy → the bird goes on an adventure → returns with a story and sometimes a discovery; Rainbow Stones buy outfits and decor. [V] https://finchcare.com/about-finch
- **Missed day:** "no negative enforcement for neglecting tasks, even if I took a week off." [V] Yoga Journal
- Streak repair with stones and a "break" mode that pauses the streak: (unverified — from user comments on a YouTube teardown only)
- **Takeaway:** reward is tied to *something that grows* rather than a number. For an adult goals app the equivalent is a board/garden/constellation that visibly fills in.

### Habitica
- **Loop:** Habits, Dailies and To-Dos give XP and gold → level up, buy gear, collect pets, run party quests.
- **Missed day:** missed Dailies cost HP; at 0 HP you lose a level, all gold, a stat point and a random item. Escape hatches: rest in the Inn (pause damage), or unschedule Dailies. [V] https://habitica.fandom.com/wiki/Death_Mechanics
- **Takeaway:** the counter-example. Punishment needs an explicit pause mechanism or it drives people away during illness/travel.

### Opal
- **Leads with:** a Focus Score and screen-time state on pure black. [V] https://apps.apple.com/us/app/opal-screen-time-control/id1497465230
- **Reward:** 3D "Focus Gems" for milestones, "always on pure black"; the brand kit ships motion clips for Home, Streak and Milestone Gems. [V] https://brandkit.opal.so/
- **Takeaway:** collectible, rendered objects on a black canvas read as premium and adult. A milestone "gem shelf" is a strong pattern for goals achieved.

### Gentler Streak
- **Leads with:** the Activity Path — a band showing a healthy range with your position on it — plus a mascot (Yorhart) and a plain-language daily status such as "You are Spot On" / "Just What You Needed". [V] https://gentlerstories.com/gentlerstreak
- "Rest days keep your streak alive." 2024 Apple Design Award (Social Impact), 2022 Apple Watch App of the Year. [V] https://apps.apple.com/us/app/gentler-streak-workout-tracker/id1576857102 and https://docs.gentler.app/release-notes-and-announcements/gentler-streak-wins-an-apple-design-award-for-social-impact
- App Store editors: "Instead of pushing you to your limits, the app rewards little bits of exercise throughout a day". [V] gentlerstories.com
- **Takeaway:** show a *range* rather than a pass/fail line, and write the status sentence for the user. The app already has `capacity.tsx` and `momentum.tsx`, which map directly onto this.

### Things 3
- **Today** is the daily home: calendar events plus to-dos, "your whole day is laid out before you". **This Evening** is a separate section in the same list. **Magic Plus** is a draggable "+" that inserts an item exactly where you drop it. Projects show **progress pies**. [V] https://culturedcode.com/things/features/
- **Takeaway:** a Today screen split into Now / This Evening, and progress pies on goal cards.

### Sunsama
- "Each day, Sunsama guides you through a step-by-step planning ritual"; a matching daily shutdown; ritual times are set in Settings. [V] https://www.sunsama.com/features/daily-planning-and-shutdown and https://help.sunsama.com/docs/usage-guides/daily-planning/
- Shutdown includes reviewing what was done and a short reflection: (unverified — prior knowledge)
- **Takeaway:** a two-minute full-screen morning "plan" flow and an evening "close the day" flow give the celebration a natural home.

### Structured
- "Structured combines all your tasks and to-dos into a single visual timeline." [V] https://structured.app/
- Coloured icon pills along a vertical line, an inbox, an energy monitor: (unverified — prior knowledge; not on the page I read)

### Tiimo (iPhone App of the Year 2025)
- Apple: "By turning our chaotic calendars into a timeline of soothing colors, Tiimo... made tackling our to-dos a calming activity." Day at a glance is split into morning, day and evening; pinch to switch to a detailed hourly timeline. [V] https://apps.apple.com/us/story/id1847760015 and https://www.tiimoapp.com/
- **Takeaway:** soft colour blocks per time-of-day are what Apple singled out. Two zoom levels of the same day.

### Fabulous
- Positions itself as behavioural-science coaching for habits. [V, search snippet] https://www.thefabulous.co/
- Structured "journeys", illustrated letters, a signed commitment in onboarding, rich illustration and gradients: (unverified — prior knowledge). A critique of its onboarding exists: https://www.thebehavioralscientist.com/articles/fabulous-app-product-critique-onboarding (not opened)

### Way of Life
- A colour-coded day grid: mark each day green or red and "keep your chains going"; a few seconds a day. [V, search snippets] https://wayoflifeapp.com/ and https://apps.apple.com/us/app/way-of-life-habit-tracker/id393159800
- **Takeaway:** the heatmap/chain is the cheapest high-impact visual for history.

### (Not Boring) Habits
- "The app's checkbox is no mere tappable square — it's an interactive event replete with explosive 3D animations, custom sounds, and playful haptics." You must press longer than expected to trigger it. The habit is cast as a journey with levels ("a video game with 66 levels"). 2022 Apple Design Award. [V] https://developer.apple.com/news/?id=9ab1g4r3
- The product page now says the challenge is 60 days. [V, snippet] https://notbor.ing/product/habits
- **Takeaway:** spend the craft budget on the one control used most — the check-off.

### Headspace
- The run streak counts consecutive sessions/days. [V, page description] https://help.headspace.com/hc/en-us/articles/215730567-How-does-the-run-streak-feature-work
- Headspace publishes an article titled "Your Headspace run streak — it's not about the number". [V, title only] https://www.headspace.com/articles/building-a-meditation-practice
- **Takeaway:** show the streak but de-emphasise it in copy; also show totals (total sessions, total minutes), which never reset.

### WHOOP
- Home leads with three dials — Sleep, Recovery, Strain — "Today's scores at a glance. Tap any dial for a deep dive". Below: My Day, My Plan (goal progress), and a customisable My Dashboard of metric tiles you can reorder. Recovery is colour coded green (67–99%), yellow (34–66%), red (1–33%). A streak counter sits next to the profile icon. A "+" action button sits in the bottom bar. [V] https://www.whoop.com/us/en/thelocker/the-all-new-whoop-home-screen/
- **Takeaway:** dials at the top, then user-ordered tiles. Three-state colour coding that the user learns once.

### Oura
- Oct 2024 redesign: three tabs — Today, Vitals, My Health. Today has score shortcuts, a daily highlight, and insights that change through the day. [V] https://ouraring.com/blog/new-oura-app-experience/
- **Takeaway:** a major health app chose three tabs. Today / long-term / profile is enough.

### Copilot Money
- Apple Design Award finalist; "Make every category your own with colors and emojis"; net worth and recurring charges as dedicated views; a "to review" inbox model. [V] https://www.copilot.money/
- Card anatomy (big number, small delta chip, mini chart, category colour dot) and dark-first styling: (unverified — prior knowledge)
- **Takeaway:** every data card is one big number + one comparison + one tiny chart. Emoji + colour per category is an adult-friendly way to add warmth.

### Arc / Amie-style polish
- Spring-driven micro-interactions, hover/press states on everything, sound on completion, command-style quick add, calendar and to-dos in one surface. (unverified — prior knowledge; no source opened)

---

# Part B — Design-system direction for 2025–2026 iPhone apps

## B.1 Liquid Glass (iOS 26) and what it means for a web app

- "Liquid Glass is a dynamic material that unifies the design language across Apple platforms." It "forms a distinct functional layer for controls and navigation elements — like tab bars and sidebars — that floats above the content layer". Explicit rules: "Don't use Liquid Glass in the content layer." "Use Liquid Glass effects sparingly." Two variants, `regular` and `clear`; clear may need a dimming layer for legibility. Appearance changes under Reduce Transparency / Increase Contrast. [V] https://developer.apple.com/design/human-interface-guidelines/materials
- **For the PWA:** glass belongs on the tab bar, the floating add button and sheet chrome only. Cards stay opaque. Do not try to reproduce refraction; a translucent fill + `backdrop-filter: blur() saturate()` + a 1px light inner border reads as "current iOS" at a fraction of the cost. Honour `prefers-reduced-transparency` and `prefers-contrast` with an opaque fallback (media-query support in Safari: unverified).

## B.2 Tab bars

- "Use a tab bar to support navigation, not to provide actions." "It's generally easier to navigate among fewer tabs." Overflow becomes a More tab, which "makes it harder for people to reach and notice content". "Use single words whenever possible." Badges only for critical information. In iOS 26 "A tab bar floats above content at the bottom of the screen" on a Liquid Glass background, can minimise on scroll, and "can include a dedicated search tab at the trailing end". [V] https://developer.apple.com/design/human-interface-guidelines/tab-bars (change log: updated for Liquid Glass July and December 2025)
- A commonly cited rule is five tabs maximum on iPhone. (unverified as a current HIG number — the page I read gives no number, only "fewer")
- **Implication:** six tabs is over the comfortable limit, and an add button *inside* the tab bar is against the stated guidance. The iOS 26 idiom is a floating pill of 3–4 tabs with a **separate** circular action button beside it (the same position the detached search tab occupies).

## B.3 Sheets

- "The system defines two detents: large... and medium is about half". A grabber signals resizability. "Support swiping to dismiss a sheet." "Display only one sheet at a time from the main interface." Cancel leading, Done trailing. [V] https://developer.apple.com/design/human-interface-guidelines/sheets
- iOS 26 sheets being inset from the screen edges at the medium detent with larger corner radii: (unverified — not on the page I read)

## B.4 Typography

- iOS default (Large) Dynamic Type sizes, size/leading in pt: Large Title 34/41, Title 1 28/34, Title 2 22/28, Title 3 20/25, Headline 17/22 semibold, Body 17/22, Callout 16/21, Subhead 15/20, Footnote 13/18, Caption 1 12/16, Caption 2 11/13. Default text size 17pt, minimum 11pt. "Avoid light font weights". Rounded variants of SF exist "to coordinate text with the appearance of soft or rounded UI elements". [V] https://developer.apple.com/design/human-interface-guidelines/typography
- **Web route to real SF:** `font-family: system-ui` resolves to SF Pro on iOS and `font-family: ui-rounded` to SF Pro Rounded, at zero download cost. (unverified this session — https://developer.mozilla.org/en-US/docs/Web/CSS/font-family ; `ui-rounded` has long been Safari-only, so it needs a fallback anyway)
- Dynamic Type on the web: `font: -apple-system-body` makes text follow the user's system text size. (unverified — https://webkit.org/blog/3709/using-the-system-font-in-web-content/ )

### Google Fonts candidates (all unverified this session — characterisations are from prior knowledge; specimen pages at https://fonts.google.com/specimen/<Name>)

| Face | Feel | Typical use / pairing |
|---|---|---|
| Geist | Neutral, technical, crisp; Vercel's face | UI + numerals; pair with Geist Mono for stats |
| Inter / Inter Tight | The default "app" grotesque; Tight is better for headlines | Body in Inter, headlines in Inter Tight 700–800 |
| Manrope | Geometric, slightly rounded, friendly but adult | Works alone across headings and body |
| Plus Jakarta Sans | Warm geometric with character in the heavy weights | Headings 700–800, body in itself or Inter |
| DM Sans | Low-contrast geometric, calm | Body/UI; pair with a display face |
| Outfit | Round geometric, strong big numerals | Display + numerals; body in Inter/DM Sans |
| Sora | Wide, techy geometric | Headlines only |
| Bricolage Grotesque | Expressive variable grotesque with optical sizing, lots of personality | Hero headings + big numerals; body in Inter |
| Nunito / Nunito Sans | Fully rounded terminals, the "Duolingo-adjacent" friendliness | Headings/numerals if you want soft; can read juvenile at body size |

**Recommendation.** The single biggest "document" signal in the current app is the serif heading. Two viable routes:

1. **Native route (preferred for a home-screen app):** body in `system-ui` (SF Pro), headings and all numerals in `ui-rounded` (SF Pro Rounded) weight 700–800 with `font-variant-numeric: tabular-nums`. Costs nothing, matches Fitness/Streaks.
2. **Brand route:** Bricolage Grotesque or Plus Jakarta Sans 700–800 for headings and hero numerals, Inter (already loaded) for body. More distinctive, one extra font file.

Either way: drop uppercase tracked micro-labels as the default label style; use 13pt sentence-case in secondary colour, and let size and weight carry hierarchy.

## B.5 Colour and dark mode

- Contrast minimums: 4.5:1 for text up to 17pt, 3:1 for 18pt+ or bold. "Convey information with more than color alone." [V] https://developer.apple.com/design/human-interface-guidelines/accessibility
- Pattern seen across the apps above: Opal ("always on pure black"), WHOOP, Copilot and Fitness are dark-first with saturated accents; Tiimo, Finch, Gentler Streak and Things are light with soft colour. Both read as modern. What reads as dated is low-saturation beige with thin borders.
- Gamified-but-adult formula (my synthesis, not a sourced rule): near-black or near-white neutral canvas with **no hue of its own**; one brand accent for primary actions; one fixed semantic set (done/at-risk/missed); one hue **per life area** used as a gradient on that area's cards, ring and heatmap; elevation by surface lightness rather than borders in dark mode.
- A practical iOS reason to go dark-first in an installed PWA: `black-translucent` gives white status-bar glyphs, and iOS 26 samples fixed elements and backdrops to tint the top and bottom of the screen (see C.6). A dark canvas hides both problems.

## B.6 Touch targets and reach

- iOS default control size 44×44pt, minimum 28×28pt; about 12pt padding around bezelled elements and about 24pt around bezel-less ones. [V] HIG accessibility page above
- Thumb-zone research (bottom-centre third of a 6.1" screen is the comfortable one-handed zone; top corners are a stretch): (unverified — widely cited from Steven Hoober's observational work, e.g. https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/ , not opened)
- **Implication:** primary actions (add, complete, save) live in the bottom 40% of the screen; top of screen is for reading (title, streak, date). Sheet "Save" buttons go at the bottom of the sheet, full width, 52–56px tall — a deliberate departure from the HIG's top-trailing Done, justified by reach and by the keyboard behaviour in C.9.

## B.7 Motion

- HIG: "Add motion purposefully", "Make motion optional", "Aim for brevity and precision in feedback animations", "generally avoid adding motion to UI interactions that occur frequently", "Let people cancel motion." [V] https://developer.apple.com/design/human-interface-guidelines/motion
- Reduce Motion: tighten springs, replace x/y/z transitions with fades, avoid animating blurs. [V] HIG accessibility page
- Apple's spring guidance (WWDC23 "Animate with springs"): default to bounce 0; about 0.15 is "brisk", 0.3 is "bouncy", and above 0.4 "may feel too exaggerated for a UI element". Springs keep velocity when interrupted, which is why they suit gesture-driven UI. [V] https://developer.apple.com/videos/play/wwdc2023/10158/
- Practical web durations (my recommendation): press feedback 80–120ms; small state change 160–200ms; card/route transition 240–300ms; sheet 350–450ms spring; milestone celebration 600–1200ms, skippable by tap.

## B.8 Haptics

- HIG: use system patterns "according to their documented meanings", "Avoid overusing haptics", "Make haptics optional", prefer short haptics that complement discrete events. Types: notification (success / warning / error), impact (light / medium / heavy / rigid / soft), selection. [V] https://developer.apple.com/design/human-interface-guidelines/playing-haptics
- A web app on iOS gets exactly one haptic — the switch tick (C.7). Design for it: use it on check-off and toggle, and carry the rest with motion and optional sound.

---

# Part C — Making a PWA feel native on iOS

## C.1 Support table

| Feature | iOS Safari support | Evidence |
|---|---|---|
| View Transitions, same-document (`document.startViewTransition`) | **18.0** | [V] https://webkit.org/blog/15865/webkit-features-in-safari-18-0/ |
| Cross-document (`@view-transition { navigation: auto }`), `view-transition-name: auto`, view-transition classes and types, `pageswap`/`pagereveal` | **18.2** | [V] https://webkit.org/blog/16301/webkit-features-in-safari-18-2/ |
| `@starting-style` | **17.5** | [V] https://webkit.org/blog/15383/webkit-features-in-safari-17-5/ |
| `transition-behavior: allow-discrete` | **17.4** | [V] https://webkit.org/blog/15063/webkit-features-in-safari-17-4/ |
| Transitioning `display` | **18.0** | [V] Safari 18.0 post |
| `popover` attribute | **17.0** | [V] stated in https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ |
| `showPopover({ source })` | 18.4 | [V] https://webkit.org/blog/16574/webkit-features-in-safari-18-4/ |
| `<dialog>` / `::backdrop` | 15.4 | (unverified) https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/ |
| `dvh` / `svh` / `lvh` | 15.4 | (unverified) same post |
| `linear()` easing | **17.2** | [V] https://webkit.org/blog/14787/webkit-features-in-safari-17-2/ |
| `<details name>` exclusive accordions | 17.2 | [V] same |
| `<input type="checkbox" switch>` | **17.4** | [V] Safari 17.4 post |
| Haptic tick on that switch | **iOS 18.0** | [V] Safari 18.0 post |
| `content-visibility` | **18.0** | [V] Safari 18.0 post |
| `backdrop-filter` unprefixed | **18.0** (prefixed long before) | [V] Safari 18.0 post |
| `text-wrap: balance` / `pretty` | 17.5 / 26.0 | [V] 17.5 and 26.0 posts |
| `light-dark()` | 17.5 | [V] 17.5 post |
| Scroll-driven animations (`animation-timeline: scroll() / view()`) | **26.0** | [V] Safari 26.0 post |
| CSS anchor positioning | 26.0 | [V] Safari 26.0 post |
| `progress()`, `contrast-color()` | 26.0 | [V] Safari 26.0 post |
| Customisable `<select>`, scroll anchoring, `stretch` sizing | 27.0 (Sep 2026) | [V] https://webkit.org/blog/18325/webkit-features-for-safari-27-0/ |
| Web Push for Home Screen web apps, Badging API, manifest `id` | **16.4** | [V] https://webkit.org/blog/13966/webkit-features-in-safari-16-4/ |
| Declarative Web Push | **18.4** | [V] Safari 18.4 post |
| Screen Wake Lock in Home Screen web apps | works from **18.4** | [V] Safari 18.4 post |
| `navigator.vibrate` | **never** | [V, secondary] https://github.com/ionic-team/ionic-framework/issues/29942 , https://stackoverflow.com/questions/79739427/ ; MDN https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API (not opened) |
| `interactive-widget` viewport key | not in 18/26; reported as implemented in the **iOS 27.3 beta** | [V, bug-tracker comments, Nov 2026] https://bugs.webkit.org/show_bug.cgi?id=259770 |
| VirtualKeyboard API / `env(keyboard-inset-*)` | not supported | [V, secondary] https://www.bram.us/2021/09/13/prevent-items-from-being-hidden-underneath-the-virtual-keyboard-by-means-of-the-virtualkeyboard-api/ |
| `overscroll-behavior` | 16.0 | (unverified) https://webkit.org/blog/13152/webkit-features-in-safari-16-0/ |
| CSS scroll snap | long supported (11+) | (unverified) https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap |
| `enterkeyhint`, `inputmode` | long supported | (unverified) https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/enterkeyhint |
| `prefers-reduced-motion` | long supported | (unverified) https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion |

An iPhone 15 shipped with iOS 17 and can run 18, 26 and 27, so for this user everything in the table up to the 26.0 rows can be used directly; treat 26.0+ rows as progressive enhancement unless the phone is confirmed to be on 26 or later.

## C.2 View Transitions in Next.js 16

- [local] `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`: "View transitions work in the App Router with no configuration. The App Router uses React canary releases, which contain all stable React 19 changes as well as newer features like `ViewTransition`. You do not need to install `react@canary` yourself." Import with `import { ViewTransition } from 'react'`.
- [local] It only animates updates inside a Transition, `<Suspense>` reveal or `useDeferredValue`; plain `setState` does not trigger it. Route navigations are transitions, so it activates on navigation.
- [local] React's integration "uses newer View Transitions API features (transition types and `view-transition-class`)... Some animations may behave differently in Safari. Without browser support, your application works normally". Those two features arrived in Safari 18.2 (table above), so the practical floor is **iOS 18.2**.
- [local] `<Link transitionTypes={['nav-forward']}>` and `router.push/replace` accept transition types, so forward/back can slide in different directions (`03-api-reference/02-components/link.md`).
- [V] React reference: props `name`, `enter`, `exit`, `update`, `share`, `default`; "only one thing with the same name mounted at a time"; a `flushSync` mid-sequence makes React skip the transition; React does not disable animations for reduced motion — you must do it in CSS. https://react.dev/reference/react/ViewTransition
- Whether `<ViewTransition>` is stable in the plain `react@19.2` npm package (outside Next's bundled canary): **not verified** — the reference page I read showed no status banner in the extracted text, and the Next docs describe it as a canary feature. Inside the App Router it is usable today regardless.
- A known iOS annoyance: the system edge-swipe back gesture already animates the page, and a view transition can then play a second time on top. I searched for a current fix and found nothing authoritative. (unverified) Mitigation: keep back-navigation transitions to a short crossfade, or skip them.

## C.3 Bottom sheets: `<dialog>` / `popover` + `@starting-style`

- `<dialog>.showModal()` gives focus trapping, `::backdrop`, Esc/close semantics and top-layer stacking for free; `popover` gives light-dismiss. Animate entry with `@starting-style` (17.5) and exit with `transition-behavior: allow-discrete` on `display`/`overlay` (17.4 / 18.0). [V] versions from the table
- The `overlay` property (keeps the element in the top layer during its exit transition) is, as far as I know, not supported in Safari, so exit animations of top-layer elements may cut short. (unverified) If the exit matters, animate a class first and call `.close()` on `transitionend`.
- Drag-to-dismiss is not built in; implement with pointer events on the grabber/header and a spring back. Use `overscroll-behavior: contain` on the sheet's scroll area so scrolling it does not move the page behind. (the repo already has a `scroll-touch` utility doing this)
- Because a closed `<dialog>`/popover is `display: none`, it avoids the iOS 26 "hidden fixed overlay still tints the chrome" bug described in C.6.

## C.4 Viewport units and safe areas

- Use `100dvh` for the app shell (already done). `svh` for elements that must never be covered, `lvh` for backgrounds.
- `viewport-fit=cover` is required for `env(safe-area-inset-*)` to be non-zero (already set). [V, secondary] https://benfrain.com/ios26-safari-theme-color-tab-tinting-with-fixed-position-elements/
- Dynamic Island iPhones have a top inset of roughly 59pt (62pt on newer Pro models) and a 34pt home-indicator inset. (unverified — prior knowledge) Never hard-code; use `env()`.
- Viewport sizes: iPhone 15 / 15 Pro / 16 are 393×852pt, but 16 Pro and the 17 line are 402×874pt and the large models 430×932 or 440×956. (unverified — prior knowledge) Design fluidly for 390–440pt wide rather than for 393 exactly.

## C.5 Status bar and theme colour in standalone mode

- `apple-mobile-web-app-status-bar-style: black-translucent` makes the status bar transparent with content drawn underneath; glyphs are white. [V] https://danielpietzsch.com/articles/how-to-create-a-blurry-status-bar-for-pwas-on-ios (Sep 2025) and [V, snippet] https://medium.com/appscope/changing-the-ios-status-bar-of-your-progressive-web-app-9fc8fbe8e6ab
- **Consequence for this app:** in light mode on a beige/white background the clock and battery are white-on-light. Whether iOS 26/27 now adapts glyph colour automatically in standalone mode: not verified — check on the device. A dark canvas, or a dark blurred band behind the status bar (`body::before` with `height: env(safe-area-inset-top)`), removes the question.
- The same author believes `apple-mobile-web-app-capable` is no longer needed since iOS 26 but keeps it for older versions. [V] same article. Consistent with: "By default, every website added to the Home Screen opens as a web app" in Safari 26. [V] Safari 26.0 post

## C.6 iOS 26: `theme-color` is ignored, chrome is tinted by sampling the page

- "In iOS26, Safari dropped support for/broke `theme-color`". The tint comes from the body background by default; when a fixed-position element, dialog or popover backdrop is shown, iOS uses *its* background colour for the top and bottom areas — and this reproduces in a home-screen web app on iOS 26.1. Filed as WebKit bug 302272 (duplicate of 300965). The author's gradient workaround "looks horrid". [V] https://benfrain.com/ios26-safari-theme-color-tab-tinting-with-fixed-position-elements/ (Nov 2025)
- Reverse-engineered rules: Safari looks for `position: fixed`/`sticky` elements within about 4px of the top or 3px of the bottom and at least about 80% of the viewport wide, and reads their `background-color` and `backdrop-filter`. Fixed overlays hidden with `opacity: 0; pointer-events: none` are still sampled — hide with `display: none`. Put glass effects on an absolutely-positioned child, not on the fixed element. Set an explicit `background-color` on `html`. Avoid `body { overflow: hidden }`; keep the document scrollable and put `overflow: hidden` on an inner shell. [V] https://1ar.io/updates/safari-26-liquid-glass-web/ (May 2026) — community findings, mostly about Safari tabs; standalone behaviour partly differs, test on device
- Whether these bugs are fixed in iOS 27: not verified.
- **This repo is exposed:** `<body className="flex h-dvh flex-col overflow-hidden">` is exactly the pattern the second article warns about, and a full-width fixed tab bar on the bottom edge is exactly what gets sampled. A floating pill inset from the edges (more than 3px from the bottom, under 80% wide or simply not touching the edge) sidesteps the sampling.

## C.7 Haptics without `navigator.vibrate`

- "WebKit for Safari on iOS 18 adds haptic feedback for `<input type=checkbox switch>`... a single tap is felt — just like how toggling a switch feels in Settings". [V] Safari 18.0 post
- The workaround: render a visually hidden `<input type="checkbox" switch id="h">` with a `<label for="h">`, and trigger the label from your own control so the toggle (and its tick) fires. Libraries wrap this (e.g. `web-haptics`), creating a hidden switch and clicking it programmatically; one write-up reports the tick still fires in Low Power Mode. [V, secondary] https://tonyseets.com/colophon/2026-03-02-haptic-feedback and [V, snippet] https://x.com/jh3yy/status/2028544698055299220
- Limits: one intensity only; a Stack Overflow thread notes the toggle only happens when the touch **ends**, so you cannot get a touch-down tick. [V, snippet] https://stackoverflow.com/questions/79739427/is-rising-edge-haptic-feedback-in-javascript-on-safari-possible
- Whether a programmatic click outside a user gesture still produces the tick on iOS 26/27: not verified. It is an undocumented side effect and may be removed; build it as an enhancement with no functional dependency, and give the user an off switch.
- Simplest robust use: make the real completion control *be* a styled `switch` checkbox (or a label wrapping one). Then the haptic is the documented behaviour rather than a trick.

## C.8 Web Push and badging

- Requirements: the site must be added to the Home Screen; the manifest `display` must be `standalone` or `fullscreen`; the permission prompt must be triggered by a direct user interaction; notifications then appear on the Lock Screen, Notification Center and a paired Apple Watch, and respect Focus. `navigator.setAppBadge()` / `clearAppBadge()` are available, with badge permission granted alongside notification permission. Manifest `id` distinguishes installs. [V] https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ and Safari 16.4 post
- Declarative Web Push (18.4) lets a push show a notification without service-worker JavaScript running, which is more reliable on iOS. [V] Safari 18.4 post
- [local] The Next.js PWA guide (`02-guides/progressive-web-apps.md`) covers the manifest, VAPID keys, a service worker and a Server Action to send pushes, and notes "iOS 16.4+ for applications installed to the home screen".
- Product use: a single evening "streak at risk" nudge (Duolingo's first big streak win) and an app-icon badge showing the number of open commitments today. One notification a day, at most — "protect the channel".
- There are no web home-screen widgets or Live Activities for PWAs on iOS. (unverified — prior knowledge) The badge is the only always-visible surface.

## C.9 Keyboard and bottom sheets with inputs

- On iOS the keyboard overlays the page: the layout viewport does not resize, only the visual viewport shrinks, so `position: fixed; bottom: 0` elements end up under the keyboard. [V, secondary] bram.us article above; [V] WebKit bug 259770
- Fix today: listen to `visualViewport` `resize`/`scroll`, compute `keyboard = window.innerHeight - visualViewport.height - visualViewport.offsetTop`, write it to a CSS variable and lift the sheet (`padding-bottom` or `translateY`). Simpler alternative: make any sheet that contains a text field open at the **large** detent with the field near the top and the Save button directly under the field, so nothing important sits at the bottom edge.
- `interactive-widget=resizes-content` is reported working in the iOS 27.3 beta. Add it to the viewport meta now as a forward-compatible enhancement; it is ignored on older versions. [V] bug 259770 comments (Nov 2026) — beta behaviour, may change
- Inputs under 16px font size trigger auto-zoom on focus. (unverified — prior knowledge; the repo already sets 16px and `maximum-scale=1`)
- Use `enterkeyhint="done|next|send"`, `inputmode="numeric|decimal"`, `autocapitalize`, `autocomplete` on every field so the keyboard matches the task.

## C.10 Pull-to-refresh, overscroll, tap behaviour

- An installed iOS web app has **no** native pull-to-refresh (it works in the Safari tab, not standalone); people implement it with touch events or a library, detecting iOS standalone via `navigator.standalone`. [V] https://stackoverflow.com/questions/75972895/ios-pwa-how-to-re-enable-pull-to-refresh
- `overscroll-behavior-y: contain` on the scroll root disables browser pull-to-refresh where it exists. [V] https://web.dev/learn/pwa/app-design
- For this app: data is server-rendered per request, so add either a custom pull-to-refresh on Today or refresh on `visibilitychange` when the app returns to the foreground (`router.refresh()`), which is what a native app would do.
- Keep `-webkit-tap-highlight-color: transparent` and `touch-action: manipulation` (both already set), and add `user-select: none` + `-webkit-touch-callout: none` on buttons, cards and the tab bar so long-press does not select text or open the callout. (unverified versions; long-standing WebKit properties)

## C.11 Scroll snap, scroll-driven animations, `content-visibility`

- Scroll snap is the right tool for a horizontal week strip, a goal-card carousel and paged onboarding: `scroll-snap-type: x mandatory`, `scroll-snap-align: center`, `scroll-snap-stop: always`, with `overscroll-behavior-x: contain`.
- Scroll-driven animations (26.0) allow a collapsing large title and a shrinking header with no JavaScript. Wrap in `@supports (animation-timeline: scroll())`; on 18 the header simply stays static. [V] Safari 26.0 post
- `content-visibility: auto` with `contain-intrinsic-size` (18.0) skips rendering of off-screen history rows and heatmap months. [V] Safari 18.0 post

## C.12 Springs with `linear()`

- `linear()` takes a list of points, so it can overshoot and model a spring; supported from Safari 17.2. [V] Safari 17.2 post
- Limits: it is still time-based with a fixed duration, and interrupted transitions reverse abruptly instead of preserving velocity. Use a custom property with a `cubic-bezier` fallback and override inside `@supports (animation-timing-function: linear(0, 1))`. Generators: Linear Easing Generator (Jake Archibald, Adam Argyle) and Easing Wizard. Wrap motion in `@media (prefers-reduced-motion: no-preference)`. [V] https://www.joshwcomeau.com/animation/linear-timing-function/
- For anything dragged by a finger (sheet, swipe-to-complete) use a JS spring or the Web Animations API so velocity carries over; use `linear()` for taps and state changes.
- Three ready-made curves are in the token starter below. I generated them in this session from the damped-spring equation using Apple's duration/bounce parameterisation; they are computed, not copied from a source, and have not been tested on a device.

## C.13 Confetti, canvas and `backdrop-filter` cost

- `canvas-confetti`: `disableForReducedMotion` option; `useWorker: true` renders in a web worker via OffscreenCanvas where supported (the canvas then cannot be used on the main thread); defaults `particleCount: 50`, `ticks: 200`; `confetti.reset()`; `shapeFromText` for emoji and `shapeFromPath` for custom shapes. [V] https://github.com/catdad/canvas-confetti
- Guidance (mine): one full-viewport canvas with `pointer-events: none`, created on demand and removed after; 60–120 particles for a milestone, 12–20 for a routine check-off or none at all; cap the device-pixel ratio at 2; never run confetti while a sheet is animating.
- `backdrop-filter` is one of the more expensive effects on mobile GPUs. (unverified — general knowledge, no benchmark opened) Keep it to two or three small surfaces (tab bar, add button, sheet header), never on scrolling list items, never animate the blur radius, and note the HIG's own Reduce Motion advice against "animating into and out of blurs" [V].
- Prefer animating only `transform` and `opacity`; draw rings and progress arcs as SVG with `stroke-dashoffset` transitions.

## C.14 Next.js App Router specifics

- **`loading.tsx` is the highest-value missing piece.** [local] `02-guides/prefetching.md`: "a dynamic route is skipped unless it has a `loading.js` boundary" — dynamic page: prefetched "No, unless `loading.js`"; client cache "Off, unless enabled"; "Server roundtrip on click: Yes". This app is `force-dynamic` with no `loading.tsx`, so every tab tap currently waits on the server with no feedback. [local] `loading.md`: "The Fallback UI is prefetched, making navigation immediate". Add a skeleton `loading.tsx` per tab route.
- [local] `loading.md` also says to move uncached data fetching out of `layout.js` (or wrap it in `<Suspense>`) so the shell is instant. The root layout awaits `getTimezone()`; worth checking.
- [local] `experimental.staleTimes` can turn the client cache on for dynamic pages so returning to a tab is instant (referenced from the prefetching table).
- **`useOptimistic`** [local] `02-guides/interactive-apps.md` and `single-page-applications.md`: pair `useOptimistic` with `useTransition` (or `useActionState`) so a check-off renders immediately while the Server Action runs; the optimistic value applies while the transition is pending. Fire the haptic and the tick animation on tap, not on server response.
- **`<ViewTransition>`** — see C.2. [local] The guide's four patterns map directly: shared-element morph (goal card → goal detail), Suspense reveal (skeleton → content), directional slides (push/pop), same-route crossfade (day switch).
- **Prefetch**: `<Link>` prefetches automatically in production as links enter the viewport [local]; the tab bar links are always in view, so with `loading.tsx` in place all tab shells are warm.

## C.15 Splash screens and icons

- iOS shows a launch image only if a matching `apple-touch-startup-image` link exists for the exact device resolution and orientation (media queries on `device-width`, `device-height`, `-webkit-device-pixel-ratio`); otherwise it shows a blank screen in the manifest `background_color`. (unverified — long-standing behaviour from prior knowledge; I found no current primary source, and did not confirm whether iOS 26/27 generate a launch screen from the manifest)
- The manifest here uses `background_color: #0c0b0a` for both colour schemes, so a light-mode user gets a black flash before a beige app. Either go dark-first or accept it; the manifest cannot vary by colour scheme. (unverified)
- Generators such as `pwa-asset-generator` produce the full set of startup images. (unverified — https://github.com/elegantapp/pwa-asset-generator , not opened)
- Safari 26 accepts SVG icons "everyplace there are icons in the interface". [V] Safari 26.0 post. Keep the PNG `apple-touch-icon` for older versions.

## C.16 Other standalone-mode facts

- Since iOS 17.2, cookies are copied into the web app at "Add to Home Screen", so a logged-in Safari session carries over. [V] Safari 17.2 post. After that, the installed app's storage is separate from Safari's. (unverified)
- Screen Wake Lock works in installed web apps from 18.4 — useful for a focus/timer screen. [V] Safari 18.4 post
- No `beforeinstallprompt` on iOS; show manual "Share → Add to Home Screen" instructions when not standalone. [local] Next.js PWA guide

---

# 1. Thirty concrete UI moves, ranked

Ranked by visible impact per unit of effort. "Existing" refers to components already in `src/components/`.

**Structure and navigation**

1. **Cut six tabs to four and float the bar.** Today · Goals (Board) · Progress (Evidence + charts) · You (Compass, with Programs and Parked inside). Render as a pill: 60–64px tall, inset 16px from the sides, sitting about 8–12px above the home indicator, translucent surface + `backdrop-filter: blur(20px) saturate(180%)`, 1px inner highlight, 24px icons with 11px single-word labels, active tab shown as a filled capsule behind the icon. Not touching the bottom edge also avoids the iOS 26 tint sampling (C.6).
2. **Add a separate circular "+" button** (56px, accent gradient, soft glow) to the right of the pill, not inside it. It opens one "Add" sheet with three large choices: Habit, Goal, Evidence. This replaces every inline add form.
3. **Make Today the launch screen** (`start_url: /today`). The board is where you plan; Today is where you act.
4. **Replace every `<details>` form with a bottom sheet** built on `<dialog>`: grabber, 28–32px top radius, spring-in via `@starting-style`, drag down to dismiss, one sheet at a time, full-width 54px primary button at the bottom. Sheets with text fields open tall with the field at the top (C.9).
5. **Add `loading.tsx` skeletons for all four tab routes** so taps respond instantly (C.14). Skeletons mirror the real layout: ring placeholder, three card blocks.

**The home screen**

6. **Lead Today with a hero progress ring** about 200px across showing today's commitments done out of total, a 56–64px rounded numeral in the centre ("3/5"), and one status sentence under it in plain language ("Two to go — both under ten minutes"). Use up to three concentric rings if there are natural types (habits / goal actions / evidence).
7. **Put a streak chip top-right in the header**: flame icon + number, tabular numerals, tinted capsule. Tapping it opens the streak sheet (calendar, freezes, best streak, totals).
8. **Add a seven-day strip under the header**: seven 40px circles, each a mini completion ring, today enlarged and outlined, horizontally scroll-snapped to earlier weeks. This replaces the existing `day-nav` text control.
9. **Turn habit rows into tappable cards**: 64–72px tall, 20px radius, a 44px rounded-square emoji/icon tile in the life-area colour on the left, title at 17px semibold, one line of secondary text, and a 32px check ring on the right. No borders in dark mode; separate with surface lightness and 10–12px gaps.
10. **Split Today into Now / This Evening / Done** (Things). Completed cards slide down into a collapsed "Done · 3" group rather than staying in place with a strikethrough.
11. **Give each goal card a life-area gradient and a progress pie or bar**: 24–28px radius, 135° gradient from the area's two hues, large white title, a "62%" numeral, next action as a pill at the bottom. The eight `--cat-*` colours already exist; extend each to a gradient pair.

**Feedback and reward**

12. **Rebuild the check-off as the best interaction in the app**: press scales the card to 0.97 (100ms), release fills the ring with a 300ms draw, the tick pops with the `bouncy` spring, one haptic tick fires (switch trick, C.7), the count in the hero ring rolls up. Optimistic via `useOptimistic` — never wait for the server.
13. **Tier the celebrations**: single habit = tick + haptic only; all of today done = ring-close burst with 60–80 confetti particles and a "Day complete" sheet; streak milestones (3, 7, 14, 30, 50, 100, 365) = full-screen takeover with a large animated numeral, a new badge and a share/save card. Tap anywhere to skip.
14. **Add streak freezes that apply themselves.** Hold at most two; earn one per seven-day run; if a day is missed, spend one silently and mark that day with a snowflake in the calendar. Explain it after the fact, never ask at the moment of failure.
15. **Add a deliberate Pause** ("I'm ill / travelling", 1–14 days) that freezes streaks without spending freezes, mirroring Apple's ring pause.
16. **Show a heatmap** on Progress: 12–16 weeks of rounded squares, four intensity steps of the area colour, today outlined, freeze days in a cool blue. One per habit on its detail page, one combined at the top of Progress.
17. **Introduce totals that never reset** next to every streak: "142 days shown up", "38 proofs logged". The streak can break; the total cannot.
18. **Add a badge shelf** on the You tab: rendered, coloured medallions on a dark panel for milestones reached, greyed outlines for the next three. Tapping one replays its celebration.
19. **Write the status line for the user** (Gentler Streak): replace numeric dashboards with one sentence per day or week from a small set of states — ahead, on track, light day, rest earned — tied to the existing capacity and momentum logic.
20. **Add a two-step daily ritual**: a morning "Plan today" full-screen flow (pick up to N commitments from the board, one screen each, big buttons) and an evening "Close the day" flow (tick stragglers, add a proof photo, one line of reflection). The day-complete celebration lives at the end of the evening flow.

**Visual language**

21. **Replace the serif headings and the beige** with rounded system numerals and headings (`ui-rounded`, 700–800) on a neutral canvas, dark-first. Large title 34px bold at the top of each tab, collapsing to a 17px inline title on scroll.
22. **Delete the small grey uppercase labels.** Section headers become 20–22px bold sentence case; metadata becomes 13px regular in secondary colour; anything that still needs a label gets an icon instead.
23. **Use big numerals as the primary data device**: 48–64px for the one number a screen is about, tabular figures, with a small coloured delta chip beside it ("+2 vs last week").
24. **One colour per life area, used everywhere that area appears** — icon tile, ring segment, heatmap, goal gradient, chart line. Keep the existing rule that colour never carries identity alone (emoji/icon + name always present).
25. **Use the photos.** Proof photos become full-bleed 4:5 cards with a gradient scrim and caption, in a two-column masonry on Progress; the newest proof appears as a thumbnail stack on the matching goal card.
26. **Empty states with a single illustrated prompt and one button**, never a blank list or a paragraph of instructions.

**Motion and native feel**

27. **Wrap navigation in `<ViewTransition>`**: goal card morphs into the goal detail header (shared `name`), detail pages slide in from the right on push and out on pop using `transitionTypes`, tab switches crossfade at 180ms. Reduced motion falls back to crossfade only.
28. **Add press states to everything tappable** (scale 0.97 + slight dim, 100ms in, spring out) and remove all hover-only affordances.
29. **Refresh like an app**: pull-to-refresh on Today with a custom ring indicator, plus automatic `router.refresh()` when the app returns to the foreground.
30. **Add one evening push and an icon badge**: a single "streak at risk" notification at a user-chosen time, only when today is incomplete, and `setAppBadge(remaining)` updated on each completion. Ask for permission from a button inside the streak sheet, after the first seven-day streak, not at first launch.

---

# 2. Design-token starter

All values are a proposal, not sourced facts. Contrast ratios quoted are my estimates and were **not** run through a checker — validate text pairs before shipping, especially `--text-3` and white text on the lighter gradients. Variable names follow the existing `globals.css` so they can replace it in place.

## Colour — dark (default)

```css
:root {
  /* canvas and surfaces: neutral, very slightly cool, no beige */
  --background:    #0B0B0F;
  --surface:       #15151B;   /* cards */
  --surface-2:     #1E1E26;   /* raised: sheets, inputs */
  --surface-3:     #2A2A35;   /* pressed, chips */
  --surface-sunk:  #060608;
  --border:        #2A2A33;   /* use sparingly; prefer surface steps */
  --hairline:      rgb(255 255 255 / 0.08);

  --foreground:    #F5F5F7;
  --muted:         #A1A1AD;   /* secondary text */
  --text-3:        #6E6E7A;   /* tertiary, large or non-essential only */

  /* brand / primary action */
  --accent:        #7C5CFF;
  --accent-2:      #B15CFF;   /* gradient partner */
  --accent-fg:     #FFFFFF;
  --ring:          rgb(124 92 255 / 0.35);

  /* semantic */
  --success:       #30D158;
  --warning:       #FFD60A;
  --danger:        #FF453A;
  --info:          #0A84FF;
  --streak:        #FF9F0A;   /* flame */
  --streak-2:      #FF5E3A;
  --freeze:        #64D2FF;

  /* glass (tab bar, add button, sheet header only) */
  --glass-bg:      rgb(30 30 38 / 0.72);
  --glass-border:  rgb(255 255 255 / 0.10);
  --scrim:         rgb(0 0 0 / 0.55);
}
```

## Colour — light

```css
:root[data-theme="light"] {
  --background:    #F4F4F8;
  --surface:       #FFFFFF;
  --surface-2:     #FFFFFF;
  --surface-3:     #ECECF2;
  --surface-sunk:  #EAEAF0;
  --border:        #E3E3EA;
  --hairline:      rgb(0 0 0 / 0.06);

  --foreground:    #0B0B0F;
  --muted:         #5B5B66;
  --text-3:        #8E8E99;

  --accent:        #6246EA;
  --accent-2:      #9A4DFF;
  --accent-fg:     #FFFFFF;
  --ring:          rgb(98 70 234 / 0.30);

  --success:       #1F9D4B;
  --warning:       #B8860B;
  --danger:        #D92D20;
  --info:          #0A6CFF;
  --streak:        #F26B0F;
  --streak-2:      #E8452C;
  --freeze:        #1E9BD7;

  --glass-bg:      rgb(255 255 255 / 0.72);
  --glass-border:  rgb(0 0 0 / 0.06);
  --scrim:         rgb(11 11 15 / 0.35);
}
```

Keep the `prefers-color-scheme` media query as the default switch and treat `data-theme` as a user override.

## Life-area gradients (replace `--cat-1`…`--cat-8`; each is `from → to`, used at 135°)

| Slot | Suggested area | From | To |
|---|---|---|---|
| 1 | Health / body | `#FF5E7E` | `#FF9966` |
| 2 | Work / craft | `#4F7CFF` | `#7C5CFF` |
| 3 | Money | `#16C79A` | `#11998E` |
| 4 | Relationships | `#FF6FB5` | `#C86DD7` |
| 5 | Mind / learning | `#FFB347` | `#FF7A1A` |
| 6 | Home / environment | `#2EC4F1` | `#3A7BD5` |
| 7 | Spirit / purpose | `#A78BFA` | `#6D5BD0` |
| 8 | Play / adventure | `#F9D423` | `#F5A623` |

Use the `from` value as the flat colour for icons, rings and heatmaps; derive heatmap steps with `color-mix(in oklab, var(--area) 25% / 50% / 75% / 100%, var(--surface))`. Dark text is needed on slot 8.

## Type

```css
:root {
  --font-ui:      system-ui, -apple-system, "Inter", sans-serif;
  --font-display: ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif;
  --font-mono:    ui-monospace, "SF Mono", "Geist Mono", monospace;
}
```

| Token | Size / line | Weight | Font | Use |
|---|---|---|---|---|
| `hero` | 64 / 64 | 800 | display | the one number on a screen; `tabular-nums`, `letter-spacing: -0.02em` |
| `display` | 44 / 48 | 800 | display | celebration numerals, ring centre |
| `large-title` | 34 / 41 | 700 | display | top of each tab |
| `title-1` | 28 / 34 | 700 | display | sheet titles |
| `title-2` | 22 / 28 | 700 | display | section headers |
| `title-3` | 20 / 25 | 600 | ui | card titles on large cards |
| `headline` | 17 / 22 | 600 | ui | row titles, buttons |
| `body` | 17 / 22 | 400 | ui | default text |
| `callout` | 16 / 21 | 400 | ui | secondary body, inputs (never below 16 in inputs) |
| `subhead` | 15 / 20 | 400 | ui | card secondary line |
| `footnote` | 13 / 18 | 400–500 | ui | metadata |
| `caption` | 12 / 16 | 500 | ui | chips, tab labels (11 minimum) |

Sizes from `large-title` down are the iOS Large Dynamic Type values [V]. No uppercase tracking by default.

## Radii, spacing, sizing

```css
:root {
  --r-xs: 8px;    /* chips, small tiles */
  --r-sm: 12px;   /* inputs, icon tiles */
  --r-md: 16px;   /* buttons */
  --r-lg: 20px;   /* list cards */
  --r-xl: 28px;   /* hero and goal cards */
  --r-sheet: 32px;/* top corners of sheets */
  --r-pill: 999px;

  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px; --space-12: 48px;

  --gutter: 20px;          /* screen side padding; 16px minimum */
  --card-gap: 12px;
  --tap-min: 44px;         /* HIG default control size */
  --btn-h: 54px;           /* primary buttons */
  --tabbar-h: 62px;
  --fab: 56px;
  --content-bottom-pad: calc(var(--tabbar-h) + 28px + env(safe-area-inset-bottom));
}
```

Inner radius = outer radius − padding for nested shapes (concentric corners).

## Shadows and elevation

```css
:root { /* dark: elevation mostly by surface step + inner highlight */
  --shadow-1: inset 0 1px 0 rgb(255 255 255 / 0.05);
  --shadow-2: inset 0 1px 0 rgb(255 255 255 / 0.06), 0 8px 24px rgb(0 0 0 / 0.40);
  --shadow-3: inset 0 1px 0 rgb(255 255 255 / 0.08), 0 20px 48px rgb(0 0 0 / 0.55);
  --glow-accent: 0 8px 24px -6px rgb(124 92 255 / 0.55);
}
:root[data-theme="light"] {
  --shadow-1: 0 1px 2px rgb(16 16 32 / 0.06);
  --shadow-2: 0 6px 20px rgb(16 16 32 / 0.08);
  --shadow-3: 0 18px 44px rgb(16 16 32 / 0.16);
  --glow-accent: 0 8px 24px -6px rgb(98 70 234 / 0.45);
}
```

## Motion

```css
:root {
  --dur-press:   100ms;
  --dur-fast:    160ms;
  --dur-base:    240ms;
  --dur-sheet:   420ms;
  --dur-celebrate: 900ms;

  --ease-out:    cubic-bezier(0.2, 0.8, 0.2, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);

  /* fallbacks for browsers without linear() */
  --spring-smooth: var(--ease-out);
  --spring-snappy: var(--ease-out);
  --spring-bouncy: cubic-bezier(0.34, 1.56, 0.64, 1);
  --dur-smooth: 520ms; --dur-snappy: 420ms; --dur-bouncy: 660ms;
}

@supports (animation-timing-function: linear(0, 1)) {
  :root {
    /* bounce 0 — sheets, route transitions. Pair with 520ms */
    --spring-smooth: linear(0, 0.035, 0.116, 0.218, 0.325, 0.428, 0.522, 0.605, 0.677, 0.737, 0.788, 0.83, 0.864, 0.892, 0.914, 0.932, 0.947, 0.958, 0.967, 0.974, 0.98, 0.984, 0.988, 0.991, 0.993, 0.994, 0.996, 0.997, 0.997, 0.998, 0.998, 0.999, 1);
    /* bounce 0.15 — press release, chips, tab indicator. Pair with 420ms */
    --spring-snappy: linear(0, 0.032, 0.111, 0.213, 0.324, 0.435, 0.538, 0.63, 0.71, 0.778, 0.833, 0.878, 0.914, 0.941, 0.962, 0.977, 0.988, 0.996, 1.001, 1.004, 1.005, 1.006, 1.006, 1.006, 1.005, 1.005, 1.004, 1.003, 1.003, 1.002, 1.002, 1.001, 1);
    /* bounce 0.3 — tick pop, badge reveal, ring close. Pair with 660ms */
    --spring-bouncy: linear(0, 0.045, 0.153, 0.293, 0.441, 0.582, 0.706, 0.81, 0.892, 0.953, 0.995, 1.023, 1.038, 1.045, 1.046, 1.042, 1.036, 1.03, 1.023, 1.017, 1.011, 1.007, 1.004, 1.001, 1, 0.999, 0.998, 0.998, 0.998, 0.998, 0.998, 0.999, 1);
  }
}

@media (prefers-reduced-motion: reduce) {
  :root { --dur-sheet: 200ms; --dur-celebrate: 0ms; --dur-smooth: 200ms; --dur-snappy: 160ms; --dur-bouncy: 160ms;
          --spring-smooth: ease-out; --spring-snappy: ease-out; --spring-bouncy: ease-out; }
}
```

The three `linear()` curves were computed in this session from a damped spring with Apple-style parameters (perceptual duration 0.35s / 0.30s / 0.40s, bounce 0 / 0.15 / 0.30), sampled until within 0.1% of rest. Bounce stays at or below 0.3 in line with Apple's guidance [V]. Not device-tested.

---

# 3. iOS PWA gotchas to avoid

**Chrome, status bar, viewport**

1. **iOS 26 ignores `theme-color` and tints the top/bottom from the page.** Full-width fixed elements at the edges and dialog/popover backdrops recolour the status-bar and home-indicator areas, including in the installed app (WebKit bug 302272). Float the tab bar off the edge, keep overlays `display: none` when closed, set an explicit `html` background, and test every sheet on the device. [V]
2. **`black-translucent` means white status-bar glyphs.** On a light canvas the clock disappears unless iOS adapts it — not verified. Go dark-first or draw a dark band under the status bar.
3. **`body { overflow: hidden }` on a fixed-height shell** is reported to upset Safari 26's viewport/chrome handling. The repo does this today. Move the clip to an inner wrapper and re-test. [V, community source]
4. **Do not hard-code 393×852 or inset values.** Newer iPhones are 402 or 440pt wide with different insets. Use `env()` and fluid widths. (unverified numbers)
5. **Reserve space for the floating tab bar** at the end of every scroll container, including inside sheets that scroll, or the last row sits under the bar.

**Keyboard and input**

6. **The keyboard covers fixed-bottom content**; the layout viewport does not resize on iOS 18/26. Use `visualViewport` or put fields at the top of tall sheets. `interactive-widget` only appears in the 27.3 beta. [V]
7. **Any input under 16px zooms the page on focus.** (unverified; already handled in the repo)
8. **`maximum-scale=1, user-scalable=no` blocks pinch-zoom**, which is an accessibility cost. It is in the repo now; consider dropping it once inputs are all 16px, and support larger text with `-apple-system-body` or a text-size setting instead.
9. **Autofocus inside a sheet that is still animating** makes the keyboard and sheet fight. Focus after the open transition ends.

**Feedback**

10. **There is no `navigator.vibrate`.** The switch-checkbox tick is the only haptic, one strength, fires on touch end, and the programmatic variant is an undocumented side effect. Never make it carry meaning by itself. [V]
11. **Audio needs a user gesture to unlock and obeys the silent switch.** Create/resume the `AudioContext` on the first tap; make sound optional and off by default. (unverified — long-standing WebKit behaviour)
12. **View transitions can double up with the system swipe-back animation.** Keep pop transitions minimal. (unverified)
13. **React `<ViewTransition>` ignores reduced motion.** Add the `prefers-reduced-motion` CSS yourself. [V]
14. **Only one element may hold a given view-transition name at a time**; duplicates (a card rendered in two lists) cancel the transition. [V]
15. **`linear()` springs do not preserve velocity when interrupted.** Use JS springs for dragged elements. [V]
16. **Top-layer exit animations may be cut off** because Safari lacks `overlay`. Animate out, then close. (unverified)

**Performance**

17. **Dynamic routes without `loading.tsx` are not prefetched** — every tab tap waits on the server. Add skeletons. [local]
18. **`backdrop-filter` on many or large elements drops frames.** Limit to the bar, the add button and the sheet header; never on list rows; never animate the blur. (unverified cost claim)
19. **Confetti on the main thread during another animation janks.** Fire it after the sheet settles; use the worker option; skip it under reduced motion. [V for the options]
20. **Animate only `transform` and `opacity`**; SVG stroke for rings. Avoid animating `height`, `box-shadow` or gradients on lists.

**Platform limits**

21. **No pull-to-refresh in standalone mode.** Build it or refresh on foreground. [V]
22. **Push only works once installed, and the permission prompt needs a tap.** Ask in context, late. One notification a day. [V]
23. **No widgets, Live Activities or Lock Screen surfaces for web apps** — the icon badge is the only glanceable state. (unverified)
24. **Splash screens need exact per-device `apple-touch-startup-image` tags**, and the manifest `background_color` is a single value for both colour schemes. (unverified)
25. **Installed-app storage is separate from Safari** after install; do not assume a shared session later. (unverified beyond the 17.2 cookie-copy behaviour [V])
26. **No `beforeinstallprompt` on iOS.** Show manual install instructions. [local]
27. **Scroll-driven animations, anchor positioning and `text-wrap: pretty` need iOS 26**; customisable `<select>` needs 27. Gate with `@supports`. [V]
28. **React's view-transition integration needs Safari 18.2+** (types and classes). On 18.0–18.1 it silently does nothing, which is acceptable. [V + local]
29. **Long-press on cards and buttons selects text or opens the callout** unless `user-select: none` and `-webkit-touch-callout: none` are set. (unverified)
30. **Liquid Glass is for the control layer only.** Glass cards and glass list rows look wrong against Apple's own guidance and cost frames. [V]

---

# Not verified / could not check

- Reddit threads would not load through the scraper, including the most relevant one on iOS 26/26.1 installed-PWA bugs (https://www.reddit.com/r/Frontend/comments/1oj2iz5/). The iOS 26 claims above therefore rest on two blog posts and a WebKit bug.
- Whether the iOS 26 tinting bugs, the status-bar glyph colour, or the switch-haptic trick behave differently on iOS 27. No source found.
- Whether `<ViewTransition>` is stable in standalone `react@19.2`. Confirmed usable in the Next 16 App Router only.
- Google Fonts characterisations, Apple system colour hex values, device point sizes and safe-area inset numbers are from prior knowledge.
- Duolingo sound/haptic specifics and Daily Quests detail, Strava trophy case, Apple Fitness Trends, Structured's coloured pills, Fabulous's journeys, Arc/Amie polish: prior knowledge, no source opened.
- Nothing here was tested on a device or in the running app. The token values and the `linear()` curves are proposals.
