// An old neighbourhood, all of it seen at once, to which three buildings have come: a tower and two long ones. At eighty
// places in it columns of dots stand on the ground, a dot for every per cent of the chance that a gust comes there on a windy
// day: where the new buildings bring the wind down to the street they are high, and red at their top. The reader walks past
// nine of them; the view turns after them, and a building that comes to stand before them is glass until they are past it. The
// threads are bits of the air in a turbulent flow that was computed eddy by eddy, each light where its
// bit is at the time: the wind comes over the roofs from the north-west, is caught by the new buildings and rushes down
// round their corners. They can be taken away again: they sink into the ground, and the wind and the columns with them.
import { flights, Winds } from './air-ways.js';
import { AMBER } from './build.js';
import { Columns, legend, LEGEND, POINTED, type Room, tone } from './columns.js';
import { BLOWS, PLACES, WALK } from './gusts-air.js';
import { after, before, QUANTUM } from './gusts-wind.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { Faces, Lines, Model, Motes, View } from './model.js';
import { type Label, type Numbers, Scene } from './scene.js';
import type { RGB } from './stipple.js';
import { along as on, built, fence, length, planted, stage, town, tree, type P2 } from './town.js';
import { block, type Box } from './town-block.js';
import { walker } from './walker.js';

type State = 'after' | 'before';
const STATES = ['after', 'before'] as const;
const WIND = { after, before };
const MANY = WALK.length;
const TOWER: Box = [-69.8, 8.1, -49.8, 38.1, 60], LONG: readonly Box[] = [[40, -35, 52, -8, 18], [65, -35, 77, -8, 18]];
const LOTS: readonly P2[][] = [[[-73.5, 5.6], [-45, 6.4], [-46, 41.4], [-74.5, 41]], [[36.5, -37.5], [80.5, -37.5], [80.5, -5.6], [36.5, -5.6]]];
/** which way on the map runs to the right, and how steeply all of it is seen: so the tower and the long buildings stand side
 *  by side, and the wind comes from behind the tower, across and towards the one who looks */
const TURN = (-28 * Math.PI) / 180, TILT = (47 * Math.PI) / 180;
/** the same while the walker is by the long buildings: then it is seen in between these */
const TURNED = (-10 * Math.PI) / 180;
/** the old block that is as high as half the tower: its middle, its corner farthest from the one who looks, and how high it is, m */
const OLD = { x: -8, y: 41, far: [3, 46.5, 30] } as const;
/** the corner of the tower's roof farthest from the one who looks, and how far down it has to be for its name to have room over
 *  it, px: beside the title, and where the two states stand over the picture */
const TOP = [-49.8, 38.1, 60] as const, ROOF = [14, 66] as const;
/** what of the ground has to be in the picture, m to the right of its middle at either side */
const SPAN = 178;
/** where the wind goes, on the map */
const GOES = [0.413, -0.911] as const;
/** how many times as fast as it blows it is shown */
const PACE = 4.5;
/** the way from one place to the next, round what stands there */
const VIA: Record<number, P2[]> = { 0: [[-46, 0.4], [-40.8, 5.4]], 2: [[-28.6, 4.4], [-25.4, 1.9]], 5: [[34.6, -2]], 6: [[38.6, -5], [46, -4], [57.6, -5.4]], 7: [[59, -36.5]] };
const WAY: P2[] = [], REACHED: number[] = [];
WALK.forEach((p, i) => {
	WAY.push([PLACES[p][0], PLACES[p][1]]);
	REACHED.push(length(WAY));
	WAY.push(...(VIA[i] ?? []));
});
/** the place between the long buildings */
const GAP = 7;
/** which way runs to the right when the walker is so far along the way, m: the view turns as they come, and back once they are out
 *  from between them */
const turned = (s: number) => mix(TURN, TURNED, smooth((s - REACHED[GAP - 3]) / (REACHED[GAP - 1] - REACHED[GAP - 3])) - smooth((s - REACHED[GAP]) / (REACHED[GAP + 1] - REACHED[GAP])));
/** how much larger than life the walker is, and the footprints with them; how far to the left of the way they go as it is
 *  seen, m, for the column of a place to stand beside them */
