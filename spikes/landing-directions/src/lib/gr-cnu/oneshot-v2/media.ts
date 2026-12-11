// Where the page's pictures are: the walk up to the neighbourhood at dusk is the original study's,
// static/sites/gr-cnu/oneshot/media/ (not in the repository; what each file is stands in MEDIA.md
// beside that folder). The addresses are relative to the page (…/gr-cnu/oneshot-v2/, served with a
// closing slash), so they climb one level to the original. What this revision added — the same
// neighbourhood renovated (its still and the clip that turns the one into the other) and the
// activity posts — is in its own folder, static/sites/gr-cnu/oneshot-v2/media/.
import { RUNS, STILLS } from './timeline.js';

/** A file under the original study's media folder. */
export const media = (name: string) => `../oneshot/media/${name}`;
/** A file under this revision's own media folder. */
const own = (name: string) => `media/${name}`;

/** The stills and clips this revision added: the ones from the renovated neighbourhood on. */
const FIRST_OWN_STILL = STILLS.indexOf('s7');
const FIRST_OWN_RUN = RUNS.findIndex((r) => r.to === FIRST_OWN_STILL);

/**
 * Which renovated neighbourhood ends the walk: the one whose front is renewed and whose hill has
 * begun to be (the default), or the one renewed across the whole hill and the houses to the right,
 * with a small park (`?end=b`). Read once in the browser, before anything is drawn.
 */
export const ending = {
	whole: typeof location !== 'undefined' && new URLSearchParams(location.search).get('end') === 'b'
};
/** The file name of an added still or clip under the chosen ending. */
const named = (name: string, whole: boolean) => (whole ? `${name}w` : name);

/**
 * One cut of the walk. The wide cut is the film as it was shot (16:9); the upright one is a 4:5
 * crop of the same film that follows the part of each scene the scene is about.
 */
export type Cut = {
	dir: 'd' | 'p';
	/** the frame's shape, width over height */
	ratio: number;
	/** the cut is already cropped to its scene: it holds the middle */
	cropped: boolean;
};

export const WIDE: Cut = { dir: 'd', ratio: 16 / 9, cropped: false };
export const TALL: Cut = { dir: 'p', ratio: 4 / 5, cropped: true };

export const still = (cut: Cut, i: number, whole = ending.whole) =>
	i >= FIRST_OWN_STILL ? own(`${cut.dir}/${named(STILLS[i], whole)}.webp`) : media(`${cut.dir}/${STILLS[i]}.webp`);
export const poster = (cut: Cut) => media(`${cut.dir}/s0-poster.webp`);
export const frame = (cut: Cut, run: number, n: number) =>
	run >= FIRST_OWN_RUN
		? own(`${cut.dir}/${named(`r${run}`, ending.whole)}/${String(n).padStart(3, '0')}.webp`)
		: media(`${cut.dir}/r${run}/${String(n).padStart(3, '0')}.webp`);
/** A 4:5 picture of an activity post, in this revision's own folder. */
export const post = (name: string) => own(`a/${name}.webp`);
