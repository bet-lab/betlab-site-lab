// The landing's AI scene as a building and its digital twin (`?ai=t2`, scenes.ts `trialPhoto`): the long limestone
// building of `?ai=t` at the far edge of its still pool, whose reflection is the twin.
//
// Nothing is drawn over the photograph but the photograph itself with its rooms lit (`ai-twin-2-*`, MEDIA.md): the
// building's windows, and the same windows as the ripples show them. In the water a light comes on that the building
// above does not have, so the picture in the water reads as another building, one that goes first:
//
// 1. try: the twin lights a wing or a whole floor, one plan after another, in a pale light, each let go again;
// 2. keep: a fourth plan comes on, stays, and its light turns warm;
// 3. follow: the building above lights the same rooms, floor after floor away from the water line, and the two hold it
//    together; then both let it go, and the twin tries again.
//
// The water moves a little all the while: its part of the photograph is drawn again in thin rows, each a hair to the
// side and up or down, more toward the viewer; the rooms' light moves with it. The facade is square to the camera, so
// a room is a rectangle of the picture and its reflection is that rectangle mirrored about the water line (`A`), a
// little shortened (`K`), as measured (px of the photographs as the stage shows them).
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';
import { clamp, ease } from './depth-cam.js';
import { storyOf, watch } from './sight.js';

/** a room: its floor (0 the ground … 3 the roof's) and its window, photograph px (x0, y0, x1, y1) */
type Room = readonly [number, number, number, number, number];
type Geo = {
	w: number;
	h: number;
	/** the water line at the building's foot */
	A: number;
	/** how far past its own place the ripples carry a window's reflection, px */
	px: number;
	py: number;
	rooms: readonly Room[];
};
/** the reflection's shortening */
const K = 0.985;