const LIFE = 3.8, ASIDE = 2.3;
/** where on the ground the walker is when they are so far along the way */
const stands = (s: number): P2 => {
	const { at: [x, y] } = on(WAY, s), turn = turned(s);
	return [x - ASIDE * Math.cos(turn), y - ASIDE * Math.sin(turn)];
};
/** by new building: from where to where along the way it stands before the walker for the one who looks, m (nowhere: null) */
const BEHIND = [TOWER, ...LONG].map(([x0, y0, x1, y1, h]): [number, number] | null => {
	const hid: number[] = [], [S, C] = [Math.sin(TILT), Math.cos(TILT)];
	for (let s = 0; s <= length(WAY); s += 0.5) {
		const [a, b] = stands(s), turn = turned(s), u = Math.sin(turn), v = -Math.cos(turn);
		// from their feet, their middle and their head, at either side, a line runs to the one who looks: whether it goes through
		// the building. (They are drawn upright, and a little nearer than they stand: so high and so far back that is in the town)
		const is = [0.1, 0.95, 1.85].some((m) =>
			[-0.35, 0.35].some((side) => {
				const up = m * LIFE, near = 0.7 + 0.6 * up, back = up * S - near * C, x = a - side * LIFE * v - back * u, y = b + side * LIFE * u - back * v;
				const along = [(x0 - x) / u, (x1 - x) / u], over = [(y0 - y) / v, (y1 - y) / v], from = Math.max(0, Math.min(...along), Math.min(...over)), to = Math.min(Math.max(...along), Math.max(...over));
				return from < to && up * C + near * S + (from * S) / C < h + 1;
			})
		);
		if (is) hid.push(s);
	}
	return hid.length ? [hid[0], hid[hid.length - 1]] : null;
});
/** how strong the lines of a building are where it is glass, and how long it takes to become so, and to be whole again, s */
const GLASS = 0.6, CLEARS = 0.28, CLOSES = 0.45;
/** how fast the walker goes at most, m/s */
const FAST = 36;
/** the footprints along the way, left and right in turn: how far along it each is, where it is and which way it points */
const PRINTS = (() => {
	const out: { s: number; at: P2; to: P2 }[] = [], all = length(WAY);
	for (let i = 0, s = 0.8; s < all; i++, s += 2.1) {
		const { at: [x, y], to: [u, v] } = on(WAY, s), side = i % 2 ? 0.5 : -0.5;
		out.push({ s, at: [x - v * side, y + u * side], to: [u, v] });
	}
	return out;
})();
const SILVER: RGB = [206, 222, 246];
/** how high the columns are in each state, % */
const HIGHS = { after: PLACES.map((p) => p[3]), before: PLACES.map((p) => p[2]) };
/** those by the new buildings change first: how many s after the state has */
const WAIT = PLACES.map(([x, y]) => 0.5 + 0.012 * Math.min(Math.hypot(x + 45, y - 23), Math.hypot(x - 58, y + 20)));
/** by state and place of the walk: how fast the wind is there as the flow goes on, m/s */
const blown = Object.fromEntries(STATES.map((s) => [s, BLOWS[s].map((row) => Array.from(row, (c) => (c.charCodeAt(0) - 48) / 4))])) as Record<State, number[][]>;
/** the time at which a picture that does not move stands, s */
const STILL = 6;
/** where the names of the two lots stand in them, m: each has two places */
const EMPTY: readonly (readonly P2[])[] = [[[-60, 23], [-58.5, 32]], [[49, -29], [58, -13]]];
/** how long a name takes to come out, s, and how much less than nothing of it is there at first: it waits a little */
const OUT = 0.3, GONE = -0.4;

