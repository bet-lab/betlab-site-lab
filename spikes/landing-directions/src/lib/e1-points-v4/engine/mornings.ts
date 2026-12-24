// The first place: one building, a hundred ways the night may go, and the one thing that can be chosen.
//
// The building across the water moves aside and grows until it has a hundred windows: one for each morning that may
// come. From the room's temperature at ten in the evening a hundred threads run through the night, each a night of its
// own (how cold it gets outside, how the wind blows), each worked out from the same small model of the building. They
// fall and spread; when the heating comes on they turn up; at eight each reaches the building and its window comes on,
// amber where the room is warm by then and blue where it is not, and the answer runs back along the thread. Then the
// choice is made: the heating comes on earlier and earlier, all of the threads bend with it, window after window turns
// amber, and it stops at the latest hour that keeps ninety-five of the hundred mornings warm.
import { face } from './building.js';
import { mulberry32 } from './cloud.js';
import { clamp, mix, smooth, smoother } from './ease.js';
import type { Kind } from './places.js';
import { common, wind } from './shaders.js';
import { water } from './water.js';
import type { Lattice } from './windows.js';

// ── the nights ────────────────────────────────────────────────────────────────────────────────────────────────────

/** how many nights, at how many moments each is kept, and how long it is (h, from 22:00 to 08:00) */
export const MANY = 100, STEPS = 96, HOURS = 10;
/** what the thermostat keeps, and from where on a room counts as warm (°C) */
export const SET = 21, WARM = 20;
/** when the heating comes on, in hours after 22:00: as it always did, and as it is chosen — the latest quarter of an
 *  hour, and so the least heat, that leaves `ENOUGH` of the nights with a warm morning */
export const USUAL = 8.5, CHOSEN = 7, ENOUGH = 95;
/** how far a reader can move it */
export const REACH: [number, number] = [5.5, 9.25];
/** how much of the evening before is shown (h) */
const BEFORE = 4;

type Night = { low: number; tau: number; pow: number; set: number; wander: number[] };
export const nights: Night[] = (() => {
	const rand = mulberry32(53), gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(2 * Math.PI * rand());
	return Array.from({ length: MANY }, () => ({
		// the coldest it gets outside · how slowly the building cools (h) · how fast the heating warms it (°C an hour) · where
		// its thermostat really stops · what people and the wind add and take
		low: Math.max(-16, Math.min(8, -4 + 7 * gauss())),
		tau: 30 * Math.exp(0.06 * gauss()),
		pow: 3.6 * Math.exp(0.06 * gauss()),
		set: SET + 0.3 * (rand() - 0.5),
		wander: Array.from({ length: 18 }, gauss)
	}));
})();

/** steps of the model between two that are kept */
const SUB = 4;
/** The room's temperature through every one of the nights if the heating comes on at `start` (h after 22:00). */
export function nightsWith(start: number, out: Float32Array = new Float32Array(MANY * STEPS)): Float32Array {
	const dt = HOURS / (STEPS - 1) / SUB, warmUp = 1 - Math.exp(-dt / 0.3);
	nights.forEach((f, i) => {
		let x = SET, heat = 0;
		out[i * STEPS] = x;
		for (let k = 1; k <= (STEPS - 1) * SUB; k++) {
			const t = k * dt, cold = 3 + (f.low - 3) * smooth(0, 5, t), q = t * 1.6, a = Math.floor(q);
			// the radiators take their time to get hot, and the valve closes as the room comes near what is asked
			const want = t > start ? clamp((f.set + 0.12 - x) / 0.7) : 0;
			heat += (want - heat) * warmUp;
			x += dt * ((cold - x) / f.tau + f.pow * heat + 0.55 * mix(f.wander[a], f.wander[a + 1], q - a) * (1 - 0.45 * heat));
			if (k % SUB === 0) out[i * STEPS + k / SUB] = x;
		}
	});
	return out;
}
/** in how many of the nights the room is warm in the morning then */
export const warmWith = (start: number) => nightsWith(start).filter((x, i) => i % STEPS === STEPS - 1 && x >= WARM).length;

/** How warm the room is at an hour before any heating in the mildest of the nights, or in the bitterest. */
export const endOf = (hour: number, mild: boolean) => {
	const t = nightsWith(HOURS + 1), k = Math.round((hour / HOURS) * (STEPS - 1)), all = nights.map((_, i) => t[i * STEPS + k]);
	return mild ? Math.max(...all) : Math.min(...all);
};

/** How warm the mildest of the nights has left the room at an hour, and the bitterest, as they run now. */
export const rangeOf = (s: MorningsState, hour: number): [number, number] => {
	const k = Math.round((hour / HOURS) * (STEPS - 1)), all = nights.map((_, i) => s.temps[i * STEPS + k]);
	return [Math.max(...all), Math.min(...all)];
};

/** The evening before: the thermostat lets the room swing a little. */
const evening = Float32Array.from({ length: STEPS }, (_, k) => {
	const t = (k / (STEPS - 1) - 1) * BEFORE;
	return SET + (0.13 * Math.sin(t * 5.1) + 0.09 * Math.sin(t * 2.3 + 1.1) + 0.03 * Math.sin(t * 13.7)) * smooth(0, 1.1, -t);
});

// ── the clock of the place (s) ────────────────────────────────────────────────────────────────────────────────────

export const BEAT = {
	/** the photograph's building gives way to one that can move */
	loose: 0.45,
	/** it sets out, and stands */
	go: 0.8,
	there: 2.7,
	/** the evening before is drawn up to now; the hundred nights run on from there; the first of them is at eight o'clock */
	past: 1.5,
	now: 2.3,
	eight: 4.7,
	/** the heating's hour starts to move, and stands where it is chosen */
	choice: 7,
	made: 9.8
};
/** how long after the first the last night has its answer; how long its light runs through the frame of the building to the
 *  window, and how long the answer then runs back along its thread */
export const SPREAD = 1.3;
const THROUGH = 0.5, BACK = 0.9;

