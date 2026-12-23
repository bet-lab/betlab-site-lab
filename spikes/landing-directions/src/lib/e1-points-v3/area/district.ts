// A winter morning in a neighbourhood where some buildings throw heat away while others make it. One after
// another they join a ring of lukewarm water under the streets: what the first give off, the others take in.
import { seeded } from './math.js';

export type Id = 'data' | 'homesA' | 'pool' | 'school' | 'rink' | 'homesB' | 'hospital' | 'metro' | 'hotel' | 'market' | 'homesC';
/** the heat a building needs (+) or throws away (−), kW, in the order in which they join */
export const members: readonly (readonly [Id, number])[] = [
	['data', -620],
	['homesA', 380],
	['pool', 260],
	['school', 220],
	['rink', -420],
	['homesB', 340],
	['hospital', 320],
	['metro', -280],
	['hotel', 170],
	['market', -190],
	['homesC', 210]
];
/** a machine that moves heat from cold to hot needs this part of it as electricity (temperatures in K): it does a
 *  little under half as well as the best there could be */
const lift = (hot: number, cold: number) => Math.max(0, hot - cold) / (0.45 * hot);
/** outside −5 °C, the pipe 20 °C, the water in the rooms' floors 40 °C; heat changes hands over a few degrees */
const OUT = 268, PIPE = 293, FLOOR = 313, STEP = 5;
/** the part of a building's heat that is electricity: from the cold air, from the pipe; and what it takes to bring
 *  heat from the air into the pipe */
const AIR = lift(FLOOR, OUT - 8), SHARED = lift(FLOOR, PIPE - STEP), TOP = lift(PIPE + STEP, OUT - 8);
/** What a building that cools needs beyond what it needs alone to hand its heat to the pipe. Alone its machine lets
 *  heat go at 20 °C at the least, however cold it is outside; servers are warm enough for the pipe as they are; the
 *  air of the station's tunnels, at 15 °C, is lifted for it. */
const CHILL: Partial<Record<Id, number>> = { rink: lift(PIPE + STEP, 261) - lift(PIPE, 261), market: lift(PIPE + STEP, 265) - lift(PIPE, 265), metro: lift(PIPE + STEP, 288 - STEP) };
/** pumping the water round, for the heat that is handed over */
const PUMPS = 0.025;

export type Flow = { from: number; to: number; kw: number };
export type State = {
	flows: Flow[];
	/** electricity that goes into heating, of the whole neighbourhood, kW, and heat thrown away, kW */
	power: number;
	waste: number;
	/** by building: the part of its heat that is electricity; for one that gives, the part nobody takes */
	part: number[];
	/** by building: the part of its heat that comes from neighbours */
	shared: number[];
};
export function state(joined: number): State {
	const more = members.map(([id]) => CHILL[id] ?? 0);
	// the electricity of the machines ends as heat in the pipe as well
	const flows: Flow[] = [], left = members.map(([, q], i) => Math.max(0, -q) * (1 + more[i])), short = members.map(([, q]) => (q > 0 ? q * (1 - SHARED) : 0));
	const pass = (from: number, to: number) => {
		const kw = Math.min(left[from], short[to]);
		if (kw < 0.5) return;
		left[from] -= kw;
		short[to] -= kw;
		flows.push({ from, to, kw });
	};
	for (let i = 0; i < joined; i++)
		if (members[i][1] < 0) for (let j = 0; j < i; j++) pass(i, j);
		else for (let j = i - 1; j >= 0; j--) pass(j, i);
	let power = 0, waste = 0;
	const shared = members.map(() => 0);
	const part = members.map(([, q], i) => {
		const on = i < joined && joined > 1;
		if (q < 0) {
			const lost = on ? left[i] / (1 + more[i]) : -q, given = -q - lost;
			waste += lost;
			power += given * more[i] + given * (1 + more[i]) * PUMPS;
			return lost / -q;
		}
		// what the pipe lacks is drawn from the air for it
		const e = on ? q * SHARED + short[i] * TOP : q * AIR;
		if (on) shared[i] = (q * (1 - SHARED) - short[i]) / q;
		power += e;
		return e / q;
	});
	return { flows, power, waste, part, shared };
}

