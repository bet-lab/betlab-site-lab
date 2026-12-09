/** The photographs, how the screen looks at them, and what the scroll does. Shared by the drawing
 *  loop and by the page, so the words and the lens keep the same time.
 *
 *  Spaces. `q` is a photograph in units of its own height (x runs 0…ASPECT, y runs 0…1). `s` is the
 *  screen, in a unit that does not change with the scene; `frame` says where a scene's photograph
 *  lies on it. */

export const IMG = { w: 2720, h: 1536 };
export const ASPECT = IMG.w / IMG.h;
type P = [number, number];
const px = (x: number, y: number): P => [x / IMG.h, y / IMG.h];

/** The screen. `s` is measured in `unit` CSS px (k = 1 / unit) from the middle of the top edge.
 *  On a tall screen the object stands above the words; `zone` is the height kept for the words. */
export type View = { w: number; h: number; tall: boolean; k: number; y0: number; zone: number };

export function view(w: number, h: number): View {
	const tall = w / h < 1;
	return { w, h, tall, k: 1 / Math.min(h, 1.5 * w), y0: 0, zone: tall ? Math.max(0.3 * h, 290) : 0 };
}

export const toS = (v: View, x: number, y: number): P => [(x - v.w / 2) * v.k, (y - v.y0) * v.k];
export const toScreen = (v: View, sx: number, sy: number): P => [v.w / 2 + sx / v.k, v.y0 + sy / v.k];

export type Scene = {
	id: string;
	/** which photograph (and map) lies under the lens */
	photo: 'heat' | 'molecules' | 'inference' | 'learning' | 'control' | 'end';
	/** start, in screens of scroll */
	from: number;
	/** the reading the lens gives: 0 heat, 1 molecules, 2 inference, 3 learning, 4 control, 5 plain glass */
	eye: number;
	/** the box the objects take up in the photograph (q): x0, x1, y0, y1 */
	box: [number, number, number, number];
	/** the objects run off the photograph's edges: they are not fitted, and the edges dissolve */
	bleed?: boolean;
	/** q.x where the objects begin: the words keep to the left of it on a wide screen */
	free: number;
	/** where the lens rests when nobody is steering it (q): wide screen, tall screen */
	rest: P[];
	restTall: P[];
	/** lens size against the usual, and seconds at each resting place */
	size: number;
	dwell: number;
};

const coil = { frost: px(2215, 345), inlet: px(1340, 900), mid: px(1840, 600) };

export const SCENES: Scene[] = [
	{ id: 'top', photo: 'heat', from: 0, eye: 0, box: [980 / IMG.h, 2490 / IMG.h, 125 / IMG.h, 1295 / IMG.h], free: 0.345, rest: [coil.frost, coil.inlet, coil.mid], restTall: [coil.frost, coil.mid], size: 1.36, dwell: 5.2 },
	{ id: 'heat', photo: 'heat', from: 0.8, eye: 0, box: [980 / IMG.h, 2490 / IMG.h, 125 / IMG.h, 1295 / IMG.h], free: 0.345, rest: [coil.inlet, coil.frost], restTall: [coil.mid, coil.frost], size: 1.36, dwell: 5.6 },
	{ id: 'molecules', photo: 'molecules', from: 1.85, eye: 1, box: [1240 / IMG.h, 2570 / IMG.h, 130 / IMG.h, 1160 / IMG.h], free: 0.4, rest: [px(1480, 700), px(2270, 800), px(1720, 1020)], restTall: [px(1560, 700), px(2180, 820)], size: 1.2, dwell: 6 },
	{ id: 'inference', photo: 'inference', from: 3.1, eye: 2, box: [1170 / IMG.h, 2530 / IMG.h, 90 / IMG.h, 1345 / IMG.h], free: 0.4, rest: [px(1826, 768), px(2250, 1080), px(1640, 470)], restTall: [px(1826, 768), px(2200, 1050)], size: 1.3, dwell: 6.5 },
	{ id: 'learning', photo: 'learning', from: 4.35, eye: 3, box: [930 / IMG.h, 2720 / IMG.h, 0 / IMG.h, 1536 / IMG.h], bleed: true, free: 0.325, rest: [px(1900, 700), px(2330, 480), px(1660, 1040)], restTall: [px(1760, 640), px(1560, 1020)], size: 1.5, dwell: 7 },
	{ id: 'control', photo: 'control', from: 5.6, eye: 4, box: [1130 / IMG.h, 2450 / IMG.h, 120 / IMG.h, 1215 / IMG.h], free: 0.4, rest: [px(1930, 680), px(1470, 430), px(2060, 1040)], restTall: [px(1860, 680), px(1540, 440)], size: 1.45, dwell: 7 },
	{ id: 'contact', photo: 'end', from: 6.85, eye: 5, box: [1450 / IMG.h, 2350 / IMG.h, 250 / IMG.h, 1150 / IMG.h], free: 0.5, rest: [px(1900, 660), px(2140, 800)], restTall: [px(1900, 700)], size: 1.25, dwell: 8 }
];

