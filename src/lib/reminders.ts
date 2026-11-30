/**
 * What the one evening notification says — or whether it is sent at all.
 *
 * Three things are known about reminders and all three are built in. A
 * reminder buys an open, not a habit, so it is sent on state rather than on
 * a clock: none when today is already counted. The same words wear out, so
 * the words rotate and never repeat on consecutive days. And a nightly
 * message into silence is noise, then guilt: after three quiet days it
 * stops, and one message goes on the next Monday offering a smaller way
 * back in.
 *
 * Nothing here is framed as a loss — no "you're about to lose your streak".
 * The message names the smallest thing that would count and stops.
 */
export type ReminderInput = {
  /** The day the message is for, as `YYYY-MM-DD`. Picks the wording. */
  today: string;
  /** Anything at all has been logged today. */
  doneToday: boolean;
  /** The run as it stands, not counting today. */
  run: number;
  /** Whole days since anything was last logged. 1 means yesterday. */
  awayDays: number;
  /** The first floor item, in its smallest form, when there is one. */
  floor: string | null;
  /** A weekly review is waiting. */
  reviewDue: boolean;
  /** A step committed to for this week and not yet done, if there is one. */
  openCommitment?: string | null;
};

export type Reminder = { title: string; body: string; url: string };

/** After this many quiet days the nightly message stops. */
export const QUIET_AFTER_DAYS = 3;

/** A whole number that moves by one each day, so wording differs night to night. */
function dayNumber(isoDate: string): number {
  return Math.round(Date.parse(`${isoDate}T00:00:00Z`) / 86_400_000);
}

/** 0 = Monday … 6 = Sunday. */
function weekdayOf(isoDate: string): number {
  return (new Date(`${isoDate}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function chooseReminder(input: ReminderInput): Reminder | null {
  const turn = dayNumber(input.today);
  const smallest = input.floor ? `“${input.floor}”` : "one thing you did today";

  // Sunday and Monday evenings belong to the week: a review that is waiting
  // leads then, whether or not today is counted. A weekly habit needs a slot
  // of its own, and "when today is already done" was not one.
  const weekday = weekdayOf(input.today);
  const reviewNight = input.reviewDue && (weekday === 6 || weekday === 0);
  // From Thursday on, a commitment still open is the thing worth a word:
  // the day is already counted, and the week is what is running out.
  if (input.doneToday && !reviewNight && input.openCommitment && weekday >= 3 && weekday <= 5) {
    return {
      title: "Still open this week",
      body: `“${input.openCommitment}” — tomorrow could start with it.`,
      url: "/today",
    };
  }
  if (input.doneToday || reviewNight) {
    if (!input.reviewDue) return null;
    // The week is waiting.
    const variants: Reminder[] = [
      { title: "Close out the week", body: "Five minutes, wins first.", url: "/review" },
      {
        title: "The week is ready to close",
        body: "Name the win, pick next week's three.",
        url: "/review",
      },
    ];
    return variants[turn % variants.length];
  }

  // Quiet for a while: nightly asking has stopped working, so it stops.
  // One message at the start of a week, and it asks for less.
  if (input.awayDays > QUIET_AFTER_DAYS) {
    if (weekdayOf(input.today) !== 0) return null;
    return {
      title: "New week. One thing.",
      body: `Everything you banked is still there. This week, just ${smallest}.`,
      url: "/today",
    };
  }

  const variants: Reminder[] = [
    {
      title: input.run > 0 ? `Day ${input.run + 1} is one tick away` : "Two minutes keeps today",
      body: `${cap(smallest)}. The small version counts.`,
      url: "/today",
    },
    {
      title: "Still time today",
      body: `One tick is a day. ${cap(smallest)} would do it.`,
      url: "/today",
    },
    {
      title: input.floor ? cap(input.floor) : "One thing, then done",
      body: "The two-minute version, before bed. That's the whole ask.",
      url: "/today",
    },
    {
      title: "Bad day? That's what the floor is for",
      body: `${cap(smallest)}, as small as it needs to be.`,
      url: "/today",
    },
  ];
  return variants[turn % variants.length];
}

function cap(text: string): string {
  // The first letter, past any opening quote mark.
  return text.replace(/^(“?)(.)/, (_, quote: string, first: string) => quote + first.toUpperCase());
}
