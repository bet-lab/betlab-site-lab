// The script of the landing's pinned stage (Landing.svelte), in window heights of scrolling: when the opening draws in, when
// each area's picture comes, and how long it holds.
import { topics } from '#lib/site/topics.js';
import { TRIALS, type By } from '../context.js';
import { sceneOf, tells } from '../scenes.js';

export const HOLD = 0.4; // the opening, full window
export const DRAWN = 1.15; // the opening has drawn in to the frame
const START = 1.5; // the first area begins to come in
export const WIPE = 0.5; // each area: its bands come in,
export const HOLDS = 0.6; // then it holds;
// or, where its story goes with the scroll (scenes.ts `tells`), it is told so long: from a little before the last band
// is in to a little before the next area
export const EARLY = 0.08;
const RESTS = 0.16;
/** how much of a story's length (scenes.ts `tells`) it is told in, and of its early start, for what the stories go by */
export const PACES: Record<By, number> = { '': 0, scroll: 1, quick: 2 / 3 };
/** how long an area holds whose story takes so much scrolling at that pace (0: it has none to tell) */
export const holdOf = (long: number, pace: number) => (long ? long - EARLY * pace + RESTS : HOLDS);

export type Script = { at: number[]; end: number };
/** where each area begins to come in, and where the last one ends, for how long they hold */
export const scriptOf = (holds: number[]): Script => {
	const at = [START];
	for (const h of holds) at.push(at[at.length - 1] + WIPE + h);
	return { at, end: at[at.length - 1] };
};

/** what the stage's section is found by, and the rule that says how long it is until the page runs */
export const SECTION = 'e3-scroll';
export const LONG = 'e3-long';
/**
 * The head's own line, like the shell's (box.svelte.ts): the stage is as long as the address asks before anything is drawn.
 * The pages are written out ahead of time, without the address, and a browser takes a reader who comes back, or loads the
 * page again, to where they were before the page runs: on the shorter stage that was written out there is no such place.
 */
export const EARLY_LONG = (() => {
	const holds = topics.map(({ id }) => {
		const scene = sceneOf[id];
		return [TRIALS[scene] ?? '', Object.entries(tells[scene] ?? {})];
	});
	const run = `const q=new URLSearchParams(location.search);const pace=new Map(${JSON.stringify(Object.entries(PACES))}).get(q.get('by')??'');if(!pace)return;let end=${START + 1};for(const[key,tells]of ${JSON.stringify(holds)}){const long=new Map(tells).get((key&&q.get(key))||'');end+=${WIPE}+(long?(long-${EARLY})*pace+${RESTS}:${HOLDS})}const s=document.createElement('style');s.id='${LONG}';s.textContent='.${SECTION}{--end:'+end+'!important}';document.head.append(s)`;
	return `<script>(()=>{${run}})()</script>`;
})();
