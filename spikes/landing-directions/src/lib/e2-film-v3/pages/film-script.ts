// The script of the landing's pinned film (Landing.svelte), in window heights of scrolling: where each frame begins to
// come up over the one before, and how long the film is.
import { topics } from '#lib/site/topics.js';
import { STORIES, storyOf } from '../film/story.js';
import type { SceneId } from '../film/types.js';

/** The opening, and each area after it: its wipe, then its reading and its words, then it holds. */
const OPEN = 0.55;
export const STEP = 1.15;
export const WIPE = 0.4;
/** An area's reading has all come, and its story, where that goes with the scroll (film/story.ts), begins; */
export const READ = 0.54;
/** the story told, the frame stands this long before the next one comes. */
const REST = 0.16;

export const FRAMES: SceneId[] = ['open', ...topics.map(({ id }) => id)];

/** How long a frame has the film to itself, for how much of the scroll its story takes. */
const holdOf = (k: number, long: number) => (long ? (k ? READ : 0) + long + REST : k ? STEP : OPEN);

export type Script = {
	/** How much of the scroll each frame's story takes (0: it goes with the time). */
	long: number[];
	/** Where each frame begins to come up (the opening is there before any scrolling), and where the last one ends. */
	at: number[];
	len: number;
};
export const scriptOf = (search: string): Script => {
	const long = FRAMES.map((id) => storyOf(id, search));
	const at = [-9];
	let len = 0;
	for (const [k, l] of long.entries()) {
		if (k) at.push(len);
		len += holdOf(k, l);
	}
	return { long, at, len };
};

/** What the film's section is found by, and the rule that says how long it is until the page runs. */
export const FILM = 'e2-scroll';
export const LONG = 'e2-long';
/**
 * The head's own line: the film is as long as the address asks before anything is drawn. The pages are written out ahead of
 * time, without the address, and a browser takes a reader who comes back, or loads the page again, to where they were before
 * the page runs: on the shorter film that was written out there is no such place. With motion reduced nothing is told by the
 * scroll, and the rule does not hold.
 */
export const EARLY_LONG = (() => {
	const holds = FRAMES.map((id, k) => {
		const of = STORIES[id];
		return [of?.key ?? '', holdOf(k, 0), Object.fromEntries(Object.entries(of?.long ?? {}).map(([v, long]) => [v, holdOf(k, long)]))];
	});
	const run = `const q=new URLSearchParams(location.search);if(q.get('by')!=='scroll')return;let n=1;for(const[key,hold,by]of ${JSON.stringify(holds)}){const v=key?q.get(key):'';n+=v!==null&&Object.hasOwn(by,v)?by[v]:hold}const s=document.createElement('style');s.id='${LONG}';s.textContent='@media (prefers-reduced-motion:no-preference){.${FILM}{--len:'+n+'!important}}';document.head.append(s)`;
	return `<script>(()=>{${run}})()</script>`;
})();
