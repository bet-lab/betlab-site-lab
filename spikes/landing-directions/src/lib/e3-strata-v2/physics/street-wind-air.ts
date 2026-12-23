// The wind over the street (`?env=a`), and the smoke in it. Metres: x to the right, y up from the ground, z into the picture
// along the street; the camera stands at z = 0, the fronts of the two blocks at z = 18.
//
// Smoke is only carried. The wind over the roofs is one wind, the same everywhere, and it is its direction that turns: across
// the street, then along it and into the picture, and back. So where a bit of smoke is, t - s after a nozzle let it go at s,
// is the nozzle's place and the way the wind has gone between the two: D(t) - D(s). A thread is what one nozzle has let go,
// and a moment of the round is worked out from its time alone. The photograph's perspective does the rest.
import { clamp, ease } from './depth-cam.js';

export const FRONT = 18;
/** half the street's width, and the height of the eye */
const HALF = 3.5;
export const EYE = 11.3;

// ---- the story: the wind turns, and turns back ------------------------------------------------------------------------------
export const ROUND = 26;
const [TURNS, TURNS_BACK] = [6.2, 17.8];
const [TAKES, TAKES_BACK] = [2.6, 2.4];
/** 0, square across the street; 1, along it */
const turned = (u: number) => ease((u - TURNS) / TAKES) - ease((u - TURNS_BACK) / TAKES_BACK);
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
	const swung = 0.24 * Math.sin(8 * TAU * u) + 0.08 * Math.sin(14 * TAU * u + 1.2);
	const heaved = 0.13 * Math.sin(7 * TAU * u + 0.6) + 0.05 * Math.sin(13 * TAU * u);
	TABLE.set([WHOLE_ACROSS, WHOLE_ALONG, s, Math.cos(a) * fast, Math.sin(a) * fast, swung, heaved], i * OF);
}
/** the wind at any time, before this round and after it too */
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
const nowFor = (thread: object, t: number) => {
	if (thread === whose && t === when) return;
	[whose, when] = [thread, t];
	look(t, NOW);
};
/** how far it has gone along when it blows along, as good as */
look(TURNS + 0.75 * TAKES, THEN);
const FIRST = THEN[ALONG];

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
const nozzle = (over: boolean, right: number, up: number, z: number, i: number, rank: number, far: number, stays: boolean): Nozzle => {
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
		from: right > 0.95 ? 0.5 : 0.12,
		dense: 0.3 + 0.7 * golden(i * 11 + 5) ** 1.6,
		late: 0.35 * golden(i * 5 + 2),
		knots: [29 + Math.round(9 * own), 67 + Math.round(17 * golden(p)), p]
	};
};
/** as many threads as there is room for between them: they end one after another on their way to the vanishing point */
const farOf = (rank: number) => 1.5 / (rank + 0.06);
const [ROOFS, LEE, TOP, SIDE] = [54, 17, 54, 26];

export const nozzlesOf = (): Nozzle[] => {
	const out: Nozzle[] = [];
	const even = (i: number, n: number, loose: number, seed: number) => (i + 0.5 + loose * (golden(i * 3 + seed) - 0.5)) / n;
	// over the left roof, and lower down behind it, over the street and the right roof
	for (let i = 0; i < ROOFS; i++) {
		const stays = i % 3 === 1;
		out.push(nozzle(true, -0.96, 0.56 + 0.4 * even(i, ROOFS, 0.5, 0), 14 + 3 * golden(i * 4), i, rankOf(i), farOf(stays ? rankOf((i / 3) | 0) : 0.4 + 0.6 * golden(i)), stays));
	}
	for (let i = 0; i < LEE; i++) out.push(nozzle(true, -0.96, 0.29 + 0.25 * even(i, LEE, 0.6, 1), 15 + 3 * golden(i * 4 + 1), i + 50, rankOf(i), farOf(0.5 + 0.5 * golden(i)), false));
	// along the upper edge and down the right one, in one row
	for (let i = 0; i < TOP + SIDE; i++) {
		const [right, up] = i < TOP ? [-0.93 + 1.86 * even(i, TOP, 0.5, 2), 1.05] : [0.97, 1 - 0.8 * even(i - TOP, SIDE, 0.5, 3)];
		out.push(nozzle(false, right, up, 12.5 + 5 * golden(i * 4 + 3), i + 80, rankOf(i), farOf(rankOf(i)), false));
	}
	return out;
};