export class Gusts extends Scene {
	override readonly picks = STATES;
	readonly range = { min: 0, max: MANY - 1, step: 1, start: 1, rest: 1, time: 7, even: true, stops: [[1, 3.2, 1], [1, 5, 0], [GAP, 4], [1, 0.4]] as [number, number, number?][], marks: [1, 4, GAP], middle: true };
	private readonly place = new Model();
	private readonly man = new Motes();
	private readonly leaves = new Motes();
	private readonly columns = new Columns(PLACES, HIGHS.after);
	private readonly lots = new Lines();
	private readonly prints = new Lines();
	/** how many of the footprints are behind the walker */
	private trod = -1;
	/** the parts of the three buildings, which rise from the ground and sink into it, and how high each is, m */
	private news: { high: number; walls: Faces; panes: Faces; lines: Lines }[] = [];
	/** how much of each of them is there, 0…1: it is glass while the walker is behind it */
	private readonly whole = BEHIND.map(() => 1);
	private air!: Winds<State>;
	/** the place a mouse is over, or a finger has touched */
	private over = -1;
	private stand = { x: 0, y: 0, g: 5.6, fixed: true };
	/** Where the name of the wind stands: where it comes into the picture, px. Beside the title that is to the left of the tower;
	 *  where the tower's own name comes up to it, it is to the right of that, `over` so far down (none: it stays where it is).
	 *  Before the tower is there it goes there as well: whoever changes from the one state to the other sees it at one place. A
	 *  phone has no room for it that stays free */
	private from: { x: number; y: number; over: number | null } | null = null;
	private key: Label[] = [];
	private small = false;
	/** how large the walker's number is set, px, and what it takes */
	private type = 24;
	private room: Room = { wide: 27, tall: 30, most: 54 };
	/** how far along the way the walker is, and goes; how fast, m/s; how far on in the steps; which way they face */
	private s = 0;
	private to = 0;
	private speed = 0;
	private step = 0;
	private side = 1;
	private eye: [number, number] = [0, 0];
	/** The names of the tower, of the long buildings, of the two lots and of the wind. Each has two places (0, 1), and is at the
	 *  other where the walker's number or another name has the first. It does not go from the one to the other, for it would run
	 *  through what stands there: it is gone at once, and comes out again there (`on`: GONE … 1) */
	private readonly names = Array.from({ length: 5 }, () => ({ at: 0, on: 1 }));
	/** how much of the three buildings stands over the ground, 0…1 */
	private up = 1;
	/** how hard it blows on the walker, and how hard on whoever is there now */
	private blow = 0;
	private gust = 0;
	/** they are to be drawn anew */
	private anew = false;
	private t = STILL;
	private px = 0.8;
	private was: State | '' = '';
	private get state(): State {
		return STATES[this.pick];
	}

	lay(w: number, pad: number, small: boolean, tall: number) {
		const { ink, dots, place } = this, inner = w - 2 * pad, wide = !small && inner >= 1080;
		dots.clear();
		ink.clear();
		this.flock.clear();
		this.small = small;
		this.type = small ? 24 : clamp(w * 0.026, 22, 38);
		this.above = wide ? 36 : 24;
		const whole = Math.max(tall, 540), left = wide ? clamp(inner * 0.27, 316, 400) : 0, rail = whole - 38;
		// the part of the picture that is the town's
		const x0 = wide ? pad + left - 10 : 0, x1 = w, y0 = wide ? -36 : 34, y1 = wide ? rail - 34 : small ? 420 : y0 + clamp(w * 0.56, 420, 560);
		const g = small ? 3.9 : Math.min((x1 - x0) / SPAN, (y1 - y0) / 88), high = (z: number) => z * g * Math.cos(TILT), deep = (d: number) => d * g * Math.sin(TILT);
		// (the tower's top and what lies before the long buildings are as far from its edges)
		this.stand = { x: (x0 + x1) / 2 - (wide ? 8 : 0), y: (y0 + y1) / 2 + (high(60) + deep(12) - deep(22)) / 2, g, fixed: !small };
		this.room = { wide: 0.97 * this.type + 2.5, tall: (small ? 34 : 44) - 0.19 * this.type, most: Math.max(2.6 * this.type, 18 * g) };
		this.from = small ? null : wide ? { x: x0 + 88, y: 14, over: -14 } : { x: w * 0.64, y: y0 - 6, over: null };
		place.reach = small ? [0, 0, 48, 78] : [-2, 2, 76, 128];

		this.heading = null;
		// it fades away at its lower end and at its upper one, where it has no edge of its own
		place.veils = [[-400, y1 + (wide ? 6 : 0), w + 400, y1 + 4000, wide ? 90 : 50, 0], [-400, -4000, w + 400, -this.above, wide ? 70 : 100, 0]];
		let key: { x: number; y: number; w: number };
		if (wide) {
			const at = { x: pad, y: -6, w: left, size: Math.round(clamp(inner * 0.036, 36, 56)), column: true }, room = rail - 42 - 44 - 12 - LEGEND.under - 6;
			while (at.size > 30 && this.measure(at) > room) at.size -= 2;
			this.heading = at;
			const low = at.y + this.measure(at);
			this.row = { x: pad, y: low + 12, w: left + 20 };
			key = { x: pad, y: Math.max(low + 72, rail - 42 - LEGEND.under), w: left + 8 };
			place.veils.push([-400, -400, x0 - 10, y1 + 400, 130, 0]);
			this.knob = { x: pad, y: rail - 42, w: inner, h: 78, side: left + 50, type: Math.round(clamp(left / 13.5, 23, 26)) };
			this.rail = { x: pad + left + 50, w: inner - left - 50 };
			this.height = whole;
		} else {
			this.row = { x: pad, y: small ? -8 : -2, w: inner };
			key = { x: pad, y: y1 + 14, w: inner };
			this.knob = null;
			this.rail = { x: pad, w: inner };
			this.height = key.y + (small ? LEGEND.under : LEGEND.beside);
		}
		this.key = legend(ink, dots, key, !wide && !small);

		this.build(small);
		this.models = [place];
		this.was = '';
		this.over = -1;
	}

