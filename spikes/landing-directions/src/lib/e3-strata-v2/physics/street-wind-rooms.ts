// The rooms behind the open windows of the right block's top floor (`?env=a`). They face the way the wind along the street
// comes from. While the wind blows across, no air goes through them, and they are warm as the street is: the warmth is seen in
// the dark of each open casement, the most under the ceiling. The wind turned, a few threads leave the sky over them, come
// down before the wall and go in by the open casements, one room after another, and the warmth goes out of each.
//
// All of it is told from the time of the round alone. Only what goes along a thread (its knots, its sway) goes by the wind.
//
// Places are in metres on the wall the windows are in, as they are seen from the camera's axis: to the right of the street's
// middle, and up from the height of the eye. What is nearer than the wall is given by where it is seen on it.
import { clamp, ease } from './depth-cam.js';
import { FRONT, SHUT, WARMS } from './street-wind-air.js';
import { COLOUR } from './street-wind-heat.js';
import { A, S, T, X, Y, ribbon, type Strip } from './street-wind-ink.js';

/** the wall on the box: the street's middle and the eye's height on it, and 1 m of it, px */
export type Wall = { cx: number; cy: number; m: number; W: number; H: number };

/** the head and the sill of the casements, m */
const [HEAD, SILL] = [3.47, 1.75];
/** the lower edge of the beam over them, m: a thread is before the wall down to here, and below it in a casement or nowhere */
const BEAM = 3.64;
/** the roof's upper edge, m; and where its near corner is, to the right */
export const [ROOF_AT, CORNER] = [4.7, 3.5];
/** what stands open of each window, from its left to its right, m; when the wind comes into it, s of the round; and its
 *  threads: where in it each goes in, 0–1, and which way in the sky it comes from (so far to the right for each metre up, as
 *  seen from the vanishing point). None crosses another, and the sky's own leave that part of it to them (`LEFT_TO_ROOMS`). */
const ROOMS = [
	{ from: 6.39, to: 6.565, at: 8.95, ways: [[0.5, 1]] },
	{ from: 8.49, to: 8.96, at: 8.6, ways: [[0.34, 1.18], [0.6, 1.32], [0.86, 1.48]] },
	{ from: 10.36, to: 10.77, at: 9.5, ways: [[0.32, 1.63], [0.58, 1.78], [0.84, 1.95]] },
	{ from: 12.14, to: 12.6, at: 9.2, ways: [[0.34, 2.15], [0.6, 2.42], [0.86, 2.75]] }
] as const;
/** an opening narrower than this takes no thread, px; and one of three goes where they would lie closer than that */
const [NARROW, CLOSE] = [3, 4];
/** a room is aired in so long, s; and the threads set out for them at that time of the round */
const [AIRS, SETS_OUT] = [1.25, 7.5];
/** the wind turns away from them again from here on, and its threads are gone so soon, s */
const [LEAVES, GOES] = [17.8, 1.1];

/** how much of its warm air a room still has, 0–1 */
const warm = (at: number, t: number) => 1 - ease((t - at) / AIRS) + ease((t - SHUT) / WARMS);
/** how far the rooms have been aired, all together, 0–1 */
export const roomsAt = (t: number) => 1 - ROOMS.reduce((sum, r) => sum + Math.min(1, warm(r.at, t)), 0) / ROOMS.length;

/** the left edge of the first opening that threads go down to, m: a word over the roof ends before it */
export const firstOpen = (m: number) => ROOMS.find((r) => (r.to - r.from) * m >= NARROW)?.from ?? Infinity;

/** the openings, on the box */
const opening = (w: Wall, r: (typeof ROOMS)[number]) => [w.cx + r.from * w.m, w.cy - HEAD * w.m, (r.to - r.from) * w.m, (HEAD - SILL) * w.m] as const;

/** how much of the dark in an opening the warm air covers, under the ceiling and at the sill */
const [UNDER, LOW] = [0.5, 0.18];
export const warmRooms = (to: CanvasRenderingContext2D, w: Wall, t: number, air: number) => {
	for (const [i, r] of ROOMS.entries()) {
		const much = Math.min(1, warm(r.at, t));
		const [x, y, wide, high] = opening(w, r);
		if (much <= 0.004 || x > w.W) continue;
		// (it stirs, slowly; and goes from the sill first)
		const stirs = 0.05 * Math.sin((air * 2 * Math.PI) / 13 + 2.1 * i);
		const g = to.createLinearGradient(0, y, 0, y + high);
		const tone = (a: number) => `rgba(${COLOUR.join(', ')}, ${clamp(a).toFixed(3)})`;
		g.addColorStop(0, tone((UNDER + stirs) * ease(1.35 * much)));
		g.addColorStop(0.45, tone((0.5 * (UNDER + LOW) - stirs) * ease(1.35 * much - 0.17)));
		g.addColorStop(1, tone((LOW + stirs) * ease(1.35 * much - 0.35)));
		to.fillStyle = g;
		to.fillRect(x, y, wide, high);
	}
};

