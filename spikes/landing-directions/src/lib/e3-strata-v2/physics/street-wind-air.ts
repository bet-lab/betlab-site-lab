// The wind over the street (`?env=a`), and the smoke in it. Metres: x to the right, y up from the ground, z into the picture
// along the street; the camera stands at z = 0, the fronts of the two blocks at z = 18.
//
// Smoke is only carried. The wind over the roofs is one wind, the same everywhere, and it is its direction that turns: across
// the street, then along it and into the picture, and back. So where a bit of smoke is, t - s after a nozzle let it go at s,
// is the nozzle's place and the way the wind has gone between the two: D(t) - D(s). A thread is what one nozzle has let go,
// and a moment of the round is worked out from its time alone. The photograph's perspective does the rest.
//
// Where the story goes with the reader's scroll the wind never comes round: it blows on by time, the way the reader has it, and
// D is written down as it goes, for as long as there is smoke that old (`blown`).
import { clamp, ease } from './depth-cam.js';

export const FRONT = 18;
/** half the street's width, and the height of the eye */
export const HALF = 3.5;
export const EYE = 11.3;

// ---- the story: the wind turns, and turns back ------------------------------------------------------------------------------
export const ROUND = 26;
const [TURNS, TURNS_BACK] = [6.2, 17.8];
const [TAKES, TAKES_BACK] = [2.6, 2.4];
/** a reader who comes finds the wind blowing across, and sees it turn so soon after, s */
export const BEGINS = TURNS - 2.4;
/** 0, square across the street; 1, along it */
const turned = (u: number) => ease((u - TURNS) / TAKES) - ease((u - TURNS_BACK) / TAKES_BACK);
/** whether the wind may be said to blow along the street, 0–1: it is soon said */
export const alongAt = (t: number) => ease((turned(t % ROUND) - 0.44) / 0.16);
/** how fast the smoke goes, m/s, at times of the round: briskly while the wind turns, so that the sky is soon its own again */
const PACE = [
	[0, 3.4],
	[TURNS, 3.4],
	[8.4, 15],
	[11.5, 14],
	[14.5, 9.5],
	[TURNS_BACK, 9.5],
	[20, 9],
	[24, 3.6],
	[ROUND, 3.4]
] as const;
const paceAt = (u: number) => {
	let i = 1;
	while (i < PACE.length - 1 && u > PACE[i][0]) i++;
	const [[a, from], [b, to]] = [PACE[i - 1], PACE[i]];
	return from + (to - from) * ease((u - a) / (b - a));
};
/** in the street the wind that goes along it is this much of the one over the roofs */
const DOWN = 0.5;

/** the wind at so many ticks a second: the way it has gone since the round began, m, across the street and along it; which way
 *  it is; how fast it goes, m/s, across and along; and the way it has swung, m, to the side and up and down, as it never blows
 *  quite straight (whole swings to a round) */