const GEO: Record<FrameId, Geo> = {
	L: {
		w: 2336,
		h: 1752,
		A: 1033.2,
		px: 9,
		py: 10,
		rooms: [
			[3, 230, 566, 375, 593], [3, 427, 566, 477, 593], [3, 533, 566, 585, 593], [3, 709, 557, 733, 639], [3, 795, 538, 847, 632], [3, 913, 538, 964, 632],
			[3, 1035, 561, 1148, 594], [3, 1215, 564, 1265, 593], [3, 1352, 564, 1403, 593], [3, 1463, 564, 1512, 593], [3, 1577, 564, 1665, 593], [3, 2009, 564, 2152, 593],
			[2, 237, 660, 287, 754], [2, 355, 660, 406, 754], [2, 473, 660, 524, 754], [2, 112, 677, 169, 719], [2, 621, 673, 654, 741], [2, 710, 673, 733, 741],
			[2, 795, 660, 847, 753], [2, 913, 660, 964, 753], [2, 1036, 676, 1149, 719], [2, 1185, 676, 1298, 719], [2, 1369, 659, 1420, 752], [2, 1485, 659, 1537, 752],
			[2, 1809, 659, 1859, 752], [2, 1927, 659, 1978, 752], [2, 2045, 659, 2096, 752], [2, 1601, 673, 1624, 743], [2, 1679, 673, 1712, 743], [2, 2164, 677, 2219, 719],
			[1, 237, 784, 287, 878], [1, 355, 784, 406, 878], [1, 473, 784, 524, 878], [1, 112, 795, 169, 844], [1, 621, 793, 654, 861], [1, 710, 793, 733, 861],
			[1, 795, 784, 847, 877], [1, 913, 784, 964, 877], [1, 1036, 793, 1149, 844], [1, 1185, 793, 1298, 844], [1, 1369, 783, 1420, 876], [1, 1485, 783, 1537, 876],
			[1, 1809, 783, 1859, 876], [1, 1927, 783, 1978, 876], [1, 2045, 783, 2096, 876], [1, 1601, 793, 1624, 863], [1, 1679, 793, 1712, 863], [1, 2164, 795, 2219, 844],
			[0, 237, 909, 287, 989], [0, 355, 909, 406, 989], [0, 112, 914, 169, 988], [0, 621, 912, 654, 983], [0, 710, 912, 733, 983], [0, 795, 909, 847, 989],
			[0, 913, 909, 964, 989], [0, 1036, 913, 1149, 988], [0, 1185, 913, 1298, 988], [0, 1369, 907, 1420, 987], [0, 1485, 907, 1537, 987], [0, 1927, 907, 1978, 987],
			[0, 2045, 907, 2096, 987], [0, 1601, 912, 1624, 984], [0, 1679, 912, 1712, 984], [0, 2164, 914, 2219, 988], [0, 497, 910, 547, 1017], [0, 1787, 908, 1835, 1017]
		]
	},
	V: {
		w: 1817,
		h: 2272,
		A: 1328.8,
		px: 11,
		py: 12,
		rooms: [
			[3, 0, 716, 24, 749], [3, 96, 716, 161, 749], [3, 324, 703, 354, 809], [3, 433, 678, 498, 800], [3, 584, 678, 649, 800], [3, 742, 707, 890, 751],
			[3, 974, 715, 1039, 749], [3, 1150, 715, 1215, 749], [3, 1292, 715, 1356, 749], [3, 1439, 715, 1553, 749], [2, 20, 838, 85, 960], [2, 433, 838, 498, 960],
			[2, 584, 838, 649, 960], [2, 1173, 838, 1238, 960], [2, 1323, 838, 1388, 960], [2, 1740, 838, 1803, 960], [2, 211, 855, 251, 944], [2, 324, 855, 354, 944],
			[2, 1472, 855, 1501, 944], [2, 1573, 855, 1614, 944], [2, 740, 862, 889, 915], [2, 933, 862, 1082, 915], [1, 20, 1000, 85, 1120], [1, 433, 1000, 498, 1120],
			[1, 584, 1000, 649, 1120], [1, 1173, 1000, 1238, 1120], [1, 1323, 1000, 1388, 1120], [1, 1740, 1000, 1803, 1120], [1, 211, 1012, 251, 1102], [1, 324, 1012, 354, 1102],
			[1, 1472, 1012, 1501, 1102], [1, 1573, 1012, 1614, 1102], [1, 740, 1014, 889, 1078], [1, 933, 1014, 1082, 1078], [0, 433, 1160, 498, 1265], [0, 584, 1160, 649, 1265],
			[0, 1173, 1160, 1238, 1265], [0, 1323, 1160, 1388, 1265], [0, 211, 1168, 251, 1262], [0, 324, 1168, 354, 1262], [0, 1472, 1168, 1501, 1262], [0, 1573, 1168, 1614, 1262],
			[0, 740, 1168, 889, 1267], [0, 933, 1168, 1082, 1267], [0, 48, 1166, 114, 1305], [0, 1710, 1166, 1774, 1305]
		]
	}
};

/** a plan: which rooms it lights, by floor and by how far across the front (0–1) */
type Plan = (floor: number, x: number) => boolean;
type Round = { tries: readonly Plan[]; kept: Plan };
/** what the twin goes through: the plans let go (a wing up to the loggias in the middle, a floor), then the one kept, always
 *  with the ground floor, the last to leave a low box */
const west: Plan = (f, x) => f < 3 && x < 0.56;
const east: Plan = (f, x) => f < 3 && x > 0.44;
const ROUNDS: readonly Round[] = [
	{ tries: [west, (f) => f === 2, east], kept: (f) => f <= 1 },
	{ tries: [(f) => f === 2, west, (f) => f === 0], kept: (f, x) => f === 0 || east(f, x) }
];

/** one round, s, and its steps */
const CYCLE = 13.8;
/** the plans let go: on, and off again */
const TRY = [
	[0.15, 1.6],
	[1.55, 3],
	[2.95, 4.4]
] as const;
/** the plan kept: on, then warm */
const KEEP = 4.4;
const TURN = [5.5, 6.3] as const;
/** the building follows, a floor every RISE seconds from the lowest lit one */
const FOLLOW = 6.5;
const RISE = 0.75;
/** both let it go */
const OUT = 13.1;
/** how long a plan takes to cross the front, and a room to light and to go out */
const SWEEP = 0.4;
const LIGHT = 0.35;
const GO = 0.22;
/** the still (reduced motion): the plan kept and warm in the twin, and the building with it */
const STILL_T = 9.4;

