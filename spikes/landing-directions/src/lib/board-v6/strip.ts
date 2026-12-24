/** A study's recording (…/k/media/<slug>.mp4), in seconds: it opens on the first scene, scrolls to the end and rests. */
export const REC = { length: 34, from: 2, scroll: 30 };
/** A share of the page as one of its recording, and back. */
export const shareOf = (scrolled: number) => (REC.from + REC.scroll * scrolled) / REC.length;
export const scrolledAt = (share: number) => Math.min(1, Math.max(0, (share * REC.length - REC.from) / REC.scroll));
/** Moments in a study's strip (…/k/media/<slug>.strip.jpg): one row, each the middle of its twelfth of the recording. */
export const FRAMES = 12;
/** What moment `i` shows, as a share of the recording; and the moment at a share of it. */
export const middleOf = (i: number) => (i + 0.5) / FRAMES;
export const frameAt = (share: number) => Math.min(FRAMES - 1, Math.max(0, Math.floor(share * FRAMES)));
/** Shows moment `i` of a strip, filling the box (16:9). */
export const frameStyle = (url: string, i: number) =>
	`background: url("${url}") ${(i / (FRAMES - 1)) * 100}% 0 / ${FRAMES * 100}% 100% no-repeat`;

/** Once a recording taken to another place shows it: the picture follows the time by a frame or so. */
export function drawn(v: HTMLVideoElement, then: () => void) {
	let done = false;
	const once = () => {
		if (done) return;
		done = true;
		then();
	};
	if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(once);
	// (no new picture comes for a place it already shows)
	setTimeout(once, 120);
}