const TICKS = 50;
const N = ROUND * TICKS;
const [ACROSS, ALONG, TURN, GOES_ACROSS, GOES_ALONG, SWUNG, HEAVED, OF] = [0, 1, 2, 3, 4, 5, 6, 7];
const TAU = (2 * Math.PI) / ROUND;
const swayAt = (u: number) => [0.24 * Math.sin(8 * TAU * u) + 0.08 * Math.sin(14 * TAU * u + 1.2), 0.13 * Math.sin(7 * TAU * u + 0.6) + 0.05 * Math.sin(13 * TAU * u)] as const;
const TABLE = new Float32Array((N + 2) * OF);
let [WHOLE_ACROSS, WHOLE_ALONG] = [0, 0];
for (let i = 0; i <= N + 1; i++) {
	const u = Math.min(i, N) / TICKS;
	if (i > 0 && i <= N) {
		const a = (turned(u - 0.5 / TICKS) * Math.PI) / 2;
		const go = paceAt(u - 0.5 / TICKS) / TICKS;
		WHOLE_ACROSS += Math.cos(a) * go;
		WHOLE_ALONG += Math.sin(a) * go;
	}
	const [s, fast] = [turned(u), paceAt(u)];
	const a = (s * Math.PI) / 2;
	TABLE.set([WHOLE_ACROSS, WHOLE_ALONG, s, Math.cos(a) * fast, Math.sin(a) * fast, ...swayAt(u)], i * OF);
}
/** the way the wind has gone, and what else is known of it, at a moment t (ACROSS … HEAVED) */
export type Wind = {
	look(t: number, to: Float64Array): void;
	/** how far it has gone along the street since it last began to, m, with `along` so much in all; nothing before it has */
	since(t: number, along: number): number;
	/** the time its small waves go by, s */
	beat(t: number): number;
};
/** how far it has gone along the street, m */
export const goneAlong = (wind: Wind, t: number) => {
	wind.look(t, THEN);
	return THEN[ALONG];
};
/** at any time, before this round and after it too */
const look = (t: number, to: Float64Array) => {
	const r = Math.floor(t / ROUND);
	const q = (t - r * ROUND) * TICKS;
	const o = (q | 0) * OF;
	const f = q - (q | 0);
	for (let k = 0; k < OF; k++) to[k] = TABLE[o + k] + (TABLE[o + OF + k] - TABLE[o + k]) * f;
	to[ACROSS] += r * WHOLE_ACROSS;
	to[ALONG] += r * WHOLE_ALONG;
};
/** as a bit of smoke was let go; and now, looked up once for a thread */
const [THEN, NOW] = [new Float64Array(OF), new Float64Array(OF)];
let whose: object | undefined;
let when = NaN;
let blows: Wind | undefined;
const nowFor = (thread: object, t: number, wind: Wind) => {
	if (thread === whose && t === when && wind === blows) return;
	[whose, when, blows] = [thread, t, wind];
	wind.look(t, NOW);
};
/** how far it has gone along when it blows along, as good as */
look(TURNS + 0.75 * TAKES, THEN);
const FIRST = THEN[ALONG];
/** the wind that comes round and round */
export const ROUNDS: Wind = { look, since: (t, along) => (t % ROUND > TURNS ? along - FIRST : -Infinity), beat: (t) => t };

// ---- the nozzles ------------------------------------------------------------------------------------------------------------
export type Nozzle = {
	x: number;
	y: number;
	z: number;
	/** past the picture's left edge, for the wind across; or else past its upper and its right edge, for the wind along */
	over: boolean;
	/** 0–1, its own small differences */
	own: number;
	/** 0–1: the lower, the longer it is shown when fewer are */
	rank: number;
	/** the wind along carries it on so many times its distance; then it is too thin to be seen */
	far: number;
	/** its smoke comes out whichever way the wind blows */
	stays: boolean;
	/** how far the wind is to have turned before any comes out, 0–1 */
	from: number;
	/** how dense it is, and how late the wind's turn comes to it, s */
	dense: number;
	late: number;
	/** its knots: how many to a round, and where they begin */
	knots: Knots;
};
type Knots = readonly [few: number, many: number, from: number];

/** 0–1, evenly scattered */
const golden = (i: number) => (i * 0.61803398875 + 0.37) % 1;
/** 0–1: an order in which any first few are evenly spread */
const rankOf = (i: number) => {
	let [v, f, n] = [0, 0.5, i + 1];
	while (n) {
		if (n & 1) v += f;
		n >>= 1;
		f /= 2;
	}
	return v;
};

/** Where a nozzle stands is chosen on the picture: `right` and `up` are how far from the vanishing point it is seen there, in
 *  shares of its distance. The photographs' own edges are at 0.92 to the sides and at 1.01 above, at the most. */