// ---- the smoke --------------------------------------------------------------------------------------------------------------
/** a bit of smoke: where it is; how much of it there is; how cool it is, 0–1; and how fast it went as it was let go, across and
 *  along, m/s */
export const P = { x: 0, y: 0, z: 0, much: 0, cool: 1, across: 0, along: 0 };

/** knots, denser and thinner, go along with the smoke: they show that it goes */
const knot = ([few, many, from]: Knots, then: number) => clamp(0.5 + 0.31 * (Math.sin(few * TAU * then + from) + 0.6 * Math.sin(many * TAU * then + 2.3 * from)));

/** what a nozzle has let go `age` s before t: into P. Where there is nothing of it, P has no place; `false` once none is left of
 *  any older smoke either. */
export const smokeAt = (n: Nozzle, t: number, age: number) => {
	nowFor(n, t - n.late);
	const then = t - n.late - age;
	look(then, THEN);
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
	const wave = 0.05 * calm * (1 - Math.exp(-age / 0.8)) * Math.sin(0.42 * (x + z) + n.knots[2] - 13 * TAU * t);
	const lee = (1 - s) * clamp((n.x + x + 3) / 9) * clamp((0.62 - (n.y - EYE) / n.z) / 0.2);
	P.x = n.x + x + (NOW[SWUNG] - THEN[SWUNG]) * s * calm + wave * s;
	P.y = n.y + (NOW[HEAVED] - THEN[HEAVED]) * calm + wave * 0.8;
	if (lee > 0) P.y += lee * (0.3 * Math.sin(0.5 * (n.x + x) - 8 * TAU * t + n.own * 1.6) - 0.25);
	P.across = THEN[GOES_ACROSS];
	P.along = THEN[GOES_ALONG];
	P.much *= n.dense * (1 - (0.45 + 0.45 * s0) * (1 - knot(n.knots, then))) * (1 - ease((gone - 0.65) / 0.7));
	// the smoke of the wind across thins out once it is carried off, and that of the wind along once it is swept aside
	if (s0 < 0.999) P.much *= 1 - ease((z - 8) / 32) * (1 - ease((s0 - 0.93) / 0.07));
	if (s0 > 0.001) P.much *= 1 - ease((x - 2) / 12) * s0 * (1 - s);
	// the first of the wind along to have come is seen last: it thins out toward its end, far off
	const first = s0 > 0.5 && (t - n.late) % ROUND > TURNS ? n.z + NOW[ALONG] - FIRST : 0;
	if (first > 20) P.much *= 1 - ease((first - 25) / 30) * (1 - ease((first - P.z) / (0.45 * first)));
	return true;
};

// ---- down in the street -----------------------------------------------------------------------------------------------------
/** a thread's place round the street's middle, as the wind along comes to its mouth: which way from it, and how far off */
export type Low = { turn: number; out: number; rank: number; knots: Knots };
const LOWS = 5;
export const lowsOf = (): Low[] =>
	Array.from({ length: LOWS }, (_, i) => {
		const own = golden(i * 7 + 3);
		const p = own * 40;
		return { turn: ((i + 0.16 * (golden(i * 3) - 0.5)) / LOWS) * 2 * Math.PI, out: 0.76 + 0.2 * golden(i * 4 + 1), rank: 0.4 * rankOf(i), knots: [23 + Math.round(6 * own), 49 + Math.round(9 * golden(p)), p] };
	});