/** where a building stands on the map: the middle of its front, the street its pipe comes from, and from which side */
export type Seat = { u: number; v: number; by: 'n' | 'e' | 's' | 'w'; out: boolean };
/** the ring of streets the pipe lies under: its corners, how round they are, and half the width of the street */
export type Ring = { u0: number; v0: number; u1: number; v1: number; r: number; half: number };
export type Plan = {
	ring: Ring;
	seats: Record<Id, Seat>;
	/** how much of the map shows across, the first of it, and how far it is turned */
	wide: number;
	from: number;
	turn: number;
	/** the other streets, along and across, where the station's tracks run, and the places left green */
	us: number[];
	vs: number[];
	rails: { along: boolean; at: number; from?: number };
	greens: [u0: number, v0: number, u1: number, v1: number][];
	river: [u: number, v: number][];
};

/** The way round the ring, as the hands of a clock go from its first corner: its length, where on it the place before
 *  a door is, and the place so far along it and so far out of its middle. */
export class Round {
	readonly long: number;
	private readonly w: number;
	private readonly h: number;
	private readonly q: number;
	constructor(private readonly ring: Ring) {
		const { u0, v0, u1, v1, r } = ring;
		[this.w, this.h, this.q] = [u1 - u0 - 2 * r, v1 - v0 - 2 * r, (r * Math.PI) / 2];
		this.long = 2 * (this.w + this.h) + 4 * this.q;
	}
	readonly wrap = (s: number) => ((s % this.long) + this.long) % this.long;
	before(by: Seat['by'], u: number, v: number): number {
		const { ring, w, h, q } = this, { u0, v0, u1, v1, r } = ring;
		return by === 'n' ? u - u0 - r : by === 'e' ? w + q + v - v0 - r : by === 's' ? w + h + 2 * q + u1 - r - u : 2 * w + h + 3 * q + v1 - r - v;
	}
	readonly at = (along: number, out: number): [number, number] => {
		const { ring, w, h, q } = this, { u0, v0, u1, v1, r } = ring;
		let s = this.wrap(along);
		for (const [long, u, v, a] of [[w, u0 + r, v0 + r, 0], [h, u1 - r, v0 + r, 1], [w, u1 - r, v1 - r, 2], [h, u0 + r, v1 - r, 3]] as const) {
			// a side: from its first corner on, then the turn at its end
			const c = [1, 0, -1, 0][a], d = [0, 1, 0, -1][a];
			if (s < long) return [u + c * s + d * (r + out), v + d * s - c * (r + out)];
			if ((s -= long) < q) {
				const t = s / r, x = u + c * long, y = v + d * long;
				return [x + (r + out) * (d * Math.cos(t) + c * Math.sin(t)), y + (r + out) * (-c * Math.cos(t) + d * Math.sin(t))];
			}
			s -= q;
		}
		return [u0 + r, v0 - out];
	};
}

/** A thread of heat from one building to another: where it joins the ring and leaves it, which way round it goes, and
 *  its place among all of them, from the inside out. */
export type Way = { from: number; to: number; first: number; last: number; clock: boolean; rank: number };
const smooth = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** how many strands of the ring's own go all the way round */
const RINGS = 3;
/** Lays every thread there can be round the ring so that as few as can be cross. Where some of them
 *  leave, the others close up.
 *  `door`: where round the ring the middle of each building's door is, `room`: half its width, `each`: kW a thread
 *  stands for, `gap`: how far they are apart. */