	/** the town, the three buildings, what stands on the ground, and the wind */
	private build(small: boolean) {
		const { place, lots, stand: { g } } = this, next = seeded(4), near = town.filter((h) => Math.hypot(h.at[0] + 2, h.at[1] - 2) < 136), { walls, lines, ways } = stage(near, small, [64, 118, 186, 214], next);

		this.news = [TOWER, ...LONG].map((b) => {
			const n = { high: b[4] + 2.6, walls: new Faces(), panes: new Faces(), lines: new Lines() };
			n.walls.light = [104, 138, 186];
			n.panes.light = [196, 212, 236];
			block(n.walls, n.panes, n.lines, b, 0.56, small ? 0.5 : 1, next, true);
			return n;
		});
		// the lots as they were: a fence of dashes
		lots.clear();
		for (const p of LOTS) fence(lots, p, SILVER, 0.5);
		this.px = small ? 0.62 : clamp(g * 0.13, 0.62, 0.86);
		this.leaves.clear();
		const free = (x: number, y: number) => !built(x, y, 1.2, near) && PLACES.every(([a, b]) => Math.hypot(a - x, b - y) > 4) && !LONG.some(([x0, y0, x1, y1]) => x > x0 - 2 && x < x1 + 2 && y > y0 - 2 && y < y1 + 2);
		for (const [x, y] of planted(30, 290, small ? 13 : 11, 5.2, free)) tree(this.leaves, x, y, 1.9 + 0.5 * next(), small ? 26 : 44, this.px, 0.7, next);
		this.man.life = LIFE;
		this.trod = -1;
		place.faces = [walls, ...this.news.flatMap((n) => [n.walls, n.panes])];
		place.lines = [lines, ways, lots, this.prints, ...this.news.map((n) => n.lines)];
		place.motes = [this.leaves, this.columns.dots, this.man];
		const how = { share: small ? 0.65 : 1, pace: PACE, px: g, tail: small ? 1 : 1.1, width: small ? 1.1 : 1.2, swell: small ? 0.7 : 0.85 };
		this.air = new Winds((s) => flights(WIND[s], QUANTUM, how));
		this.blowing();
	}
	private blowing() {
		if (this.air.ask(this.state)) this.place.threads = this.air.all;
	}

	aim(v: number) {
		const { state } = this, k = Math.round(v), first = !this.was;
		this.v = v;
		// (the view may turn on the way there, and what a mouse was over is no longer under it)
		if (this.to !== REACHED[k]) this.over = -1;
		this.to = REACHED[k] ?? 0;
		if (this.was !== state) {
			this.columns.to(HIGHS[state], WAIT);
			this.was = state;
			this.blowing();
		}
		if (first) {
			this.s = this.to;
			this.up = state === 'after' ? 1 : 0;
			this.air.live(0, true, state, true);
		}
		this.anew = true;
	}

