// The questions the layout asks of the screen. The stylesheets ask the same ones, word for word
// (Stage.svelte, Opening.svelte, Close.svelte and the page), so the script and the layout cannot
// disagree.

/**
 * The pinned stage: one screen that holds still while the fields change on it. It needs a wide,
 * landscape window (below 1120 × 630 the words in the pictures fall under 9 px), a visitor who has
 * not asked for less motion, and the script that drives it.
 */
export const PINNED =
	'(min-width: 1120px) and (min-height: 630px) and (min-aspect-ratio: 6/5) and (prefers-reduced-motion: no-preference) and (scripting: enabled)';

/** A narrow upright screen: each picture is cut to the part of its subject the drawing is about. */
export const UPRIGHT = '(max-width: 719.98px) and (max-aspect-ratio: 1/1)';

/** The visitor has asked for less motion: nothing runs, the drawings stand at one moment. */
export const CALM = '(prefers-reduced-motion: reduce)';

/** A wide screen: the last screen is set as five strips side by side, each with its drawing. */
export const WIDE = '(min-width: 1120px)';