export function weave(plan: Plan, ring: Round, door: number[], room: number[], each: number, gap: number) {
	const { wrap, long: whole } = ring, seat = (i: number) => plan.seats[members[i][0]];
	// those from one building to another keep together
	const strands = (n: number, from: number, to: number) => Array.from({ length: n }, (): Way => ({ from, to, first: door[from] ?? 0, last: door[to] ?? 0, clock: from < 0 || wrap(door[to] - door[from]) < whole / 2, rank: 0 }));
	const flows = state(members.length).flows.map(({ from, to, kw }) => strands(Math.max(1, Math.round(kw / each)), from, to)), own = strands(RINGS, -1, -1), list = flows.flat();
	const start = (w: Way) => (w.clock ? w.first : w.last), long = (w: Way) => (w.clock ? wrap(w.last - w.first) : wrap(w.first - w.last));
	/** whether a place lies in the course of a thread, not at its ends */
	const covers = (w: Way, s: number) => {
		if (w.from < 0) return true;
		const d = wrap(s - start(w));
		return d > 1 && d < long(w) - 1;
	};
	const over = new Map([...flows, own].map((g) => [g, door.map((s) => covers(g[0], s))]));
	// the parts of the ring between two doors, by the first of them, and who passes there
	const stops = door.map((s, i) => ({ s, i })).sort((a, b) => a.s - b.s), n = stops.length;
	const within = new Map([...flows, own].map((g) => [g, stops.map(({ s }, k) => covers(g[0], s + wrap(stops[(k + 1) % n].s - s) / 2))]));
	const cost = (order: Way[][]) => {
		const mid = order.indexOf(own);
		let cross = 0, least = 0, most = 0;
		order.forEach((g, k) => {
			if (g !== own) for (const i of [g[0].from, g[0].to]) for (let j = seat(i).out ? k + 1 : 0; j < (seat(i).out ? order.length : k); j++) if (over.get(order[j])![i]) cross += g.length * order[j].length;
		});
		// and few, and about as many on one side of the ring's own strands as on the other
		for (let p = 0; p < n; p++) {
			let a = 0, b = 0;
			order.forEach((g, k) => within.get(g)![p] && (k < mid ? (a += g.length) : k > mid && (b += g.length)));
			[least, most] = [Math.max(least, a), Math.max(most, b)];
		}
		return cross + 7 * Math.max(most, least) + 2 * Math.abs(most - least);
	};
	// the order they lie in: from many beginnings, one goes to another place as long as that helps
	const next = seeded(3);
	let order: Way[][] = [], best = Infinity;
	for (let go = 0; go < 24; go++) {
		let here = [...flows, own].map((g) => [next(), g] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]), now = cost(here);
		for (let was = Infinity; now < was; ) {
			was = now;
			for (let i = 0; i < here.length; i++)
				for (let j = 0; j < here.length; j++) {
					if (i === j) continue;
					const other = [...here];
					other.splice(j, 0, ...other.splice(i, 1));
					const c = cost(other);
					if (c < now) [here, now] = [other, c];
				}
		}
		if (now < best) [order, best] = [here, now];
	}
	order.flat().forEach((w, k) => (w.rank = k));
	// between two doors: who passes, and how far from the middle each lies
	const parts = stops.map((_, k) => order.filter((g) => within.get(g)![k]).flat());
	// the ring's own strands keep to one line all the way round: the threads lie on both sides of them, close up
	const spine = parts.map((p) => p.indexOf(own[(RINGS - 1) >> 1])), most = Math.max(...parts.map((p, k) => p.length - 1 - spine[k])), least = Math.max(...spine), aside = ((least - most) / 2) * gap;
	// at a door they lie side by side: the nearest to the building turns in first, from either side
	const turn = stops.map(({ s, i }) => {
		const near = (w: Way) => (seat(i).out ? w.rank : -w.rank), mine = list.filter((w) => w.from === i || w.to === i);
		const before = mine.filter((w) => (w.from === i) !== w.clock).sort((a, b) => near(b) - near(a)), after = mine.filter((w) => (w.from === i) === w.clock).sort((a, b) => near(a) - near(b));
		const step = Math.min(gap * 1.12, (2 * room[i]) / Math.max(1, mine.length - 1)), all = [...before, ...after], place = (k: number) => s + (k - (mine.length - 1) / 2) * step;
		all.forEach((w, k) => (w[w.from === i ? 'first' : 'last'] = wrap(place(k))));
		// the others close up behind those that have left, and make room before those that come
		const wide = 60, [a, b] = [place(before.length - 1) - 6, place(before.length) + 6];
		return after.length === 0 ? [a, a + wide] : before.length === 0 ? [b - wide, b] : [s - wide / 2, s + wide / 2];
	});
	const along = (s: number, of: (part: number) => number): number => {
		const at = wrap(s);
		// the part it lies in, and the doors at both its ends
		let k = n - 1;
		for (let j = 0; j < n; j++) if (stops[j].s <= at) k = j;
		const here = of(k), back = of((k + n - 1) % n);
		// a thread that turns in just past the door is not in the part it lies in
		if (Number.isNaN(here)) return Number.isNaN(back) ? of((k + 1) % n) : back;
		for (const [j, other, late] of [[k, (k + n - 1) % n, false], [(k + 1) % n, (k + 1) % n, true]] as const) {
			const [a, b] = turn[j], d = wrap(at - a + whole / 2) - whole / 2, m = smooth(d / (b - a)), there = of(other);
			if (Number.isNaN(there)) continue;
			if (late ? m > 0 : m < 1) return late ? here + (there - here) * m : there + (here - there) * m;
		}
		return here;
	};
	return {
		ways: list,
		own,
		/** how many buildings are joined when a place on the ring first has a thread */
		from: (s: number) => Math.min(members.length, ...list.filter((w) => wrap(s - start(w) + 14) < long(w) + 28).map((w) => Math.max(w.from, w.to) + 1)),
		/** how far from the middle of the street a thread lies there */
		lane: (w: Way, s: number) => along(s, (k) => (parts[k].includes(w) ? (parts[k].indexOf(w) - spine[k]) * gap + aside : NaN)),
		length: long
	};
}