const nozzle = (over: boolean, right: number, up: number, z: number, i: number, rank: number, far: number, stays: boolean, from = right > 0.95 ? 0.5 : 0.12): Nozzle => {
	const own = golden(i * 7 + 1);
	const p = own * 40;
	return {
		over,
		x: right * z,
		y: EYE + up * z,
		z,
		own,
		rank,
		far,
		stays,
		from,
		dense: 0.3 + 0.7 * golden(i * 11 + 5) ** 1.6,
		late: 0.35 * golden(i * 5 + 2),
		knots: [29 + Math.round(9 * own), 67 + Math.round(17 * golden(p)), p]
	};
};
/** as many threads as there is room for between them: they end one after another on their way to the vanishing point */
const farOf = (rank: number) => 1.5 / (rank + 0.06);
const [ROOFS, LEE, TOP, SIDE, INTO] = [54, 17, 54, 26, 15];
/** how high the left block's roof is, m */
const ROOF = 20.9;
/** seen from the vanishing point, so far to the right for each metre up: from the one to the other the sky is left to the threads
 *  that go down to the open windows (street-wind-rooms.ts) */
const LEFT_TO_ROOMS = [0.93, 3.2] as const;
/** those that run into the street itself: seen from the vanishing point they lie between the two rows' eaves, and are gone so
 *  far off, m */
const [LEFT_EAVE, RIGHT_EAVE, INTO_FAR] = [-0.29, 0.58, 95];

export const nozzlesOf = (): Nozzle[] => {
	const out: Nozzle[] = [];
	const even = (i: number, n: number, loose: number, seed: number) => (i + 0.5 + loose * (golden(i * 3 + seed) - 0.5)) / n;
	// over the left roof, and over it again further down the street, where it is seen lower: over the street and the right roof
	for (let i = 0; i < ROOFS; i++) {
		const stays = i % 3 === 1;
		const up = 0.56 + 0.4 * even(i, ROOFS, 0.5, 0);
		out.push(nozzle(true, -0.96, up, Math.max(14 + 3 * golden(i * 4), (ROOF + 0.4 - EYE) / up), i, rankOf(i), farOf(stays ? rankOf((i / 3) | 0) : 0.4 + 0.6 * golden(i)), stays));
	}
	for (let i = 0; i < LEE; i++) {
		const up = 0.29 + 0.25 * even(i, LEE, 0.6, 1);
		out.push(nozzle(true, -0.3, up, (ROOF + 0.4 + 1.2 * golden(i * 4 + 1) - EYE) / up, i + 50, rankOf(i), farOf(0.5 + 0.5 * golden(i)), false));
	}
	// along the upper edge and down the right one, in one row
	for (let i = 0; i < TOP + SIDE; i++) {
		const [right, up] = i < TOP ? [-0.93 + 1.86 * even(i, TOP, 0.5, 2), 1.05] : [0.97, 1 - 0.8 * even(i - TOP, SIDE, 0.5, 3)];
		if (right / up > LEFT_TO_ROOMS[0] && right / up < LEFT_TO_ROOMS[1]) continue;
		out.push(nozzle(false, right, up, 12.5 + 5 * golden(i * 4 + 3), i + 80, rankOf(i), farOf(rankOf(i)), false));
	}
	// and lower than the roofs, down the street, once the wind blows straight into it
	for (let i = 0; i < INTO; i++) {
		const z = 1.6 + 3.2 * golden(i * 4 + 2);
		out.push(nozzle(false, 1.05 * (LEFT_EAVE + (RIGHT_EAVE - LEFT_EAVE) * even(i, INTO, 0.4, 4)), 1.05, z, i + 170, rankOf(i), INTO_FAR / z, false, 0.82));
	}
	return out;
};

// ---- the smoke --------------------------------------------------------------------------------------------------------------
/** a bit of smoke: where it is; how much of it there is; and how fast it went as it was let go, across and along, m/s */
export const P = { x: 0, y: 0, z: 0, much: 0, across: 0, along: 0 };

/** knots, denser and thinner, go along with the smoke: they show that it goes */
const knot = ([few, many, from]: Knots, then: number) => clamp(0.5 + 0.31 * (Math.sin(few * TAU * then + from) + 0.6 * Math.sin(many * TAU * then + 2.3 * from)));

/** what a nozzle has let go `age` s before t: into P. Where there is nothing of it, P has no place; `false` once none is left of
 *  any older smoke either. */
