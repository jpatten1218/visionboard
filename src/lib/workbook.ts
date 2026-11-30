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