// ---- the threads into them ------------------------------------------------------------------------------------------------------
/** a thread begins this far off, m; and so far to the right, or so high, in the picture, m on the wall */
const [NEAR, SIDE, HIGH] = [6, 17.8, 18.9];
/** it comes in the way its neighbours in the sky go, for so much of its way to the vanishing point at the most */
const WITH = 0.5;
/** the steps it is drawn in, to the wall and behind it; and how far in it is seen, m */
const [STEPS, INSIDE, DEEP] = [54, 14, 2.6];
const between = (a: number, b: number, c: number, d: number, u: number) => {
	const v = 1 - u;
	return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
};
/** the threads at a moment, as ribbons: `along` is how far the wind has gone along the street, m */
export const threadsIn = (out: Strip, w: Wall, t: number, air: number, along: number) => {
	out.clear();
	const last = 1 - ease((t - LEAVES) / GOES);
	if (last <= 0) return;
	const size = clamp((w.m * 33) / 1150, 0.72, 1.2);
	let n = 0;
	for (const r of ROOMS) {
		const wide = r.to - r.from;
		const few = (wide * w.m) / r.ways.length < CLOSE;
		for (const [i, [way, right]] of r.ways.entries()) {
			const own = (++n * 0.618) % 1;
			if (wide * w.m < NARROW || (few && i === 1)) continue;
			/** how far down it has come, of its way to the wall */
			const come = 1.3 * ease((t - SETS_OUT) / (r.at - SETS_OUT));
			if (come <= 0) continue;
			const goal = r.from + way * wide;
			const high = Math.min(HIGH, SIDE / right);
			const start = high * right;
			/** then it bends down, over its opening */
			const bend = Math.max(1 - WITH, (1.06 * goal) / start);
			const over = HEAD + 0.62 * (bend * high - HEAD);
			const dense = (0.62 + 0.38 * own) * last;
			let c = 0;
			const put = (a: number, b: number, z: number, much: number, pale: number) => {
				const knot = clamp(0.62 + 0.3 * Math.sin(1.15 * (along - z) + 6.3 * own) + 0.2 * Math.sin(2.6 * (along - z) + 17 * own));
				X[c] = w.cx + a * w.m;
				Y[c] = w.cy - b * w.m;
				A[c] = much * dense * knot;
				S[c] = size * 1.05 * clamp(15 / z, 0.12, 1.6) ** 0.36;
				T[c] = pale;
				c++;
			};
			for (let i = 0; i <= STEPS; i++) {
				const u = i / STEPS;
				const z = 1 / ((1 - u) / NEAR + u / FRONT);
				const sway = 0.35 * (1 - u) ** 2 * Math.sin(0.9 * air + 5 * u + 6.3 * own);
				put(between(start, bend * start, goal, goal, u) + sway, between(high, bend * high, over, HEAD, u), z, ease((come - u) / 0.3), 0);
			}
			// (inside it goes on away from us and down, and out of sight behind the window's left side)
			for (let i = 1; i <= INSIDE; i++) {
				const d = (i / INSIDE) * DEEP;
				const far = FRONT / (FRONT + d);
				put(goal * far, (HEAD - (0.5 + 0.5 * own) * (1 - Math.exp(-1.6 * d))) * far, FRONT + d, ease((come - 1 - 0.03 * d) / 0.2) * (1 - ease(d / DEEP)), 1);
			}
			ribbon(out, c, w.W, w.H);
		}
	}
	T.fill(0);
};
/** where they may be seen: before all that is over the casements, and in what stands open of them */
export const clipToOpen = (to: CanvasRenderingContext2D, w: Wall) => {
	to.beginPath();
	to.rect(0, 0, w.W, w.cy - BEAM * w.m);
	for (const r of ROOMS) {
		const [x, y, wide, high] = opening(w, r);
		// (from the beam's edge down: the frame's head lies in its shade)
		to.rect(x, w.cy - BEAM * w.m, wide, y + high - (w.cy - BEAM * w.m));
	}
	to.clip();
};