export const smokeAt = (n: Nozzle, t: number, age: number, wind: Wind) => {
	nowFor(n, t - n.late, wind);
	const then = t - n.late - age;
	wind.look(then, THEN);
	const [s, s0] = [NOW[TURN], THEN[TURN]];
	P.much = n.over ? (n.stays ? 1 : 1 - ease((s0 - 0.1) / 0.6)) : ease((s0 - n.from) / 0.5);
	if (P.much <= 0) return true;
	const [x, z] = [NOW[ACROSS] - THEN[ACROSS], NOW[ALONG] - THEN[ALONG]];
	P.z = n.z + z;
	const gone = P.z / n.z / n.far;
	if (gone > 1.35) return false;
	// (far off its bends are less, or they would crowd at the vanishing point)
	const calm = 1 / (1 + (z / 22) ** 2);
	// ripples of its own; and behind the edge of the left roof the air that comes over it goes in waves
	const beat = wind.beat(t);
	const wave = 0.05 * Math.min(1, n.z / 12) * calm * (1 - Math.exp(-age / 0.8)) * Math.sin(0.42 * (x + z) + n.knots[2] - 13 * TAU * beat);
	const lee = (1 - s) * clamp((n.x + x + 3) / 9) * clamp((0.62 - (n.y - EYE) / n.z) / 0.2);
	P.x = n.x + x + (NOW[SWUNG] - THEN[SWUNG]) * s * calm + wave * s;
	P.y = n.y + (NOW[HEAVED] - THEN[HEAVED]) * calm + wave * 0.8;
	if (lee > 0) P.y += lee * (0.3 * Math.sin(0.5 * (n.x + x) - 8 * TAU * beat + n.own * 1.6) - 0.25);
	P.across = THEN[GOES_ACROSS];
	P.along = THEN[GOES_ALONG];
	P.much *= n.dense * (1 - (0.45 + 0.45 * s0) * (1 - knot(n.knots, then))) * (1 - ease((gone - 0.65) / 0.7));
	// the smoke of the wind across thins out once it is carried off, and that of the wind along once it is swept aside
	if (s0 < 1) P.much *= 1 - ease((z - 8) / 32) * (1 - ease((s0 - 0.93) / 0.07));
	if (s0 > 0) P.much *= 1 - ease((x - 2) / 12) * s0 * (1 - s);
	// the first of the wind along to have come is seen last: it thins out toward its end, far off
	const first = n.z + wind.since(t - n.late, NOW[ALONG]);
	if (first > 20) P.much *= 1 - ease((s0 - 0.25) / 0.5) * ease((first - 25) / 30) * (1 - ease((first - P.z) / (0.45 * first)));
	return true;
};

// ---- down in the street -----------------------------------------------------------------------------------------------------
/** the wind back across it, the street begins to warm up from here on, and takes so long */
export const [SHUT, WARMS] = [18.8, 6.2];
/** how far the street has been aired, 0–1: it feels cool soon after the wind has come into it, and warms up slowly */
export const airedAt = (t: number) => {
	const u = t % ROUND;
	return ease((u - 7.4) / 4.4) - ease((u - SHUT) / WARMS);
};
/** the warm air down there: how far the wind that has come in has pushed it along the street, m, and how much of it is left,
 *  0–1. It warms up again where it is. */
export const warmthAt = (t: number) => {
	const u = t % ROUND;
	if (u >= SHUT) return { way: 0, much: ease((u - SHUT) / WARMS) };
	look(u, THEN);
	return { way: DOWN * THEN[ALONG], much: 1 - ease((u - 9.4) / 3.2) };
};

// ---- the wind by the reader's scroll --------------------------------------------------------------------------------------------
/** the times of the round the story is told from and to: the wind about to turn; and nearly all of the warm air gone */
const [OPENS, CLOSES] = [TURNS + 0.1, 11.1];
export const roundAt = (tell: number) => OPENS + (CLOSES - OPENS) * clamp(tell);
/** so far back it is written down, s: the oldest smoke there is, let go late */
const KEPT = Math.ceil(15.6 * TICKS);
/** how fast it blows where the reader stays, across and along, m/s; and while they go back, for so many seconds to one of the
 *  round: its smoke is to have the whole sky again by the time they are there */
