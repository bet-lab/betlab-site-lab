/** Where things are on the desk, how the screen looks at it, and what the scroll does. Shared by
 *  the drawing loop and by the page, so the words and the lens keep the same time. */

export const IMG = { w: 2720, h: 1536 };
export const ASPECT = IMG.w / IMG.h;

/** How the photograph covers a screen. On a tall screen it is turned a quarter clockwise, so the
 *  objects still fill it. `k` is photograph heights per CSS px. */
export type View = { w: number; h: number; portrait: boolean; k: number };

export function view(w: number, h: number): View {
	const portrait = w / h < 0.9;
	const s = portrait ? Math.max(w / IMG.h, h / IMG.w) : Math.max(w / IMG.w, h / IMG.h);
	return { w, h, portrait, k: 1 / (s * IMG.h) };
}

export function toQ(v: View, x: number, y: number): [number, number] {
	const dx = (x - v.w / 2) * v.k;
	const dy = (y - v.h / 2) * v.k;
	return v.portrait ? [ASPECT / 2 + dy, 0.5 - dx] : [ASPECT / 2 + dx, 0.5 + dy];
}

export function toScreen(v: View, qx: number, qy: number): [number, number] {
	const a = (qx - ASPECT / 2) / v.k;
	const b = (qy - 0.5) / v.k;
	return v.portrait ? [v.w / 2 - b, v.h / 2 + a] : [v.w / 2 + a, v.h / 2 + b];
}

type P = [number, number];
const mug: P = [0.3295, 0.2524];
const battery: P = [0.6847, 0.4871];
const phone: P = [0.3339, 0.7405];
const flask: P = [1.0124, 0.2934];
const plant: P = [1.4615, 0.248];
const sink: P = [1.4526, 0.737];

export type Scene = {
	id: string;
	/** start, in screens of scroll */
	from: number;
	/** which reading the lens gives: 0 heat … 4 control, 5 every object in its own */
	eye: number;
	/** where the lens rests when nobody is steering it: wide screen, tall screen */
	rest: P[];
	restTall: P[];
	/** lens size against the usual */
	size: number;
	/** seconds at each resting place */
	dwell: number;
};

export const SCENES: Scene[] = [
	{ id: 'top', from: 0, eye: 0, rest: [[0.36, 0.275], sink, phone, [1.02, 0.36]], restTall: [mug, phone, battery], size: 1.2, dwell: 4.6 },
	{ id: 'heat', from: 0.8, eye: 0, rest: [sink, [0.36, 0.275]], restTall: [mug, phone], size: 1.2, dwell: 5.5 },
	{ id: 'molecules', from: 1.8, eye: 1, rest: [battery, flask], restTall: [battery, mug], size: 1, dwell: 6 },
	{ id: 'inference', from: 2.9, eye: 2, rest: [flask, plant], restTall: [phone, mug], size: 1, dwell: 6.5 },
	{
		id: 'learning',
		from: 4.0,
		eye: 3,
		rest: [
			[1.25, 0.4],
			[0.38, 0.4]
		],
		restTall: [
			[0.5, 0.42],
			[0.36, 0.5]
		],
		size: 1.75,
		dwell: 7
	},
	{ id: 'control', from: 5.1, eye: 4, rest: [[0.3, 0.7], [1.5, 0.6]], restTall: [[0.86, 0.3], phone], size: 1.4, dwell: 7 },
	{ id: 'contact', from: 6.2, eye: 5, rest: [[ASPECT / 2, 0.5]], restTall: [[ASPECT / 2, 0.5]], size: 1, dwell: 9 }
];

/** screens of scroll in the whole page (its height is this plus one screen) */
export const LENGTH = 7.2;
/** half the stretch of scroll over which one reading gives way to the next */
export const BLEND = 0.24;

export const smooth = (a: number, b: number, x: number): number => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

export function sceneAt(p: number): number {
	let i = 0;
	for (let n = 1; n < SCENES.length; n++) if (p >= SCENES[n].from) i = n;
	return i;
}

/** The two readings in the lens at scroll `p` and how far the second has taken over. */
export function eyesAt(p: number, hard = false): { a: number; b: number; mix: number } {
	for (let n = 1; n < SCENES.length; n++) {
		const at = SCENES[n].from;
		const a = SCENES[n - 1].eye;
		const b = SCENES[n].eye;
		if (a !== b && p > at - BLEND && p < at + BLEND) {
			if (hard) return p < at ? { a, b: a, mix: 0 } : { a: b, b, mix: 0 };
			return { a, b, mix: smooth(at - BLEND, at + BLEND, p) };
		}
	}
	const e = SCENES[sceneAt(p)].eye;
	return { a: e, b: e, mix: 0 };
}

/** How present the words of scene `n` are at scroll `p`: they leave before the next arrive. */
export function wordsAt(n: number, p: number, hard = false): number {
	const from = SCENES[n].from;
	const to = n + 1 < SCENES.length ? SCENES[n + 1].from : Infinity;
	if (hard) return p >= from && p < to ? 1 : 0;
	const rise = n === 0 ? 1 : smooth(from + 0.03, from + 0.2, p);
	const fall = to === Infinity ? 1 : 1 - smooth(to - 0.2, to - 0.03, p);
	return Math.min(rise, fall);
}

/** The lens opening until its reading covers the desk, at the end. */
export const openAt = (p: number): number => smooth(SCENES[6].from - 0.12, SCENES[6].from + 0.5, p);

/** Where the words stand, in CSS px: on a wide screen the clear stretch of desk between the phone
 *  and the heat sink, below the battery; on a tall one the foot of the screen. */
export function wordsBox(v: View): { left: number; width: number; bottom: number; height: number } {
	if (v.portrait) return { left: 20, width: v.w - 40, bottom: 28, height: v.h * 0.3 };
	const gut = Math.max(24, v.w * 0.04);
	const left = Math.max(gut, toScreen(v, 0.322 * ASPECT, 0.5)[0]);
	const right = Math.min(v.w - gut, toScreen(v, 0.715 * ASPECT, 0.5)[0]);
	return { left, width: Math.min(right - left, 680), bottom: Math.max(40, v.h * 0.075), height: v.h * 0.3 };
}