	private look() {
		const { place: { view, reach }, stand, eye, small } = this;
		Object.assign(view, { cx: stand.fixed ? -1 : eye[0], cy: stand.fixed ? 1 : eye[1], turn: turned(this.s), tilt: TILT, scale: stand.g, x: stand.x, y: stand.y });
		this.raise();
		// (it is moved down where the top of the tower and its name would not be in it, or not under the row of the two states;
		// before the tower is there as well, for both states to be seen from the same place)
		view.y += clamp(ROOF[this.heading ? 0 : 1] - view.at(...TOP)[1], 0, 60);
		if (small) [reach[0], reach[1]] = view.ground(stand.x, view.y - 40);
	}
	/** how the town is seen from now on, until the walker is where they go */
	private get way(): View[] {
		const { place: { view }, s, to } = this;
		return s === to ? [view] : [0, 1, 2, 3, 4].map((i) => Object.assign(new View(), view, { turn: turned(mix(s, to, i / 4)) }));
	}
	/** the three buildings: how far out of the ground they stand, and which of them is glass */
	private raise() {
		const up = smooth(this.up), there = up > 0.001 ? 1 : 0;
		this.news.forEach(({ high, walls, panes, lines }, i) => {
			const all = smooth(this.whole[i]);
			for (const p of [walls, panes, lines]) Object.assign(p, { drop: (1 - up) * high, on: there });
			walls.solid = panes.solid = all;
			lines.on = there * mix(GLASS, 1, all);
		});
	}
	/** whether the walker is behind one of the three, or will be before it has become glass */
	private behind(i: number) {
		const { s, to, speed } = this, at = BEHIND[i], ahead = s + Math.sign(to - s) * Math.min(Math.abs(to - s), Math.max(6, Math.abs(speed) * CLEARS * 1.1));
		return !!at && Math.max(s, ahead) > at[0] - 0.5 && Math.min(s, ahead) < at[1] + 0.5;
	}
	/** what is in the middle of a phone's picture: the walker; as they come to the long buildings, what is a little to their
	 *  right, for both of these to be in it */
	private ahead([x, y]: P2): P2 {
		const come = (k: number) => smooth((this.s - REACHED[k - 1]) / (REACHED[k] - REACHED[k - 1])), m = 10 * (come(GAP - 2) - come(GAP)), turn = turned(this.s);
		return [x + m * Math.cos(turn), y + m * Math.sin(turn)];
	}
	/** which of its places each name has now, and whether what it names is there: a building once it stands, a lot once it is
	 *  empty */
	private get named(): [at: number, there: boolean][] {
		const { from, place: { view } } = this, at = Math.round(this.v), stands = this.up > 0.9, empty = this.up < 0.1;
		return [[0, stands], [at === GAP - 1 || (this.stand.g < 5.4 && at === GAP - 2) ? 1 : 0, stands], [at ? 0 : 1, empty], [at === MANY - 1 ? 1 : 0, empty], [from && from.over !== null && view.at(...TOP)[1] - 24 < from.y + 22 ? 1 : 0, !!from]];
	}
	/** the names go to their places, `dt` s on, or at once */
	private tell(dt: number, still: boolean) {
		this.named.forEach(([at, there], i) => {
			const n = this.names[i];
			if (n.at !== at || !there) [n.at, n.on] = [at, GONE];
			if (there) n.on = still ? 1 : Math.min(1, n.on + dt / OUT);
		});
	}
	/** the footprints: those behind the walker are lit */
	private tread() {
		const { prints, small } = this, n = PRINTS.findIndex((p) => p.s > this.s), behind = n < 0 ? PRINTS.length : n;
		if (behind === this.trod) return;
		this.trod = behind;
		prints.clear();
		PRINTS.forEach(({ at: [x, y], to: [u, v] }, i) => prints.line([x - 0.42 * u, y - 0.42 * v, 0], [x + 0.42 * u, y + 0.42 * v, 0], i < behind ? AMBER : SILVER, i < behind ? 0.8 : 0.42, small ? 1.5 : 2));
	}
	private person() {
		const { place: { view }, man } = this, [a, b] = stands(this.s), [x, y] = GOES, c = Math.cos(view.turn), s = Math.sin(view.turn);
		walker(man, a, b, { side: this.side, step: this.step, going: clamp(Math.abs(this.speed) / 7), wind: [x * c + y * s, (y * c - x * s) * Math.sin(view.tilt)], blow: this.blow, t: this.t, px: this.px });
	}
	live(dt: number, still: boolean, soon = dt) {
		const { place, state, lots } = this, k = Math.round(this.v), want = state === 'after' ? 1 : 0;
		this.t = this.still ? STILL : this.t + dt;
		place.clock = this.t;
		this.up = still ? want : clamp(this.up + clamp(want - this.up, -soon / 1.5, soon / 1.5));
		lots.on = 1 - smooth(this.up);
		this.columns.live(soon, still, this.small ? 1.05 : clamp(this.stand.g * 0.27, 1.2, 1.7), WALK[k], this.over, TILT);
		// the wind changes when the buildings have risen, or have sunk
		this.air.live(soon, still, state, Math.abs(this.up - want) < 0.55);
		// how hard it blows on the walker just now: as fast as the air is there in the flow, which begins anew when that of the
		// threads does
		const row = blown[state][k], long = WIND[state].loop / BLOWS.step, at = ((this.t * PACE) / BLOWS.step) % long, i = Math.min(Math.floor(at), row.length - 1);
		this.gust = mix(row[i], row[i + 1] ?? row[0], (at - i) / (i + 1 < row.length ? 1 : long - i)) / 11;
		const off = this.gust - this.blow;
		this.blow = still || Math.abs(off) < 0.004 ? this.gust : this.blow + off * (1 - Math.exp(-soon * 7));
		this.leaves.sway = 0.03 + 0.05 * this.blow;
		// (in a picture that has been stopped, too, they bend until they stand as that wind has them)
		this.anew ||= !!dt || !!off;
		this.tread();
	}

