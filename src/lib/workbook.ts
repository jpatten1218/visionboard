/**
 * Constants from the workbook's rules that more than one screen relies on.
 */

/**
 * How many goals fit in focus at once. The teachers land between one and
 * three; the research agrees on the direction if not the number. Past this,
 * bringing one in means choosing one to make room.
 */
export const FOCUS_CAP = 3;

/**
 * Journal key of the identity statement. It lives here, in a module with no
 * "use client", because a constant exported from a client file reaches a
 * server component as an opaque reference — which is how the saved statement
 * came to be looked up under a key that never matched, and never shown.
 */
export const NORTH_STAR_KEY = "north_star";

/** Journal key recording the day the habits were last given their weekly numbers. */
export const RIGHT_SIZED_KEY = "right_sized";

/**
 * How many steps a week can be committed to in the review: one per goal in
 * focus. More than that is a list, not a commitment.
 */
export const WEEK_COMMITMENTS = 3;

/**
 * Journal keys for the one person the week is sent to: a name, and
 * optionally the number a message to them should be addressed to.
 */
export const PARTNER_NAME_KEY = "week_partner_name";
export const PARTNER_PHONE_KEY = "week_partner_phone";

/**
 * Moments that already happen every day. A habit tied to one of them needs
 * far less remembering than one tied to a time or an intention.
 */
export const ANCHORS = [
  "After I wake up",
  "After coffee",
  "After drop-off",
  "At lunch",
  "When I get home",
  "After dinner",
  "Before bed",
];

/** Journal key recording the day existing items were given their moments. */
export const CUED_KEY = "cued";

/** The workbook's own lines. The first stands in if the day's quote is missing. */
export const PULL_QUOTES = {
  direction: "Don't chase goals without knowing what kind of life you're trying to build.",
  avoidance: "You can't do everything. Write it down. Park it. Earn your curiosity.",
  floor: "Your ceiling doesn't matter if you can't hit your floor.",
  progress: "Your ADHD doesn't get to decide who you become. Your consistency does.",
  responsibility: "Your life is not your fault — but it is your responsibility.",
} as const;
