/** A study's recording (…/k/media/<slug>.mp4), in seconds: it opens on the first scene, scrolls to the end and rests. */
export const REC = { length: 34, from: 2, scroll: 30 };
/** Moments in a study's strip (…/k/media/<slug>.strip.jpg): one row, each the middle of its twelfth of the recording. */
export const FRAMES = 12;
/** What moment `i` shows, as a share of the recording. */
export const middleOf = (i: number) => (i + 0.5) / FRAMES;
/** Shows moment `i` of a strip, filling the box (16:9). */
export const frameStyle = (url: string, i: number) =>
	`background: url("${url}") ${(i / (FRAMES - 1)) * 100}% 0 / ${FRAMES * 100}% 100% no-repeat`;