	go(dt: number): boolean {
		const more = super.go(dt), off = this.to - this.s, eye = this.eye, walks = !!off || !!this.speed;
		// they walk off and slow down before they get there
		const want = clamp(off * 3.2, -FAST, FAST);
		this.speed += (want - this.speed) * (1 - Math.exp(-dt * 9));
		if (Math.abs(off) < 0.05 && Math.abs(this.speed) < 0.4) {
			this.s = this.to;
			this.speed = 0;
		} else this.s = clamp(this.s + this.speed * dt, 0, REACHED[MANY - 1]);
		const { at, to } = on(WAY, this.s), { view } = this.place, right = (to[0] * Math.cos(view.turn) + to[1] * Math.sin(view.turn)) * Math.sign(this.speed);
		if (Math.abs(this.speed) > 2 && Math.abs(right) > 0.15) this.side = Math.sign(right);
		this.step += Math.min(11, Math.abs(this.speed) * 1.1) * dt;
		const k = 1 - Math.exp(-dt * 4.5), [x, y] = this.ahead(at);
		eye[0] += (x - eye[0]) * k;
		eye[1] += (y - eye[1]) * k;
		const far = Math.hypot(x - eye[0], y - eye[1]);
		this.whole.forEach((v, i) => (this.whole[i] = clamp(v + (this.behind(i) ? -dt / CLEARS : dt / CLOSES))));
		this.look();
		this.tell(dt, false);
		const rises = this.columns.follow(this.way, WALK[Math.round(this.v)], this.room, dt);
		if (walks || this.anew) this.person();
		this.anew = false;
		// one that has been stopped goes on until the buildings and the columns are there, and the wind with them
		return more || rises || !!this.speed || far > 0.02 || this.blow !== this.gust || this.up !== (this.state === 'after' ? 1 : 0) || this.whole.some((v) => v < 1) || !this.columns.there || !this.air.there(this.state) || this.named.some(([, there], i) => there && this.names[i].on < 1);
	}
	arrive() {
		super.arrive();
		this.s = this.to;
		this.speed = 0;
		this.eye = [...this.ahead(on(WAY, this.s).at)];
		this.whole.fill(1);
		this.look();
		this.tell(0, true);
		this.columns.follow(this.way, WALK[Math.round(this.v)], this.room);
		this.tread();
		this.person();
	}

