/**
 * Resolves a category's palette slot to the CSS variable holding its colour.
 * The variable carries both the light and the dark step, so callers never
 * branch on theme.
 */
export function categoryColor(slot: number | null | undefined): string {
  if (!slot || slot < 1 || slot > 8) return "var(--color-muted)";
  return `var(--cat-${slot})`;
}

/** The palette has eight slots; a ninth category reuses the first. */
export const PALETTE_SLOTS = 8;

/**
 * The two-stop gradient for a life area — what a goal wears when it has no
 * photo yet. Uncategorised goals get a neutral one rather than a borrowed hue.
 */
export function categoryGradient(slot: number | null | undefined, angle = 135): string {
  if (!slot || slot < 1 || slot > 8) {
    return `linear-gradient(${angle}deg, #4b4a5c, #8a889c)`;
  }
  return `linear-gradient(${angle}deg, var(--cat-${slot}), var(--cat-${slot}-b))`;
}