const [STAYS, BACK, LONGER] = [[PACE[0][1], PACE[5][1]], [33, 9], 3.5] as const;
const mix = ([across, along]: readonly [number, number], s: number) => across + (along - across) * s;
/** the wind has turned into the street from here on (`FIRST` in the round); and so far across it sweeps the sky, m */
const [INTO_IT, SWEEPS] = [0.84, 14];

export type Blown = Wind & {
	/** now, s of its own time: this goes on with every second, and faster while the story moves, forward or back */
	readonly now: number;
	/** `dt` seconds go by while the story is brought to `tell` */
	blow(dt: number, tell: number): void;
};
/** a wind that has blown across for long, as at the round's beginning */
export const blown = (): Blown => {
	const log = new Float64Array(KEPT * OF);
	let tick = Math.floor(BEGINS * TICKS);
	let now = tick / TICKS;
	/** now, between two ticks */
	const head = new Float64Array(OF);
	for (let i = tick - KEPT + 1; i <= tick; i++) {
		look(i / TICKS, head);
		log.set(head, (((i % KEPT) + KEPT) % KEPT) * OF);
	}
	let u = OPENS;
	/** its swaying goes by time alone, or the whole sky would shake as the reader scrolls */
	let sway = now;
	/** how far it had gone along as it turned into the street, and across as it last blew along it */
	let front = Infinity;
	let swept = -Infinity;
	const step = (by: number, to: number, pace: number, swaying: number) => {
		const mid = (turned((u + to) / 2) * Math.PI) / 2;
		const was = head[TURN];
		u = to;
		sway += swaying;
		const s = turned(u);
		const a = (s * Math.PI) / 2;
		head[ACROSS] += Math.cos(mid) * pace * by;
		head[ALONG] += Math.sin(mid) * pace * by;
		head[TURN] = s;
		head[GOES_ACROSS] = Math.cos(a) * pace;
		head[GOES_ALONG] = Math.sin(a) * pace;
		[head[SWUNG], head[HEAVED]] = swayAt(sway);
		now += by;
		// (what an earlier turn has left in the sky keeps its own front, until it is swept aside)
		if (s >= INTO_IT) {
			if (was < INTO_IT && head[ACROSS] - swept > SWEEPS) front = head[ALONG];
			swept = head[ACROSS];
		}
	};
	return {
		get now() {
			return now;
		},
		blow(dt, tell) {
			const [from, to] = [u, roundAt(tell)];
			const moved = Math.abs(to - from) * (to < from ? LONGER : 1);
			const all = dt + moved;
			if (all < 1e-6) return;
			let gone = 0;
			while (gone < all - 1e-9) {
				// to the next tick, or to the end
				const by = Math.min((tick + 1) / TICKS - now, all - gone);
				const at = from + ((to - from) * (gone + by / 2)) / all;
				const s = turned(at);
				const pace = (dt * mix(STAYS, s) + moved * (to < from ? mix(BACK, s) : paceAt(at))) / all;
				gone += by;
				step(by, from + ((to - from) * gone) / all, pace, (by * dt) / all);
				if (now < (tick + 1) / TICKS - 1e-9) continue;
				now = ++tick / TICKS;
				log.set(head, (tick % KEPT) * OF);
			}
			u = to;
		},
		look(t, to) {
			const q = t * TICKS;
			const i = Math.max(tick - KEPT + 1, Math.min(tick, Math.floor(q)));
			const o = (((i % KEPT) + KEPT) % KEPT) * OF;
			// after the last tick, between that and now
			const last = i === tick;
			const next = last ? 0 : ((((i + 1) % KEPT) + KEPT) % KEPT) * OF;
			const f = clamp(last ? (t - tick / TICKS) / Math.max(1e-9, now - tick / TICKS) : q - i);
			for (let k = 0; k < OF; k++) to[k] = log[o + k] + ((last ? head[k] : log[next + k]) - log[o + k]) * f;
		},
		since: (_, along) => along - front,
		beat: () => sway
	};
};