export const WIDE: Plan = {
	ring: { u0: 0, v0: 0, u1: 772, v1: 196, r: 40, half: 26 },
	seats: {
		homesA: { u: 62, v: -40, by: 'n', out: true },
		homesC: { u: 206, v: -40, by: 'n', out: true },
		homesB: { u: 338, v: -40, by: 'n', out: true },
		hospital: { u: 520, v: -40, by: 'n', out: true },
		hotel: { u: 676, v: -40, by: 'n', out: true },
		data: { u: 128, v: 132, by: 'n', out: false },
		rink: { u: 436, v: 130, by: 'n', out: false },
		pool: { u: 84, v: 318, by: 's', out: true },
		school: { u: 268, v: 320, by: 's', out: true },
		market: { u: 546, v: 318, by: 's', out: true },
		metro: { u: 856, v: 176, by: 'e', out: true }
	},
	wide: 922,
	from: -20,
	turn: 0.17,
	us: [-420, -300, -190, -90, 0, 236, 346, 540, 652, 772, 940, 1060, 1180],
	vs: [-560, -450, -345, -240, -135, 0, 196, 360, 460, 570],
	rails: { along: true, at: 856 },
	greens: [[240, 42, 328, 152]],
	river: [[560, 650], [600, 480], [690, 390], [830, 340], [1010, 326], [1300, 340]]
};
export const TALL: Plan = {
	ring: { u0: 14, v0: 0, u1: 462, v1: 374, r: 34, half: 24 },
	seats: {
		homesA: { u: 66, v: -36, by: 'n', out: true },
		homesB: { u: 240, v: -36, by: 'n', out: true },
		hotel: { u: 398, v: -36, by: 'n', out: true },
		data: { u: 124, v: 122, by: 'n', out: false },
		rink: { u: 334, v: 128, by: 'n', out: false },
		homesC: { u: 76, v: 338, by: 's', out: false },
		hospital: { u: 198, v: 338, by: 's', out: false },
		metro: { u: 350, v: 338, by: 's', out: false },
		pool: { u: 72, v: 494, by: 's', out: true },
		school: { u: 228, v: 494, by: 's', out: true },
		market: { u: 400, v: 494, by: 's', out: true }
	},
	wide: 502,
	from: -4,
	turn: 0.1,
	us: [-120, 14, 148, 318, 462, 590],
	vs: [-340, -240, -130, 0, 190, 374, 520, 640],
	rails: { along: false, at: 310, from: 350 },
	greens: [],
	river: []
};