/** screens of scroll in the whole page (its height is this plus one screen) */
export const LENGTH = 7.75;
/** half the stretch of scroll over which the lens opens on the next photograph and closes again */
export const HALF = 0.2;

export const smooth = (a: number, b: number, x: number): number => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

export function sceneAt(p: number): number {
	let i = 0;
	for (let n = 1; n < SCENES.length; n++) if (p >= SCENES[n].from) i = n;
	return i;
}

/** a new photograph arrives with scene `n` */
const cuts = (n: number): boolean => n > 0 && SCENES[n].photo !== SCENES[n - 1].photo;

/** What is on screen at scroll `p`. Outside the lens lies the photograph of scene `a`. Inside it,
 *  the reading of `a` gives way to the reading of `b` (on b's photograph) from the middle outwards
 *  as `mix` goes 0…1. `open` is how far the lens has opened towards covering the screen. */
export function stateAt(p: number, hard = false): { a: number; b: number; mix: number; open: number } {
	for (let n = 1; n < SCENES.length; n++) {
		const at = SCENES[n].from;
		if (!cuts(n) || p <= at - HALF || p >= at + HALF) continue;
		if (hard) break;
		const t = (p - (at - HALF)) / (2 * HALF);
		const open = smooth(0, 1, 1 - Math.abs(2 * t - 1));
		if (t < 0.5) return { a: n - 1, b: n, mix: smooth(0.2, 0.94, t * 2), open };
		return { a: n, b: n, mix: 0, open };
	}
	const s = sceneAt(p);
	return { a: s, b: s, mix: 0, open: 0 };
}

/** How present the words of scene `n` are at scroll `p`: they are gone while the lens is open. */
export function wordsAt(n: number, p: number, hard = false): number {
	const from = SCENES[n].from;
	const to = n + 1 < SCENES.length ? SCENES[n + 1].from : Infinity;
	if (hard) return p >= from && p < to ? 1 : 0;
	const g0 = cuts(n) ? HALF * 0.62 : 0.04;
	const g1 = n + 1 < SCENES.length && cuts(n + 1) ? HALF * 0.78 : 0.04;
	const rise = n === 0 ? 1 : smooth(from + g0, from + g0 + 0.15, p);
	const fall = to === Infinity ? 1 : 1 - smooth(to - g1 - 0.15, to - g1, p);
	return Math.min(rise, fall);
}

/** Where the photograph of scene `n` lies on the screen: `S` CSS px to one photograph height, and
 *  the CSS place of its top left corner. Wide: the objects stand right of the words, whole, and the
 *  photograph covers the screen when that leaves the words room. Tall: the objects stand whole above
 *  the words. Past the photograph's edges the slab goes on (the shader folds its bare part out). */
export function frame(v: View, n: number): { S: number; ox: number; oy: number } {
	const sc = SCENES[n];
	const [x0, x1, y0, y1] = sc.box;
	const head = 64;
	if (v.tall) {
		const room = v.h - v.zone - head;
		if (sc.bleed) {
			const S = Math.max(v.w / (x1 - x0), (v.h - v.zone) / 0.88);
			const mid = Math.min(ASPECT - (v.w / S) / 2, (x0 + x1) / 2 + 0.04);
			return { S, ox: v.w / 2 - mid * S, oy: 0 };
		}
		const S = Math.min((v.w - 24) / (x1 - x0), room / (y1 - y0));
		return { S, ox: v.w / 2 - ((x0 + x1) / 2) * S, oy: head + room * 0.56 - ((y0 + y1) / 2) * S };
	}
	const gut = Math.max(24, v.w * 0.04);
	const words = Math.min(420, Math.max(260, 0.27 * v.w));
	const cover = Math.max(v.h, v.w / ASPECT);
	let S = Math.min((v.w - gut - words - 40) / (x1 - x0), sc.bleed ? Infinity : (v.h - head - 16) / (y1 - y0));
	if (S >= 0.9 * cover) S = Math.min(Math.max(S, cover), cover * 1.0001);
	let right = Math.min(ASPECT, x1 + 16 / S);
	// never past the photograph's left edge
	if (v.w > right * S) {
		S = v.w / right;
		right = Math.min(ASPECT, x1 + 16 / S);
	}
	let oy = (head + v.h) / 2 - ((y0 + y1) / 2) * S;
	if (S >= v.h) oy = Math.min(0, Math.max(v.h - S, oy));
	return { S, ox: v.w - right * S, oy };
}

/** Where the words of a scene may stand, in CSS px. Wide: the bare slab left of the objects.
 *  Tall: the slab under them. */
export function wordsBox(v: View, n: number): { left: number; width: number } {
	const gut = v.tall ? 20 : Math.max(24, v.w * 0.04);
	if (v.tall) return { left: gut, width: Math.min(v.w - 2 * gut, 560) };
	const f = frame(v, n);
	const edge = f.ox + Math.min(SCENES[n].box[0], SCENES[n].free * ASPECT + 0.03) * f.S;
	return { left: gut, width: Math.max(240, Math.min(edge - gut - 24, 600)) };
}
