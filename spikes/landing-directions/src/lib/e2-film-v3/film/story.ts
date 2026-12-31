// The frames whose story goes with the page's scroll where the address asks for it (`?by=scroll`): how much of the scroll
// each one takes, in window heights. A frame told so is given how far it has got (0 … 1, Run.frame's `told`) and draws that
// moment: scrolled back it goes back, and at one place of the page it is one picture. What only lives in the frame (the
// cloud, the air, a glow's swell) keeps to the time. A frame without a length here, and every frame without `by=scroll`,
// tells its story in time.
import { onLanding } from '../context.js';
import type { SceneId } from './types.js';

type Story = {
	/** The parameter of the address that asks for one of the frame's versions; none, where it has but one. */
	key?: string;
	/** By version ('': the frame as it is where none is asked for), the scroll its story takes. */
	long: Record<string, number>;
	/** The versions that are told on the landing only (on every other page the address gives the frame as it is). */
	landing?: readonly string[];
	/** How long the whole of it takes where it goes by itself (s), where that is not PACE. */
	alone?: number;
	/** From where on in a version's story its still may stand in for it, where the still is not how it ends. */
	still?: Record<string, number>;
};
export const STORIES: Partial<Record<SceneId, Story>> = {
	open: { long: { '': 1.4 } },
	probabilistic: { key: 'prob', long: { a: 1.6, b: 3.2 }, landing: ['b'] },
	// (the still of c is the moment the shadow meets the line: before the sun is out the photograph is nearer to it)
	ai: { key: 'ai', long: { b: 1.2, c: 2.8, d: 2.8, e: 2, f: 2.2 }, landing: ['c', 'd', 'e', 'f'], still: { c: 0.5, d: 0.8, e: 0.95, f: 0.95 } },
	exergy: { key: 'exergy', long: { b: 1.4 }, alone: 7 },
	renewable: { long: { '': 1.6 } },
	// (four people, each with a line or two to read)
	environment: { long: { '': 1.6 }, alone: 19 }
};

/** Whether the address has the stories go with the scroll. */
export const byScroll = (search: string) => new URLSearchParams(search).get('by') === 'scroll';

/** The version of a frame the query `search` asks for. */
const versionOf = (id: SceneId, search: string) => {
	const key = STORIES[id]?.key;
	return key ? (new URLSearchParams(search).get(key) ?? '') : '';
};

/** The scroll the frame's story takes on the open page under the query `search` (0: it has none that goes with it). */
export const storyOf = (id: SceneId, search: string): number => {
	const of = STORIES[id];
	if (!of || !byScroll(search)) return 0;
	const v = versionOf(id, search);
	return Object.hasOwn(of.long, v) && !(of.landing?.includes(v) && !onLanding()) ? of.long[v] : 0;
};

/** While a canvas is away for a moment (its page was hidden, a phone was turned) the still may stand in for the story from
 *  here on: from close to its end, as the still is how it ends, or from where the story says. Before that the photograph
 *  it begins with does. */
export const stillFrom = (id: SceneId, search: string) => STORIES[id]?.still?.[versionOf(id, search)] ?? 0.9;

/** The picture follows the page: it is this far behind it (s), goes no faster than so many stories a second and, near
 *  its place, no slower than so many. */
export const [BEHIND, FASTEST, SLOWEST] = [0.13, 1.6, 0.2];
/** Where there is nothing to scroll through (a research area's head) the story goes by itself, once: so many seconds for
 *  each window height of it, */
const PACE = 2.8;
/** or, for one that is `long`, all of it in so many. */
export const aloneFor = (id: SceneId, long: number) => STORIES[id]?.alone ?? PACE * long;

/** Where each story was last seen, for the page that takes it up next: an area's head goes on from where the landing
 *  left it, no longer than SINCE seconds ago. */
const left = new Map<string, { told: number; when: number }>();
const SINCE = 5;
const storyAt = (id: SceneId, search: string) => `${id} ${versionOf(id, search)}`;
export const leave = (id: SceneId, search: string, told: number) => void left.set(storyAt(id, search), { told, when: performance.now() });
export const leftAt = (id: SceneId, search: string): number | undefined => {
	const it = left.get(storyAt(id, search));
	return it && performance.now() - it.when < SINCE * 1000 ? it.told : undefined;
};

/** A frame whose page was written out with its still standing (a research area's head) begins such a story at its
 *  photograph: the pictures are named so before the first paint, after a version has named its own, and described so
 *  (`photo`: what the photograph shows, by version). */
export const onceEarly = (id: SceneId, photo: Record<string, string>) => {
	const of = STORIES[id];
	if (!of) return '';
	const here = JSON.stringify(Object.keys(of.long).filter((v) => !of.landing?.includes(v)));
	return `<script>(function(){var q=new URLSearchParams(location.search);if(q.get('by')!=='scroll'${of.key ? `||${here}.indexOf(q.get('${of.key}'))<0` : ''}||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var a=${JSON.stringify(photo).replaceAll('<', '\\u003c')}[${of.key ? `q.get('${of.key}')` : `''`}];document.currentScript.parentNode.querySelectorAll('img').forEach(function(i){i.setAttribute('src',i.getAttribute('src').replace(/-read\\.webp$/,'.webp'));if(a)i.alt=a})})()</script>`;
};