export const makeAITwin2: MakePainter = ({ front: ctx, back, frame }) => {
	const g = GEO[frame];
	const me = claimAI(ctx.canvas);
	const active = () => ownsAI(ctx.canvas, me);
	let view: View | undefined;
	/** the loop goes on where it was: on a turned screen, and on the page its link leads to */
	const story = storyOf<number>(ctx.canvas, 'the digital twin');
	let clock = story.from ?? 0;
	const eye = watch(ctx.canvas);
	/** the water's stir: none in the still, let in over a second when it moves */
	let stir = 0;
	const again = () => draw(stir);
	const lit = makePlate(frame, 'ai-twin-2', 'lit', active, again);
	const pale = makePlate(frame, 'ai-twin-2', 'try', active, again);
	const photo = makePlate(frame, 'ai-twin', 'fg', active, again);
	const shown = stagePhoto(ctx.canvas, frame, 'ai-twin', active, again);
	/** the pool with its light, before the ripples move it */
	const pond = typeof document === 'undefined' ? null : document.createElement('canvas');

	const rooms = g.rooms.map(([f, x0, y0, x1, y1]) => ({
		f,
		x: (x0 + x1) / 2 / g.w,
		up: [x0, y0, x1, y1] as const,
		down: [Math.max(0, x0 - g.px), Math.max(g.A + 2, g.A + K * (g.A - y1) - g.py), Math.min(g.w, x1 + g.px), Math.min(g.h, g.A + K * (g.A - y0) + g.py)] as const
	}));
	type R = (typeof rooms)[number];

	/** a part of a plate (photograph px) at its own place in the box */
	const part = (c: CanvasRenderingContext2D, im: HTMLImageElement, r: readonly [number, number, number, number], a: number) => {
		if (a < 0.004 || r[3] <= r[1]) return;
		const v = view!;
		const kx = im.naturalWidth / g.w;
		const ky = im.naturalHeight / g.h;
		c.globalAlpha = clamp(a);
		c.drawImage(im, r[0] * kx, r[1] * ky, (r[2] - r[0]) * kx, (r[3] - r[1]) * ky, v.ox + (r[0] / g.w) * v.dw, v.oy + (r[1] / g.h) * v.dh, ((r[2] - r[0]) / g.w) * v.dw, ((r[3] - r[1]) / g.h) * v.dh);
		c.globalAlpha = 1;
	};

	/** on at `t0`, crossing the front; off at `t1`, all at once but for a breath */
	const span = (r: R, t: number, t0: number, t1: number) => ease((t - t0 - SWEEP * r.x) / LIGHT) * (1 - ease((t - t1 - 0.12 * r.x) / GO));

	/** the twin's light at a moment */
	const twin = (c: CanvasRenderingContext2D, plans: Round, t: number, warmth: HTMLImageElement, cool: HTMLImageElement) => {
		const turn = ease((t - TURN[0]) / (TURN[1] - TURN[0]));
		for (const r of rooms) {
			let a = 0;
			TRY.forEach(([on, off], j) => {
				if (plans.tries[j](r.f, r.x)) a = Math.max(a, span(r, t, on, off));
			});
			const kept = plans.kept(r.f, r.x) ? span(r, t, KEEP, OUT) : 0;
			// pale under, warm over it as it is kept
			part(c, cool, r.down, Math.max(a, kept * (1 - turn * turn)));
			if (kept * turn > 0) part(c, warmth, r.down, kept * turn);
		}
	};

	/** the pool's rows as the ripples carry them */
	const water = (still: HTMLCanvasElement, y0: number, amp: number) => {
		const v = view!;
		const d = scaleOf(ctx.canvas, v);
		const step = 2;
		const deep = Math.max(1, v.oy + v.dh - y0);
		const k = v.dw / 1100;
		// at rest first, for the hair's width a row leaves open at the box's side
		ctx.drawImage(still, 0, 0, still.width, still.height, 0, y0, v.W, v.H - y0);
		for (let y = 0; y < v.H - y0; y += step) {
			const z = y / deep;
			// longer and slower toward the viewer; nothing at the water line itself
			const p = 26 * Math.log(1 + z * 9);
			const a = amp * k * ease(y / 26) * (0.35 + 2.1 * z);
			const dx = a * (0.62 * Math.sin(p - clock * 1.25) + 0.38 * Math.sin(p * 2.3 + clock * 0.9 + 1.7));
			const dy = a * 0.75 * Math.sin(p * 1.37 + clock * 1.05 + 0.6);
			const sy = clamp(y + dy, 0, v.H - y0 - step);
			ctx.drawImage(still, 0, sy * d, still.width, step * d, dx, y0 + y, v.W, step);
		}
	};

	const draw = (amp: number) => {
		if (!active()) return;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		const [warm, cool, own] = [lit.img(), pale.img(), photo.img()];
		if (!view || view.W < 2 || view.H < 2 || !warm || !cool || !shown()) return;
		const n = Math.floor(clock / CYCLE);
		const t = clock - n * CYCLE;
		const plans = ROUNDS[n % ROUNDS.length];
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, view.W, view.H);
		ctx.clip();

		// the building, after the twin: the lowest lit floor first
		const low = Math.min(...rooms.filter((r) => plans.kept(r.f, r.x)).map((r) => r.f));
		for (const r of rooms) if (plans.kept(r.f, r.x)) part(ctx, warm, r.up, span(r, t, FOLLOW + (r.f - low) * RISE, OUT));

		// the pool
		const y0 = Math.max(0, Math.round(view.oy + ((g.A + 2) / g.h) * view.dh));
		const c = pond?.getContext('2d');
		if (amp > 0 && pond && c && own && view.H - y0 > 4) {
			const d = scaleOf(ctx.canvas, view);
			const [W, H] = [Math.round(view.W * d), Math.round((view.H - y0) * d)];
			if (pond.width !== W || pond.height !== H) {
				pond.width = W;
				pond.height = H;
			}
			c.setTransform(d, 0, 0, d, 0, -y0 * d);
			c.imageSmoothingQuality = 'high';
			part(c, own, [0, g.A - 8, g.w, g.h], 1);
			twin(c, plans, t, warm, cool);
			water(pond, y0, amp);
		} else twin(ctx, plans, t, warm, cool);
		ctx.restore();
	};

	return {
		resize(v) {
			const first = !view;
			view = v;
			back.save();
			back.setTransform(1, 0, 0, 1, 0, 0);
			back.clearRect(0, 0, back.canvas.width, back.canvas.height);
			back.restore();
			for (const p of [lit, pale, photo]) p.want(v, scaleOf(ctx.canvas, v));
			// where its picture is at hand the water goes on as it was
			if (first && story.from !== undefined && photo.img()) stir = 1;
			draw(stir);
		},
		frame(now, dt) {
			if (!view) return;
			// a round begins when the picture is seen, not behind another scene
			const at = eye.step(dt);
			if (at !== 'on') clock = Math.ceil(clock / CYCLE - 1e-9) * CYCLE;
			// (nor before its pictures are in: what they show would have begun without them)
			if (at !== 'away' && lit.img() && pale.img() && shown()) clock += dt;
			story.keep(clock);
			if (photo.img()) stir = Math.min(1, stir + dt);
			draw(stir);
		},
		still() {
			// the next such moment, never an earlier one
			const mark = Math.floor(clock / CYCLE) * CYCLE + STILL_T;
			clock = clock <= mark + 1e-6 ? mark : mark + CYCLE;
			story.keep(clock);
			stir = 0;
			draw(0);
		}
	};
};
