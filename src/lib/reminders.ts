/**
 * What the one evening notification says — or whether it is sent at all.
 *
 * One a day at most, and none when there is nothing useful to say. Nothing
 * here is framed as a loss: no "you're about to lose your streak". The
 * message names the smallest thing that would count and stops.
 */
export type ReminderInput = {
  /** Anything at all has been logged today. */
  doneToday: boolean;
  /** The run as it stands, not counting today. */
  run: number;
  /** How many non-negotiables there are. */
  floorCount: number;
  /** A weekly review is waiting. */
  reviewDue: boolean;
};

export type Reminder = { title: string; body: string; url: string };

export function chooseReminder(input: ReminderInput): Reminder | null {
  if (!input.doneToday) {
    return {
      title: input.run > 0 ? `Day ${input.run + 1} is one tick away` : "Two minutes keeps today",
      body:
        input.floorCount > 0
          ? "The floor version of one thing. That counts."
          : "Log one thing you did today. That counts.",
      url: "/",
    };
  }
  if (input.reviewDue) {
    return {
      title: "Close out the week",
      body: "Ten minutes, wins first.",
      url: "/review",
    };
  }
  // Today is counted and nothing is waiting. Say nothing.
  return null;
}
