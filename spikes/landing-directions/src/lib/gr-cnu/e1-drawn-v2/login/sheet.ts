// The pencil on the sheet by the window. The lines of the drawing (plan.ts) are laid down a handful at a time on a canvas that
// lies where the drawing is in the photograph; once all of them are there, the lights go on in the house that was drawn.
import { clamp } from '../walk/timeline.js';
import type { Handful } from './plan.js';

/** Where the canvas lies on the photograph, in its units: a little more than the drawing takes (the same in Stage.svelte). */
const LIES = { x: 736, y: 549, w: 586, h: 190 };
/** The photograph's width, in units. */
const WIDE = 1500;

const INK = '#20252b';
/** Cut and outline · the rest of the building · what repeats and what only helps: how wide (units), and how dark. */
const PENS = [
	[0.83, 0.9],
	[0.63, 0.78],
	[0.44, 0.62]
] as const;

/** When each part of the drawing is begun, and when it is done (ms). */
const TIMES: readonly (readonly [number, number])[] = [
	[200, 1000], // the lines that run from one drawing to the other
	[450, 1500], // the front of the house
	[1050, 2900], // its roof
	[1300, 2650], // its windows and its door
	[2000, 3050], // the balcony
	[1650, 3050], // what is cut
	[2600, 3950], // its hatching, and what keeps the house warm
	[2950, 4150], // what is in the rooms
	[3350, 4550], // the tree, the shrubs, the one coming home
	[4050, 4800] // the measures
];
/** The lights go on after it, one room after another (ms). */
const LIGHTS = [5000, 5300, 5500];

export type Sheet = {
	/** The photograph is `w` px wide, on a screen with `ratio` pixels to a px. */
	fit(w: number, ratio: number): void;
	draw(lines: readonly Handful[]): void;
	stop(): void;
};

/** `lit`: so many of the lights are on by now. */
export function sheet(canvas: HTMLCanvasElement, lit: (n: number) => void): Sheet | null {
	const ctx = canvas.getContext('2d');
	/** The lines that are done. */
	const laid = document.createElement('canvas');
	const down = laid.getContext('2d');
	if (!ctx || !down) return null;

	type Hand = { kind: number; long: number; path: Path2D; at: number; for: number; done: boolean };
	let hands: Hand[] = [];
	let clock = 0;
	let on = 0;
	let raf = 0;
	let before = 0;

	function pencil(g: CanvasRenderingContext2D, all: Iterable<Hand>, how?: (h: Hand) => void) {
		const s = canvas.width / LIES.w / 10;
		g.setTransform(s, 0, 0, s, -LIES.x * 10 * s, -LIES.y * 10 * s);
		g.lineCap = g.lineJoin = 'round';
		g.strokeStyle = INK;
		for (const h of all) {
			[g.lineWidth, g.globalAlpha] = [PENS[h.kind][0] * 10, PENS[h.kind][1]];
			how?.(h);
			g.stroke(h.path);
		}
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.globalAlpha = 1;
	}
	function paint() {
		if (!canvas.width) return;
		const doing: Hand[] = [];
		const done: Hand[] = [];
		for (const h of hands) {
			if (h.done || clock <= h.at) continue;
			if (clock < h.at + h.for) doing.push(h);
			else {
				h.done = true;
				done.push(h);
			}
		}
		pencil(down!, done);
		ctx!.clearRect(0, 0, canvas.width, canvas.height);
		ctx!.drawImage(laid, 0, 0);
		pencil(ctx!, doing, (h) => {
			// drawn from its beginning on: a hand starts slowly and ends slowly
			const t = (clock - h.at) / h.for;
			const long = h.long * 10 + 12;
			ctx!.setLineDash([long, long]);
			ctx!.lineDashOffset = long * (1 - t * t * (3 - 2 * t));
		});
		ctx!.setLineDash([]);
	}
	function step(now: number) {
		raf = 0;
		const dt = before ? clamp(now - before, 0, 50) : 16;
		before = now;
		clock += dt;
		paint();
		while (on < LIGHTS.length && clock >= LIGHTS[on]) lit(++on);
		if (on < LIGHTS.length) raf = requestAnimationFrame(step);
	}
	/** All the lines there are, once more. */
	function again() {
		[laid.width, laid.height] = [canvas.width, canvas.height];
		for (const h of hands) h.done = false;
		paint();
	}
	canvas.addEventListener('contextrestored', again);

	return {
		fit(w, ratio) {
			const s = (w / WIDE) * ratio;
			const size = [Math.round(LIES.w * s), Math.round(LIES.h * s)];
			if (!size[0] || (canvas.width === size[0] && canvas.height === size[1])) return;
			[canvas.width, canvas.height] = size;
			again();
		},
		draw(lines) {
			const parts = TIMES.map((_, i) => lines.filter(([part]) => part === i));
			hands = parts.flatMap((own, i) => {
				const [from, till] = TIMES[i];
				// several are always under way, as if more than one hand drew
				const over = Math.max(2.5, own.length * 0.12);
				const each = (till - from) / (own.length + over);
				return own.map(([, kind, long, d], n) => ({ kind, long, path: new Path2D(d), at: from + n * each, for: each * (over + 1), done: false }));
			});
			raf ||= requestAnimationFrame(step);
		},
		stop() {
			cancelAnimationFrame(raf);
			canvas.removeEventListener('contextrestored', again);
			laid.width = laid.height = canvas.width = canvas.height = 0;
		}
	};
}