/** the middle of the street's air, and how far it goes to the walls and to the ground and the roofs, m */
const [MID, AWAY, HIGH] = [7.9, 2.9, 5.9];
/** the wind along runs down the street too, slower than over the roofs, and still winds a little, as the air there did, rad/m */
const WINDS = -0.1;
/** what came in at the street's mouth `age` s before t: into P, as smokeAt */
export const lowAt = (n: Low, t: number, age: number) => {
	const u = t % ROUND;
	if (age > u) return false;
	nowFor(n, t);
	const then = t - age;
	look(then, THEN);
	// (what ran down the street is gone soon after the wind has turned back)
	P.much = ease((THEN[TURN] - 0.5) / 0.5) * (1 - ease((u - TURNS_BACK - 0.6) / 2.2));
	if (P.much <= 0) return true;
	const z = DOWN * (NOW[ALONG] - THEN[ALONG]);
	P.z = FRONT + z;
	if (P.z > 64) return false;
	const p = n.knots[2];
	const a = n.turn + WINDS * z + 0.14 * Math.sin(2 * TAU * then + p) + (0.05 * Math.sin(0.22 * z + p - 9 * TAU * t)) / (1 + (z / 20) ** 2);
	P.x = AWAY * n.out * Math.cos(a);
	P.y = MID + HIGH * n.out * Math.sin(a);
	P.across = 0;
	P.along = DOWN * THEN[GOES_ALONG];
	P.much *= (1 - 0.7 * (1 - knot(n.knots, then))) * ease((z - 0.3) / 6) * (1 - ease((P.z - 24) / 40));
	return true;
};

/** the air that stays in the street while the wind goes over it: rings, wound from the wind's side, those near the ground the
 *  other way */
export type Ring = { z: number; mid: number; tall: number; out: number; spin: number; from: number; own: number; rank: number };
const RINGS = 28;
export const ringsOf = (): Ring[] =>
	Array.from({ length: RINGS }, (_, i) => {
		const low = i % 4 === 3;
		const out = 0.3 + 0.46 * golden(i * 2 + 1);
		return { z: FRONT + 3.4 + 24 * ((i + 0.5) / RINGS) ** 1.7, mid: low ? 3.3 : 11.6, tall: low ? 3.1 : 5, out, spin: (low ? 0.16 : -0.3) * (1.25 - 0.5 * out), from: i * 2.4, own: golden(i * 11 + 3), rank: rankOf(i) };
	});
/** once shut again, the street has its rings back from here on */
const SHUT = 21.2;
/** the wind along undoes them: how far it has pushed them down the street, m, and how much is left of them, 0–1 */
export const pushedAt = (t: number) => {
	const u = t % ROUND;
	look(u, THEN);
	const way = u < SHUT ? DOWN * THEN[ALONG] : 0;
	return { way, left: u < SHUT ? 1 - ease((way - 6) / 26) : ease((u - SHUT) / 3.2) };
};
const TURNS_OF = 1.55;
/** a ring at a share `u` of its length, `way` m down the street: into P. It is drawn out into a spiral, and the cool air comes
 *  after it. */
export const ringAt = (r: Ring, t: number, u: number, way: number) => {
	const a = r.from + r.spin * ((((t - SHUT) % ROUND) + ROUND) % ROUND) + u * TURNS_OF * 2 * Math.PI;
	const wide = r.out * (1 + 0.07 * Math.sin(2.3 * a + r.own * 9) - 0.1 * u);
	const c = Math.cos(a);
	const drawn = way * (0.72 + 0.4 * r.own);
	P.x = HALF * wide * Math.sign(c) * Math.abs(c) ** 0.85;
	P.y = r.mid + r.tall * wide * Math.sin(a);
	P.z = r.z + drawn + Math.min(drawn, 16) * (u - 0.5) * 0.9 + 0.25 * Math.sin(a * 0.7 + r.own * 20);
	P.cool = way > 0.05 ? ease((FRONT + 1.15 * way - P.z + 3) / 9) : 0;
	P.much = 0.8 * ease(u / 0.12) * (1 - ease((u - 0.55) / 0.45)) * (0.78 + 0.22 * Math.sin(3 * a + r.own * 30)) * (1 - ease((P.z - 16) / 60));
};
/** how far the street has been aired, 0–1: it is cool soon after the wind has come into it, and warms up slowly */
export const airedAt = (t: number) => {
	const u = t % ROUND;
	return ease((u - 7.4) / 4.4) - ease((u - 18.8) / 6.2);
};