	labels(): Label[] {
		return this.key;
	}
	/** how much of a word is there: it makes way for the walker who passes behind it. The word is so wide to either side of its
	 *  middle, and its letters reach from there down to there, px */
	private open(x: number, half: number, top: number, low: number) {
		const { view } = this.place, [u, v] = view.at(...stands(this.s)), tall = view.scale * LIFE;
		return smooth((Math.max(Math.abs(u - x) - half - 0.32 * tall, top - v, v - 1.75 * tall - low) + 6) / 8);
	}
	/** the number over the column at the walker's place, and at that a mouse is over; what the new buildings are, or the lots */
	along(): Label[] {
		const { place: { view }, small, columns, type } = this, k = WALK[Math.round(this.v)], out: Label[] = [];
		// (over the head of the walker too, as they come there, where the column is lower than that)
		const [x, y] = columns.told(view), tall = 1.75 * LIFE * view.scale, [m, foot] = view.at(...on(WAY, this.s).at), there = view.at(PLACES[k][0], PLACES[k][1])[1] - tall;
		const top = mix(y, Math.min(y, there), smooth(1.5 - Math.hypot(m - x, foot - tall - there) / 60)) - (small ? 34 : 44), says = columns.says(k);
		out.push({ key: 'here', x, y: top, text: '', says, at: 'middle', kind: 'big', tone: tone(columns.highs[k]), clear: true, on: this.open(x, (says.length > 2 ? 0.95 : 0.64) * type, top + 0.19 * type, top + 0.91 * type) });
		if (this.over >= 0 && this.over !== k) {
			const [u, v] = columns.free(view, this.over, POINTED);
			out.push({ key: 'over', x: u, y: v - POINTED.up, text: '', says: columns.says(this.over), at: 'middle', kind: 'name', clear: true });
		}
		out.push({ key: 'oldN', x: view.at(OLD.x, OLD.y)[0], y: view.at(...OLD.far)[1] - 24, text: 'oldN', at: 'middle', kind: 'mark', clear: true });
		const [tower, long, lot0, lot1, wind] = this.names, name = { kind: 'mark', clear: true } as const, { from } = this;
		if (tower.on > 0) out.push({ ...name, key: 'towerN', x: view.at(-59.8, 38, 60)[0], y: view.at(...TOP)[1] - 24, text: 'towerN', at: 'middle', on: smooth(tower.on) });
		// (what the long ones are stands over the first of them; where the walker's number is there or near, over the second)
		if (long.on > 0) out.push({ ...name, key: 'longN', x: view.at(59.1, -21.7)[0] + (long.at ? 18 : -16), y: view.at(long.at ? 77 : 52, -8, 18)[1] - 24, text: 'longN', at: long.at ? 'start' : 'end', on: smooth(long.on) });
		if (from && wind.on > 0) out.push({ ...name, key: 'from', text: 'from', on: smooth(wind.on), ...(wind.at ? { x: view.at(...TOP)[0] + 28, y: from.over!, at: 'start' } : { x: from.x, y: from.y, at: 'middle' }) });
		[lot0, lot1].forEach(({ at, on }, i) => {
			const [a, b] = view.at(...EMPTY[i][at]);
			if (on > 0) out.push({ ...name, key: `lot${i}`, x: a, y: b - 18, text: `lot${i}`, w: 130, at: 'middle', on: smooth(on) * this.open(a, 62, b - 16, b + 18) });
		});
		return small ? out.filter((l) => l.x > 30 && l.x < 2 * this.stand.x - 30 && l.y > ROOF[1] - 28) : out;
	}
	/** the place whose column is there in the picture */
	private under(x: number, y: number) {
		return this.columns.under(this.place, x, y, this.small ? 20 : 13, (i) => WALK.some((k) => k === i));
	}
	hit(x: number, y: number) {
		const i = WALK.indexOf(this.under(x, y) as (typeof WALK)[number]);
		return i < 0 ? undefined : i;
	}
	point(at: readonly [number, number] | null) {
		const i = at ? this.under(...at) : -1;
		if (i === this.over) return false;
		this.over = i;
		return true;
	}
	numbers(): Numbers {
		const k = Math.round(this.v), [, , then, now] = PLACES[WALK[k]];
		return { at: k, before: this.pick, then, now };
	}
}