const shuffled = (n: number, seed: number) => {
	const rand = mulberry32(seed), out = Array.from({ length: n }, (_, i) => i);
	for (let i = n - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
};
/** the window of each night, the night of each window, and the moment (0…1) a night gets its answer */
const windowOf = shuffled(MANY, 3), nightOf = windowOf.reduce((o, w, i) => ((o[w] = i), o), new Array<number>(MANY).fill(0)), turnOf = shuffled(MANY, 8).map((k) => k / MANY);

/** when a night gets its answer */
const toldAt = (i: number) => BEAT.eight + SPREAD * turnOf[i];
/** the hour a night's thread has come to (h after 22:00; below 0 it has not set out) */
const hourOf = (t: number, told: number) => (t < BEAT.now ? -1 : HOURS * Math.min(1, (t - BEAT.now) / (told - BEAT.now)) ** 1.4);
/** the hour the night as a whole has come to */
export const hourAt = (t: number) => hourOf(t, BEAT.eight - THROUGH + SPREAD / 2);
/** when the heating comes on, as the choice stands at a time of the clock */
export const startAt = (t: number) => mix(USUAL, CHOSEN, smoother(BEAT.choice, BEAT.made, t));

// ── where everything stands on a view ─────────────────────────────────────────────────────────────────────────────

/** Parts of the picture of the facade (building.ts `face`): the top of the ground floor, the wall's upper edge with what
 *  stands on the roof, and the piers at its two ends. */
const GROUND = face.y0 + 5.5 * face.dy, CAP = face.y0 - 0.5 * face.dy, PIER = [face.x0 - 0.5 * face.dx, 1 - face.x0 - 9.5 * face.dx];
/** heights in storeys: the ground floor, the parapet, the parapet with what stands above it */
export const EDGE = (CAP - face.top) / face.dy;
const LOW = (1 - GROUND) / face.dy, OVER = CAP / face.dy;
/** width of a bay ÷ height of a storey · floors of the photographed building */
const SHAPE = 1.1024, SHOT = 7;

export type Lay = {
	w: number;
	h: number;
	/** the view's size against the one the numbers were set for */
	k: number;
	/** y of the water's far edge */
	water: number;
	cols: number;
	rows: number;
	/** a bay's width, a storey's height, the building's left and right end, y of the top of its wall */
	bx: number;
	by: number;
	left: number;
	right: number;
	top: number;
	/** x of its first bay */
	bay: number;
	/** x of now and of eight o'clock, y of the thermostat's temperature, px a degree */
	x0: number;
	x1: number;
	y0: number;
	deg: number;
};

export function layOf(w: number, h: number, kind: Kind): Lay {
	const door = kind === 'door', phone = kind === 'phone', head = w <= 900 ? 56 : 64;
	// (less wide than that, ten windows to a floor would leave the nights no room beside them)
	const wide = !door && w / h > 1.45, cols = wide ? 10 : 5, rows = MANY / cols;
	const pad = door ? 0.07 * w : Math.min(112, Math.max(20, 0.044 * w));
	const water = Math.round(h * (door ? 0.8 : phone ? 0.6 : 0.7));
	const top = door ? 0.16 * h : phone ? head + 28 : head + 0.052 * h;
	const by = (water - top) / (rows - 1 + LOW + EDGE), bx = by * SHAPE;
	// (beside it stands the rail of dots)
	const right = w - pad - (door || phone ? 0 : 26), left = right - (cols + (PIER[0] + PIER[1]) / face.dx) * bx;
	const x0 = door ? 0.1 * w : phone ? 0.17 * w : Math.max(pad + 70, 0.15 * w), x1 = left - (door ? 1 : 3);
	// the threads need room for eleven degrees between the thermostat's and the water
	const y0 = phone ? Math.max(head + 172, top + 0.3 * (water - top)) : top + 0.13 * (water - top);
	return { w, h, k: Math.min(1.25, Math.max(0.45, h / 900)), water, cols, rows, bx, by, left, right, top, bay: left + (PIER[0] / face.dx) * bx, x0, x1, y0, deg: (water - y0 - (phone ? 14 : 24)) / 11 };
}
export const xOf = (l: Lay, hour: number) => mix(l.x0, l.x1, hour / HOURS);
export const yOf = (l: Lay, temp: number) => l.y0 + (SET - temp) * l.deg;
export const hourFrom = (l: Lay, x: number) => ((x - l.x0) / (l.x1 - l.x0)) * HOURS;

// ── what the place knows from one frame to the next ───────────────────────────────────────────────────────────────

/** floats kept for each piece of the building */
export const PIECE = 28;
/** the most pieces a view has: the windows, a ground floor that is folded away, the parts of the upper edge, two piers */
export const PIECES = MANY + 5 + 10 + 2;
/** numbers kept for each night beside its temperatures: the hour its thread has come to · amber · blue · how many hours
 *  the answer has run back along it · its window: which from the left, which floor from the top · how far its light has come
 *  from the thread's end to the window */
export const SAID = 7;

export type MorningsState = {
	/** how far the story has got, and how long the place has been seen (s) */
	clock: number;
	run: number;
	/** when the heating comes on now; where a reader has put it, and how far the story was then */
	start: number;
	asked?: number;
	askedAt: number;
	/** how long the story has been at its end */
	rest: number;
	/** °C at every moment of every night, and of the evening before */
	temps: Float32Array;
	said: Float32Array;
	/** how freshly each night's window has turned amber */
	flash: Float32Array;
	/** how many nights have had their answer, and how many of those end warm */
	told: number;
	count: number;
	/** the night that is looked at: how strongly its thread and its window stand out, and how far its light has come from the
	 *  one to the other */
	mark: number;
	markA: number;
	markW: number;
	markGo: number;
	pieces: Float32Array;
	fresh: boolean;
};

export const newMornings = (): MorningsState => ({
	clock: -1,
	run: 0,
	start: -1,
	askedAt: 0,
	rest: 0,
	temps: new Float32Array((MANY + 1) * STEPS),
	said: new Float32Array((MANY + 1) * SAID),
	flash: new Float32Array(MANY),
	told: 0,
	count: 0,
	mark: 0,
	markA: 0,
	markW: 0,
	markGo: 0,
	pieces: new Float32Array(PIECES * PIECE),
	fresh: true
});

/** The night to follow through the choice: cold as things were, warm once it is made, low in the crowd (so that its
 *  thread is seen by itself), with its window well inside the building. */
const leads: Record<number, number> = {};
const leadOf = (cols: number) => {
	if (leads[cols] !== undefined) return leads[cols];
	const was = nightsWith(USUAL), is = nightsWith(CHOSEN), rows = MANY / cols, turn = Math.round((USUAL / HOURS) * (STEPS - 1));
	let best = 0, least = Infinity;
	for (let i = 0; i < MANY; i++) {
		const c = windowOf[i] % cols, r = Math.floor(windowOf[i] / cols), end = STEPS * i + STEPS - 1;
		if (was[end] >= WARM - 1.2 || is[end] < WARM + 0.15) continue;
		const score = Math.abs(c / (cols - 1) - 0.42) * 2.2 + Math.abs(r / (rows - 1) - 0.4) * 2.6 + Math.abs(was[STEPS * i + turn] - 12.6) * 0.45;
		if (score < least) [best, least] = [i, score];
	}
	return (leads[cols] = best);
};
/** and those it looks at afterwards, one by one · how long the light of one is on its way to its window */
const NEXT = 3.8, tour = shuffled(MANY, 21), PASS = 0.75;

/** The nights and their windows on a building with so many windows to a floor. `t`: how far the story has got; `run`: how long
 *  the place has been seen. */
export function morningsAt(s: MorningsState, t: number, run: number, cols: number): MorningsState {
	const dt = run - s.run, jump = s.clock < 0 || dt < 0 || dt > 0.5;
	// (who scrolls on, or back, hands the hour over to the story again)
	if (jump || Math.abs(t - s.askedAt) > 0.35) s.asked = undefined;
	const goal = s.asked ?? startAt(t), start = jump || Math.abs(goal - s.start) < 0.004 ? goal : s.start + (goal - s.start) * (1 - Math.exp(-dt / 0.09));
	if (Math.abs(start - s.start) > 1e-4) {
		nightsWith(start, s.temps);
		s.temps.set(evening, MANY * STEPS);
		s.start = start;
		s.fresh = true;
	}
	const k = jump ? 1 : 1 - Math.exp(-dt / 0.16);
	s.clock = t;
	s.run = run;
	s.told = s.count = 0;
	for (let i = 0; i < MANY; i++) {
		const o = i * SAID, at = toldAt(i), told = t >= at, warm = s.temps[i * STEPS + STEPS - 1] >= WARM;
		if (told) {
			s.told++;
			if (warm) s.count++;
		}
		const a = told && warm ? 1 : 0, b = told && !warm ? 1 : 0;
		if (!jump && a > 0 && s.said[o + 1] < 0.02) s.flash[i] = 1;
		s.said[o] = hourOf(t, at - THROUGH);
		s.said[o + 1] += (a - s.said[o + 1]) * k;
		s.said[o + 2] += (b - s.said[o + 2]) * k;
		s.said[o + 3] = HOURS * 1.15 * clamp((t - at) / BACK);
		s.said[o + 4] = windowOf[i] % cols;
		s.said[o + 5] = Math.floor(windowOf[i] / cols);
		s.said[o + 6] = clamp((t - at + THROUGH) / (THROUGH + 0.35));
		s.flash[i] = jump ? 0 : s.flash[i] * Math.exp(-dt / 0.55);
	}
	// one night is followed through the choice; for as long as the reader stays after that the look goes from one to the next:
	// first its thread, then its light runs on to its window
	s.rest = jump || t < BEAT.made ? 0 : s.rest + dt;
	const since = Math.max(t, BEAT.made + s.rest);
	const look = (from: number, to: number, t: number) => {
		const gone = 1 - smooth(to - 0.65, to, t);
		s.markA = smooth(from, from + 0.5, t) * gone;
		s.markGo = clamp((t - from - 0.35) / PASS);
		s.markW = smooth(from + 0.35 + 0.8 * PASS, from + 0.6 + 0.8 * PASS, t) * gone;
	};
	const idle = since - BEAT.made - 1.5;
	if (s.asked !== undefined) s.markA = s.markW = s.markGo = 0;
	else if (idle < 0) {
		s.mark = leadOf(cols);
		look(BEAT.eight + SPREAD + 0.2, BEAT.made + 1.4, since);
	} else {
		const n = Math.floor(idle / NEXT);
		s.mark = tour[n % MANY];
		look(0.1, NEXT - 0.15, idle - n * NEXT);
	}
	return s;
}

// ── the building as something that moves ──────────────────────────────────────────────────────────────────────────

/** where a place of the photograph's plate stands on the view (px) */
export type At = (u: number, v: number) => [number, number];
type Box = [number, number, number, number];

/** Every piece of the building at a time of the clock, written into `s.pieces`; returns how many there are. All that was
 *  photographed moves as one; the new floors rise from behind it as the tubes of a telescope do, with the roof on top;
 *  where there is no room for ten windows side by side one half of the building first slides behind the other.
 *  A piece: its box on the view (x, y, w, h) · where its wall is in the picture (u, v, and how much of it) · its glass:
 *  the look lit and the look dark (u, v each) · the glass inside the piece (x from, to, y from, to; 0…1) · amber, blue,
 *  freshly turned, alpha · as photographed, looked at, depth, seed · its dots across and down, and their size */
export function piecesAt(s: MorningsState, l: Lay, plate: Lattice, at: At, t: number, door: boolean, cell: number): number {
	const { cols, rows, bx, by, left, top, water } = l, wide = cols === 10, half = wide ? 0 : 5, more = rows - SHOT;
	// the picture of the facade on the photograph's plate
	const su = plate.dx / face.dx, sv = plate.dy / face.dy, u0 = plate.x0 - face.x0 * su, v0 = plate.y0 - face.y0 * sv;
	const a = at(u0 + (face.x0 - 0.5 * face.dx) * su, v0 + CAP * sv), b = at(u0 + (face.x0 + 9.5 * face.dx) * su, v0 + sv);
	const { go, there, loose } = BEAT;
	const e = door ? 1 : smoother(go, there - 0.45, t), fold = door || wide ? 1 : smoother(go + 0.05, go + 1.05, t), rise = door ? 1 : wide ? smoother(go + 0.4, there, t) : smoother(go + 0.85, there + 0.35, t);
	const sure = door ? 1 : smooth(loose - 0.1, loose + 0.25, t);
	// the front as it stands now: a bay, a storey, the ground floor, the left end of the first bay, the top of the topmost
	// photographed floor
	const pier = PIER[0] / face.dx, W = mix((b[0] - a[0]) / 10, bx, e), foot = mix(b[1], water, e), shotH = (b[1] - a[1]) / (6 + LOW), H = mix(shotH, by, e);
	const X = mix(a[0], left + (pier - half) * bx, e), Y = foot - (6 + LOW) * H, up = rise * more * H;
	const isLit = (c: number, r: number) => (r === 6 ? face.low.lit[c] : face.lit[r * 10 + c]) === '1';
	const pick = (seed: number, low: boolean, want: boolean): [number, number] => {
		for (let k = 0; ; k++) {
			const q = (seed * 37 + k * 13 + 5) % (low ? 10 : 60), c = q % 10, r = low ? 6 : Math.floor(q / 10);
			if (isLit(c, r) === want) return [c, r];
		}
	};
	const glass = (c: number, r: number): [number, number] => (r === 6 ? [face.x0 + c * face.dx - face.low.ww / 2, face.low.y - face.low.h / 2] : [face.x0 + c * face.dx - face.ww / 2, face.y0 + r * face.dy - face.wh / 2]);
	const paneUp: Box = [0.5 - face.ww / face.dx / 2, 0.5 + face.ww / face.dx / 2, 0.5 - face.wh / face.dy / 2, 0.5 + face.wh / face.dy / 2];
	const paneLow: Box = [0.5 - face.low.ww / face.dx / 2, 0.5 + face.low.ww / face.dx / 2, (face.low.y - face.low.h / 2 - GROUND) / (1 - GROUND), (face.low.y + face.low.h / 2 - GROUND) / (1 - GROUND)];
	const none: Box = [2, 2, 2, 2], out = s.pieces, scale = W / bx;
	let n = 0;
	/** (its dots are laid out for the size it ends with, so that none comes or goes on the way) */
	const put = (box: Box, wall: Box, look: Box, pane: Box, how: Box, more: Box, wf: number, hf: number) => {
		out.set(box, n * PIECE);
		out.set(wall, n * PIECE + 4);
		out.set(look, n * PIECE + 8);
		out.set(pane, n * PIECE + 12);
		out.set(how, n * PIECE + 16);
		out.set(more, n * PIECE + 20);
		out.set([Math.max(1, Math.round(wf / cell)), Math.max(1, Math.round(hf / cell)), mix(scale, 1, 0.35), 0], n * PIECE + 24);
		n++;
	};
	const wallOf = (c: number, r: number): Box => [face.x0 + (c - 0.5) * face.dx, r === 6 ? GROUND : face.y0 + (r - 0.5) * face.dy, face.dx, r === 6 ? 1 - GROUND : face.dy];
	/** the evening's lights go out one by one as the night goes on */
	const asis = (seed: number) => (door ? 0 : 1 - smooth(0, 0.4, t - (BEAT.now - 0.5 + (BEAT.eight - BEAT.now - 0.1) * turnOf[(seed * 7) % MANY])));
	for (let k = 0; k < MANY; k++) {
		const c = k % cols, r = Math.floor(k / cols), low = r === rows - 1, i = nightOf[k], o = i * SAID, d = r - more;
		// (lit, the rooms of the ground floor look like those over them: its own are far dimmer in the photograph, and a morning
		// down there counts for as much)
		const lit = glass(...pick(k + 11, false, true)), dark = glass(...pick(k + 29, low, false));
		const h = (low ? LOW : 1) * H, hf = (low ? LOW : 1) * by, x = X + (half + c) * W;
		let box: Box = [x, Y + d * H, W, h], wall = wallOf(half + c, Math.min(6, d)), depth = 0.2, shot = asis(k);
		if (d < 0) {
			if (!wide && d >= -6) {
				// the left half's upper floors: aside, then up
				box = [X + (c + 5 * fold) * W, Y + (d + 6) * H - 6 * H * rise, W, h];
				wall = wallOf(c, d + 6);
				depth = 0.4;
			} else {
				box = [x, Y + (d + more) * H - up, W, h];
				wall = wallOf(c, (r * 2 + c) % 6);
				depth = 0.6;
			}
		}
		put(box, wall, [...lit, ...dark], low ? paneLow : paneUp, [s.said[o + 1], s.said[o + 2], s.flash[i], sure], [shot, i === s.mark ? s.markW : 0, depth, k], bx, hf);
	}
	// where one half slides behind the other: its ground floor
	if (!wide && fold < 1) for (let c = 0; c < 5; c++) put([X + (c + 5 * fold) * W, Y + 6 * H, W, LOW * H], wallOf(c, 6), [...glass(c, 6), ...glass(c, 6)], paneLow, [0, 0, 0, sure * (1 - smooth(0.92, 1, fold))], [1, 0, 0.4, 400 + c], bx, LOW * by);
	// the wall's upper edge, over the topmost floor
	const roof = Y - up;
	for (let c = 0; c < 10; c++) {
		const over = !wide && c < 5;
		if (over && fold >= 1) continue;
		// (the narrow building gets the ends and the middle of the photographed roof)
		const u = wide ? c : over ? c : [5, 6, 7, 8, 9][c - 5];
		put([X + (c + (over ? 5 * fold : 0)) * W, roof - OVER * H, W, OVER * H], [face.x0 + (u - 0.5) * face.dx, 0, face.dx, CAP], [0, 0, 0, 0], none, [0, 0, 0, sure * (over ? 1 - smooth(0.92, 1, fold) : 1)], [door ? 0 : 1 - smooth(go, go + 0.8, t), 0, 0.7, 200 + c], bx, OVER * by);
	}
	// its two ends
	const wallTop = roof - EDGE * H;
	for (const q of [0, 1]) {
		const w = (PIER[q] / face.dx) * W, u = q ? 1 - PIER[1] : 0;
		put([q ? X + 10 * W : X - w + 5 * W * (wide ? 0 : fold), wallTop, w, foot - wallTop], [u, face.top, PIER[q], 1 - face.top], [0, 0, 0, 0], none, [0, 0, 0, sure], [0, 0, 0.3, 300 + q], (PIER[q] / face.dx) * bx, water - top);
	}
	return n;
}

/** How far the photograph still stands: the building and its mirror image give way to the pieces, the neighbours on the
 *  left go into the dark (`left`: how far everything to the right of them has gone), and so does its sky. */
export const plateAt = (t: number) => ({ building: 1 - smooth(BEAT.loose - 0.05, BEAT.loose + 0.3, t), around: 1 - 0.9 * smooth(BEAT.go - 0.1, BEAT.go + 1.6, t), left: smooth(BEAT.go - 0.1, BEAT.go + 1.1, t), sky: 1 - smooth(BEAT.go + 0.2, BEAT.now, t) });

// ── the shaders ───────────────────────────────────────────────────────────────────────────────────────────────────

/** What the shaders read of the nights: °C, and what is said of each. */
const nightly = /* glsl */ `
uniform sampler2D uNights;   // one row for each night: °C from 22:00 to 08:00, then what is known of it; the last row is the evening before
uniform vec4 uAxis;          // x of now, x of eight, y of 21 °C, px a degree
uniform vec4 uFrame;         // the building: x of its left pier, y of the top of the topmost floor, width of a bay, height of a storey
uniform float uBay;          // x of its first bay
float said(int i, int k) { return texelFetch(uNights, ivec2(${STEPS} + k, i), 0).r; }
// The way of a night's light from the end of its thread to its window, along the frame of the building: the pier, the
// band over the floor, and into the room. (x, y after so many px, and how long the way is)
vec3 through(int i, float s) {
	float c = texelFetch(uNights, ivec2(${STEPS - 1}, i), 0).r;
	vec2 a = vec2(uAxis.y, uAxis.z + (${SET.toFixed(1)} - c) * uAxis.w), w = vec2(uBay + (said(i, 4) + 0.5) * uFrame.z, uFrame.y + said(i, 5) * uFrame.w);
	float l1 = uFrame.x - a.x, l2 = abs(w.y - a.y), l3 = w.x - uFrame.x, l4 = 0.42 * uFrame.w, all = l1 + l2 + l3 + l4;
	s = clamp(s, 0.0, all);
	vec2 p = s < l1 ? vec2(a.x + s, a.y) : s < l1 + l2 ? vec2(uFrame.x, a.y + sign(w.y - a.y) * (s - l1)) : s < l1 + l2 + l3 ? vec2(uFrame.x + s - l1 - l2, w.y) : vec2(w.x, w.y + s - l1 - l2 - l3);
	return vec3(p, all);
}
// The light of a thread: amber where the morning will be warm, blue where it will not, and pale as long as nobody knows;
// the answer runs back from the building. The colder the room, the deeper the light.
vec3 inkOf(int i, float hour, float c) {
	float amber = said(i, 1), blue = said(i, 2), known = min(1.0, amber + blue) * smoothstep(0.0, 1.5, said(i, 3) - (${HOURS.toFixed(1)} - hour));
	float glow = smoothstep(11.0, 20.8, c);
	vec3 warm = mix(vec3(0.66, 0.25, 0.10), vec3(1.0, 0.72, 0.40), glow), cold = mix(vec3(0.10, 0.27, 0.72), vec3(0.42, 0.64, 0.96), glow);
	return mix(mix(vec3(0.24, 0.31, 0.42), vec3(0.70, 0.67, 0.62), glow), (warm * amber + cold * blue) / max(0.001, amber + blue), known);
}
`;

const piece = /* glsl */ `
layout(location = 0) in vec4 iBox;     // x, y, w, h (px of the view)
layout(location = 1) in vec4 iWall;    // u, v of its corner in the picture, and how much of it
layout(location = 2) in vec4 iLook;    // u, v of the glass: lit, dark
layout(location = 3) in vec4 iPane;    // where the glass is in it: x from, to, y from, to
layout(location = 4) in vec4 iHow;     // amber · blue · freshly turned · alpha
layout(location = 5) in vec4 iMore;    // as photographed · looked at · depth · seed
layout(location = 6) in vec4 iGrid;    // its dots across and down · their size
`;

export const pieceVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
${piece}
uniform sampler2D uFace;
uniform vec4 uGlass;       // the size of the glass in the picture: upper floors, ground floor
uniform float uDot;
uniform float uGain;
uniform float uDark;       // share of the dots a dark part of the picture keeps
uniform float uShare;      // share of the windows that are amber
${common}
${water}

float lumOf(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
	float id = float(gl_VertexID);
	if (iHow.w <= 0.002 || id >= iGrid.x * iGrid.y) { cull(); return; }
	float seed = iMore.w, r1 = hash(vec2(id * 0.37 + 1.0, seed + 3.1)), r2 = hash(vec2(id * 0.71 + 2.0, seed + 7.7)), r3 = hash(vec2(id * 0.53 + 3.0, seed + 11.3)), r4 = hash(vec2(id * 0.29 + 5.0, seed + 17.9));
	// one to a cell, off its middle, as in the photograph
	vec2 p = (vec2(mod(id, iGrid.x), floor(id / iGrid.x)) + 0.5 + (vec2(r3, r4) - 0.5) * 0.76) / iGrid.xy;
	vec2 scr = iBox.xy + p * iBox.zw;
	bool glass = iPane.x < 1.5 && p.x > iPane.x && p.x < iPane.y && p.y > iPane.z && p.y < iPane.w;
	vec2 uv = iWall.xy + p * iWall.zw;
	// (the sky over the wall is not the building's)
	if (iWall.y < 0.01 && uv.y < 0.056 && (uv.x < 0.2036 || uv.x > 0.7988) && r1 > iMore.x) { cull(); return; }
	vec3 shot = textureLod(uFace, uv, 0.0).rgb, col;
	float al = 1.0, lum;
	if (glass) {
		vec2 at = (p - iPane.xz) / (iPane.yw - iPane.xz);
		vec3 lit = textureLod(uFace, iLook.xy + at * (iLook.y > ${GROUND.toFixed(4)} ? uGlass.zw : uGlass.xy), 0.0).rgb, dark = textureLod(uFace, iLook.zw + at * (iLook.w > ${GROUND.toFixed(4)} ? uGlass.zw : uGlass.xy), 0.0).rgb;
		float tone = hash(vec2(seed, 2.7)), ll = lumOf(lit), say = max(iHow.x, iHow.y);
		vec3 amber = lit * mix(vec3(1.05, 0.78, 0.47), vec3(1.0, 0.92, 0.79), tone * tone) * mix(0.72, 1.28, hash(vec2(seed, 4.0))) * (1.05 + 1.3 * iHow.z);
		// (a room that has stayed cold: the same room, in the grey of the morning)
		vec3 blue = mix(vec3(0.10, 0.20, 0.42), vec3(0.42, 0.66, 1.0), ll) * (0.24 + 0.86 * ll) * mix(0.8, 1.2, tone);
		vec3 off = dark * vec3(0.70, 0.84, 1.08);
		col = mix(off, mix(blue, amber, iHow.x / max(0.001, iHow.x + iHow.y)), say);
		al = mix(0.42, 1.0, say);
		col = mix(col, shot, iMore.x);
		al = mix(al, mix(0.45, 1.0, smoothstep(0.05, 0.3, lumOf(shot))), iMore.x);
		col = mix(col, vec3(1.0, 0.97, 0.92) * (0.55 + 0.75 * ll), 0.8 * iMore.y);
		lum = lumOf(col);
	} else {
		lum = lumOf(shot);
		float keep = lum < 0.02 ? 0.1 : mix(uDark, 1.0, smoothstep(0.02, 0.13, lum));
		if (r2 > keep) { cull(); return; }
		// (what the picture has of a lit room beside its glass goes dark with it)
		shot *= mix(1.0, 0.17 / max(0.17, lum), 1.0 - iMore.x);
		// the walls stand in the light of their windows, or in that of the night
		col = shot * mix(mix(vec3(0.86, 1.02, 1.32), vec3(1.30, 1.06, 0.82), smoothstep(0.1, 0.8, uShare)), vec3(1.0), iMore.x);
		al = 0.86;
	}
	float bright = 1.0, soft = 0.0, dot = uDot * iGrid.z * (0.72 + 0.48 * smoothstep(0.18, 0.85, lum));
	if (uMirror > 0.5) {
		float up = uWater - scr.y;
		if (!glass && r1 > 0.5) { cull(); return; }
		scr = mirrored(scr, 1.0);
		// (the water draws a light out downward)
		scr.y += (r2 - 0.28) * (glass ? 30.0 * uK + 0.3 * up : 10.0 * uK);
		if (scr.y < uWater + 1.0) { cull(); return; }
		scr = rippled(scr, r1, bright);
		float k = loom(scr.y, r3, soft);
		if (r4 > 1.25 / k) { cull(); return; }
		dot *= k;
		al *= 0.74 * exp(-up / (330.0 * uK)) * bright * (glass ? 1.0 : 0.5) * mix(1.0, 0.36, smoothstep(1.0, 2.6, k));
	}
	al *= quiet(scr, uWater);
	// (a lit window is the brightest thing of the view: behind the names of the head line it goes down further than the rest)
	if (glass) al *= mix(0.3, 1.0, smoothstep(uNav - 6.0, uNav + 60.0, scr.y));
	finish(scr, dot, soft, pow(col, vec3(0.8)) * uGain, al * iHow.w * uAlpha, 1.0);
	gl_Position.z = iMore.z - 0.02;
}
`;

/** what a piece hides: the sky and the threads behind it */
export const slabVert = /* glsl */ `#version 300 es
precision highp float;
${piece}
uniform vec2 uRes;
uniform float uWater;
uniform float uMirror;
out float vA;
out vec2 vAt;
void main() {
	vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
	// (of the upper edge only the wall, not the sky over it)
	if (iWall.y < 0.01 && iWall.w < 0.1) c.y = mix(${(1 - EDGE / OVER).toFixed(3)}, 1.0, c.y);
	vec2 p = iBox.xy + c * iBox.zw;
	if (uMirror > 0.5) p.y = 2.0 * uWater - p.y;
	vA = iHow.w;
	vAt = p;
	gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, iMore.z, 1.0);
}
`;
export const slabFrag = /* glsl */ `#version 300 es
precision highp float;
in float vA;
in vec2 vAt;
uniform vec4 uInk;
uniform vec2 uRes;
uniform vec3 uGust;
${wind}
out vec4 o;
void main() {
	// (it goes with the wind that takes the building along)
	float a = vA * calm(vAt);
	if (a < 0.02) discard;
	o = uInk * a;
}
`;

/** The nights: a ribbon for each, and one for the evening before. */
export const threadVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform float uPast;         // how far the evening before is drawn (0…1)
uniform float uWide;
uniform float uHalo;         // 1: the glow around them
uniform float uMark;
uniform float uMarkA;
${common}
${water}
${nightly}
out vec4 vInk;
out vec2 vSide;              // px from the middle of the ribbon · half its width

float temp(int i, int j) { return texelFetch(uNights, ivec2(clamp(j, 0, ${STEPS - 1}), i), 0).r; }

void main() {
	int i = gl_InstanceID, j = gl_VertexID >> 1;
	float side = float(gl_VertexID & 1) * 2.0 - 1.0, last = float(${STEPS - 1});
	bool past = i == ${MANY};
	float own = hash(vec2(float(i) * 1.7, 9.1)), mark = abs(float(i) - uMark) < 0.5 ? uMarkA : 0.0;
	float hour = past ? (float(j) / last - 1.0) * ${BEFORE.toFixed(1)} : float(j) / last * ${HOURS.toFixed(1)};
	float step = past ? ${(BEFORE / (STEPS - 1)).toFixed(5)} : ${(HOURS / (STEPS - 1)).toFixed(5)};
	float pxh = (uAxis.y - uAxis.x) / ${HOURS.toFixed(1)};
	float t0 = temp(i, j - 1), t = temp(i, j), t1 = temp(i, j + 1);
	vec2 p = vec2(uAxis.x + hour * pxh, uAxis.z + (${SET.toFixed(1)} - t) * uAxis.w);
	vec2 d = normalize(vec2(2.0 * step * pxh, (t0 - t1) * uAxis.w));
	float wide = uWide * (past ? 1.7 : mix(0.75, 1.35, own * own) + 1.2 * mark), a, bright = 1.0;
	if (uMirror > 0.5) wide = 7.0 * uK;
	if (uHalo > 0.5) wide = 15.0 * uK * (past ? 1.0 : 0.6 + own);
	vec2 scr = p + vec2(-d.y, d.x) * side * (wide * 0.5 + 1.0);
	vec3 col;
	if (past) {
		a = 0.95 * smoothstep(0.0, 1.2, hour + ${BEFORE.toFixed(1)}) * (1.0 - smoothstep(uPast - 0.02, uPast + 0.02, hour / ${BEFORE.toFixed(1)} + 1.0));
		col = vec3(1.0, 0.88, 0.70);
	} else {
		float front = said(i, 0), gone = front - hour;
		col = inkOf(i, hour, t);
		a = smoothstep(-0.02, 0.10, gone) * mix(0.26, 0.92, own * own);
		// the hours it has just reached burn brighter
		a *= 1.0 + 2.2 * exp(-gone * 1.7) * (1.0 - smoothstep(9.0, 10.0, front));
		// (all of them lie on one another where they set out)
		a *= mix(0.22, 1.0, smoothstep(0.0, 2.6, hour));
		a *= 0.9 + 0.1 * sin(hour * 2.3 - uTime * 0.7 + own * 40.0);
		// (the rest stand back a little while one is looked at)
		a = mix(a * (1.0 - 0.3 * uMarkA), 1.0 * smoothstep(-0.02, 0.10, gone), mark);
		col = mix(col, vec3(1.0, 0.97, 0.92), mark * 0.9);
	}
	if (uHalo > 0.5) a *= 0.055;
	if (uMirror > 0.5) {
		float up = uWater - scr.y;
		scr = rippled(mirrored(scr, 1.0), own, bright);
		a *= 0.08 * exp(-up / (260.0 * uK)) * bright;
	}
	float nav = 1.0 - smoothstep(uNav, uNav + 48.0, scr.y);
	a *= (1.0 - max(0.9 * textMask(scr), nav * 0.8)) * quiet(scr) * calm(scr) * uAlpha;
	vInk = vec4(col, a);
	vSide = vec2(side * (wide * 0.5 + 1.0), wide * 0.5);
	gl_Position = vec4(scr.x / uRes.x * 2.0 - 1.0, 1.0 - scr.y / uRes.y * 2.0, 0.9, 1.0);
}
`;
export const threadFrag = /* glsl */ `#version 300 es
precision highp float;
uniform float uSoft;         // 1: the glow around them
in vec4 vInk;
in vec2 vSide;
out vec4 o;
void main() {
	float r = abs(vSide.x), f = max(0.0, 1.0 - r / (vSide.y + 1.0));
	float a = vInk.a * (uSoft > 0.5 ? f * f : 1.0 - smoothstep(vSide.y - 0.5, vSide.y + 0.7, r));
	if (a <= 0.0008) discard;
	o = vec4(vInk.rgb * a, 0.0);
}
`;

/** Dots that are found from their number alone: the sky, the water's edge, the warmth over it, beads on the threads, now. */
export const grainVert = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
uniform float uHour;       // the hour the night as a whole has come to
uniform float uPast;
uniform float uStart;
uniform float uMark;
uniform float uMarkGo;
uniform float uKind;       // 0 sky · 1 the water's edge · 2 the warmth of the heating · 3 beads · 4 now · 5 the threads' heads · 6 their light on its way to the windows · 7 that of the one looked at
uniform vec2 uGrid;        // the sky's cells across and down
uniform float uCell;
uniform float uDot;
uniform float uDawn;       // how far the morning has come up
uniform float uGo;         // how far the place has left the photograph
${common}
${water}
${nightly}

float temp(int i, float x) {
	float q = clamp(x, 0.0, 1.0) * ${(STEPS - 1).toFixed(1)}, k = floor(q);
	int j = int(k);
	return mix(texelFetch(uNights, ivec2(j, i), 0).r, texelFetch(uNights, ivec2(min(j + 1, ${STEPS - 1}), i), 0).r, q - k);
}

void main() {
	float id = float(gl_VertexID), pxh = (uAxis.y - uAxis.x) / ${HOURS.toFixed(1)}, bright = 1.0, soft = 0.0;
	float r1 = hash(vec2(id * 0.731, 1.3)), r2 = hash(vec2(id * 0.517, 7.1)), r3 = hash(vec2(id * 0.913, 3.7)), r4 = hash(vec2(id * 0.377, 5.9));
	if (uKind < 0.5) {
		// the sky from night to morning: an hour of it over every hour of the threads
		float i = mod(id, uGrid.x), j = floor(id / uGrid.x);
		vec2 scr = vec2(i + 0.5 + (r1 - 0.5) * 0.76, j + 0.5 + (r2 - 0.5) * 0.76) * uCell;
		float hour = (scr.x - uAxis.x) / pxh, up = (uWater - scr.y) / uWater;
		float on = smoothstep(4.2, 11.8, hour) * uDawn;
		vec3 night = mix(vec3(0.050, 0.082, 0.135), vec3(0.018, 0.032, 0.058), smoothstep(0.0, 0.8, up));
		vec3 day = mix(vec3(0.74, 0.46, 0.33), vec3(0.45, 0.35, 0.42), smoothstep(0.0, 0.24, up));
		day = mix(day, vec3(0.18, 0.26, 0.41), smoothstep(0.18, 0.56, up));
		day = mix(day, vec3(0.055, 0.100, 0.180), smoothstep(0.5, 1.0, up));
		vec3 col = mix(night, day, on * (1.0 - 0.35 * up));
		float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
		bool star = r3 > 0.9965 && up > 0.12;
		float keep = mix(0.10, 1.0, smoothstep(0.03, 0.30, lum)), al = 0.9;
		if (star) {
			col = vec3(0.70, 0.78, 0.95) * (0.3 + 0.7 * r4) * (1.0 - on);
			al = 0.75 + 0.25 * sin(uTime * (0.6 + r4 * 1.7) + r4 * 90.0);
		} else if (r3 > keep) { cull(); return; }
		float size = uDot * (star ? 0.75 + 0.6 * r4 : mix(0.55, 1.0, smoothstep(0.02, 0.35, lum)));
		if (uMirror > 0.5) {
			if (star || r4 > 0.55) { cull(); return; }
			scr = rippled(mirrored(scr, 0.62), r2, bright);
			float k = loom(scr.y, r1, soft);
			if (r2 > 1.25 / k) { cull(); return; }
			size *= k;
			al *= 0.6 * bright * exp(-up * 1.5) * mix(1.0, 0.36, smoothstep(1.0, 2.6, k));
		}
		finish(scr, size, soft, col * 1.35, al * uGo * uAlpha * quiet(scr, uWater), 0.9);
		return;
	}
	if (uKind < 1.5) {
		// the stone at the water's edge, and on it the hours the heating is on
		float x = (id + r1) / uGrid.x * uRes.x, hour = (x - uAxis.x) / pxh;
		float hot = smoothstep(uStart - 0.03, uStart + 0.03, hour) * (1.0 - smoothstep(9.98, 10.0, hour)) * smoothstep(hour - 0.1, hour + 0.1, uHour);
		vec2 scr = vec2(x, uWater + (r2 - 0.5) * mix(3.4, 5.0, hot) * uK);
		vec3 col = mix(vec3(0.17, 0.20, 0.24), vec3(1.0, 0.60, 0.26), hot);
		// (on the left it runs into the edge of the photographed water)
		finish(scr, uDot * mix(0.7, 1.25, hot), 0.0, col, mix(0.8, 1.0, hot) * smoothstep(uAxis.x - 150.0 * uK, uAxis.x + 60.0 * uK, x) * uGo * uAlpha, 1.0);
		return;
	}
	if (uKind < 2.5) {
		// warmth rising from where the heating is on
		float span = ${HOURS.toFixed(1)} - uStart, hour = uStart + r1 * span, life = fract(r2 + uTime * mix(0.10, 0.22, r3)), birth = smoothstep(hour - 0.1, hour + 0.4, uHour);
		if (id > uGrid.x * span / ${HOURS.toFixed(1)}) { cull(); return; }
		vec2 scr = vec2(uAxis.x + hour * pxh + sin(life * 6.0 + r4 * 40.0 + uTime * 0.4) * 5.0 * uK * life, uWater - (4.0 + life * mix(26.0, 118.0, r4 * r4)) * uK);
		float al = smoothstep(0.0, 0.15, life) * (1.0 - life) * (1.0 - life) * 0.62 * birth;
		if (uMirror > 0.5) {
			scr = rippled(mirrored(scr, 1.0), r3, bright);
			al *= 0.5 * bright;
		}
		finish(scr, uDot * mix(0.6, 0.95, r3), 0.0, mix(vec3(1.0, 0.54, 0.22), vec3(1.0, 0.76, 0.50), life), al * uAlpha * quiet(scr), 1.0);
		return;
	}
	if (uKind < 3.5) {
		// drops of light on the threads
		float n = floor(id / uGrid.x), k = id - n * uGrid.x, x = (k + r1) / uGrid.x, hour = x * ${HOURS.toFixed(1)};
		int i = int(n);
		if (said(i, 0) < hour) { cull(); return; }
		float c = temp(i, x);
		vec2 scr = vec2(uAxis.x + hour * pxh, uAxis.z + (${SET.toFixed(1)} - c) * uAxis.w);
		float al = mix(0.2, 1.0, r2 * r2) * (0.75 + 0.25 * sin(uTime * (0.5 + r3) + r3 * 60.0)) * smoothstep(0.0, 1.4, hour);
		if (uMirror > 0.5) {
			float up = uWater - scr.y;
			scr = rippled(mirrored(scr, 1.0), r2, bright);
			al *= 0.9 * bright * exp(-up / (260.0 * uK));
		}
		finish(scr, uDot * mix(0.5, 1.05, r3 * r3), 0.0, mix(inkOf(i, hour, c), vec3(1.0), 0.22), al * uAlpha * quiet(scr), 1.0);
		return;
	}
	if (uKind < 4.5) {
		// now
		float a = r1 * 6.2832, r = id < 1.0 ? 0.0 : pow(r2, 1.6) * 24.0 * uK;
		vec2 scr = vec2(uAxis.x, uAxis.z) + vec2(cos(a), sin(a)) * r;
		float on = smoothstep(0.96, 1.0, uPast);
		finish(scr, id < 1.0 ? 9.0 * uK : uDot * 0.8, id < 1.0 ? 0.25 : 0.0, vec3(1.0, 0.88, 0.70), on * (id < 1.0 ? 1.0 : 0.5 * (1.0 - r / (24.0 * uK)) * (0.7 + 0.3 * sin(uTime * 1.4 + r3 * 20.0))) * uAlpha, 1.0);
		return;
	}
	if (uKind > 5.5) {
		// a streak of light runs through the frame to each window as its night has come to eight o'clock, and later once more to
		// that of the night that is looked at
		// (on a phone, where that way is short and runs along the building, it is a thin one)
		bool one = uKind > 6.5;
		int i = one ? int(uMark + 0.5) : int(floor(id / uGrid.x));
		float n = mod(id, uGrid.x) / uGrid.x, go = one ? uMarkGo : said(i, 6), slim = one ? step(uRes.x, uRes.y * 0.7) : 0.0;
		if (go <= 0.0 || go >= 1.0) { cull(); return; }
		vec3 end = through(i, 0.0);
		float head = end.z * 1.25 * go, s = head - n * (one ? mix(90.0, 40.0, slim) * uK + mix(0.45, 0.3, slim) * end.z : 70.0 + 0.3 * end.z) * smoothstep(0.0, 0.25, go);
		if (s < 0.0 || s > end.z || (slim > 0.5 && r3 > 0.5)) { cull(); return; }
		vec3 p = through(i, s);
		finish(p.xy + (vec2(r1, r2) - 0.5) * 1.6, uDot * mix(1.15, 0.6, n) * (one ? mix(1.25, 0.62, slim) : 1.0), 0.1, mix(vec3(1.0, 0.95, 0.86), one ? vec3(1.0, 0.93, 0.82) : vec3(0.95, 0.80, 0.60), n) * 1.25, (1.0 - n) * (1.0 - n) * uAlpha, 1.0);
		return;
	}
	// the head of each thread while it runs
	int i = int(id);
	float hour = said(i, 0);
	if (hour <= 0.0 || hour >= ${HOURS.toFixed(1)}) { cull(); return; }
	vec2 scr = vec2(uAxis.x + hour * pxh, uAxis.z + (${SET.toFixed(1)} - temp(i, hour / ${HOURS.toFixed(1)})) * uAxis.w);
	finish(scr, uDot * mix(0.9, 1.5, r2), 0.15, vec3(1.0, 0.95, 0.86) * 1.3, smoothstep(0.0, 0.8, hour) * uAlpha, 1.0);
}
`;
