// The same 120 homes on one plot of a low neighbourhood, and what the wind makes of the way they are stacked. The reader
// takes them from one way to the next: they rise and fly to their new places, and the wind finds its way round them anew.
// As in the street (scene-gusts.ts) columns of dots stand on the ground, a dot for every per cent of the chance that a gust
// comes there on a windy day, and the threads are bits of the air in a turbulent flow that was computed eddy by eddy: a
// south wind, which goes away from the one who looks, strikes the homes in front, pours down them and rushes round their
// corners. With every way it is another place that is caught: its number stands over its column. Over the control the seven
// ways stand side by side, each with the column of that place.
import { flights, Winds } from './air-ways.js';
import { Columns, heat, high, legend, LEGEND, POINTED, type Room, tone } from './columns.js';
import { PLACES, TOLD, WAYS } from './homes-air.js';
import { Homes, HIGH as STOREY, WIDE, type Seat } from './homes.js';
import { PLOT, seats, type WayId } from './homes-ways.js';
import { QUANTUM, winds } from './homes-wind.js';
import { clamp, Glide, seeded, smooth } from './math.js';
import { Lines, Model, Motes, View } from './model.js';
import { type Label, type Numbers, Scene } from './scene.js';
import type { RGB } from './stipple.js';
import { built, fence, planted, stage, town, tree, type P2 } from './town.js';

const EDGE: RGB = [214, 226, 244];
/** the middle of the plot, m */
const MID = { x: PLOT.x + PLOT.wide / 2, y: PLOT.y + PLOT.deep / 2 };
const RAD = Math.PI / 180, TILT = 47 * RAD;
/** from where each way is looked at: which way on the map runs to the right. The place that is told lies open then: with the
 *  two long buildings only for one who looks along between them */
const LOOK = WAYS.map((id) => (id === 'slabs' ? -68 : -28) * RAD);
/** how large each is seen: these two lie away from the one who looks, and need more room */
const NEAR = WAYS.map((id) => (id === 'slabs' ? 0.88 : 1));
/** what of the ground has to be in the picture, m to the right of the plot's middle at either side; how far the homes and the
 *  street before them reach over it and under it, m of the picture */
const SPAN = 150, OVER = 59, UNDER = 36;
/** how far under the middle of the plot its nearest corner is in a picture of it alone, m of the picture; how high it is with
 *  the tower on it, and how wide */
const LOW = LOOK.map((turn) => (Math.sin(TILT) * (PLOT.wide * Math.abs(Math.sin(turn)) + PLOT.deep * Math.cos(turn))) / 2), HIGH = 84, BROAD = 98;
/** how many times as fast as it blows the wind is shown */
const PACE = 4.5;
/** where the wind goes, on the map */
const GOES = [0.352, 0.936] as const;
/** the windiest place in the yards of the homes that stand round two of them: its number is there beside that of the corner */
const COURTS = WAYS.indexOf('courts'), YARD = PLACES.reduce((best, [x, y, p], i) => (x > PLOT.x && x < PLOT.x + PLOT.wide && y > PLOT.y && y < PLOT.y + PLOT.deep && p[COURTS] > (PLACES[best]?.[2][COURTS] ?? 0) ? i : best), -1);
/** what is on its way when the homes are to stand another way, s: until the columns rise, and until the wind is there */
const RISE_AFTER = 1.25, WIND_AFTER = 1.5;
/** how high the columns are with each way, % */
const HIGHS = WAYS.map((_, v) => PLACES.map(([, , p]) => Math.max(0, p[v])));
/** the time at which a picture that does not move stands, s */
const STILL = 6;
/** the plot is empty, but for the homes */
const kept = town.filter(({ at: [x, y] }) => !(x > -29.5 && x < 26.5 && y > 4 && y < 51));
/** whether a way leaves a place on the ground free, and as much around it as said */
const free = (way: readonly Seat[], x: number, y: number, by: number) => !way.some(([a, b, z]) => !z && x > a - by && x < a + WIDE + by && y > b - by && y < b + WIDE + by);

export class Stacks extends Scene {
	readonly range = { min: 0, max: WAYS.length - 1, step: 1, start: 0, rest: WAYS.length - 1, time: 6, even: true, stops: WAYS.map((_, i) => [i, i ? 3.6 : 4.2]) as [number, number][], marks: [], middle: true };
	private readonly place = new Model();
	private readonly small: Model[] = [];
	private readonly homes = new Homes(seats[WAYS[0]], seeded(11));
	private readonly columns = new Columns(PLACES, HIGHS[0]);
	private air!: Winds<WayId>;
	/** a line of dashes round the plot: it is the same whatever way the homes are stacked */
	private readonly bounds = new Lines();
	private readonly street = new Motes();
	private readonly park = new Motes();
	private trees: { at: P2; size: number; seed: number; on: number; to: number }[] = [];
	private leaf = { px: 0.8, many: 60 };
	/** where the middle of the plot stands in the picture, px, and px for a metre */
	private stand = { x: 0, y: 0, g: 6 };
	/** where in the picture the name of the wind may stand, px */
	private edge: [number, number, number, number] = [0, 0, 1, 1];
	/** which way it is seen, and from how near */
	private readonly turn = new Glide(LOOK[0]);
	private readonly near = new Glide(NEAR[0]);
	/** how far the town is moved aside on a phone, for the place that is told to be in it, px, and how wide the picture is */
	private readonly aside = new Glide();
	private wide = 0;
	/** the place a mouse is over, or a finger has touched */
	private over = -1;
	private key: Label[] = [];
	private feet: { x: number; y: number }[] = [];
	private row0 = 0;
	/** how far up each of the small ones reaches, px */
	private tops: number[] = [];
	/** how wide a name under the control may be, px; 0: there is no room for them */
	private room = 0;
	private phone = false;
	/** what the number of the place that is told takes with the name of that place over it */
	private big: Room = { wide: 27, tall: 51, most: 54 };
	/** s since the homes were last told to stand another way */
	private since = 99;
	private t = STILL;
	private was = -1;

	lay(w: number, pad: number, small: boolean, tall: number) {
		const { ink, dots, place } = this, inner = w - 2 * pad, wide = !small && inner >= 1080, many = WAYS.length - 1;
		dots.clear();
		ink.clear();
		this.flock.clear();
		this.phone = small;
		const type = small ? 24 : clamp(w * 0.026, 22, 38);
		this.wide = w;
		this.above = wide ? 36 : 24;
		const left = wide ? clamp(inner * 0.27, 316, 400) : 0, side = small ? 0 : wide ? left + 50 : 246, step = (inner - side) / (many + (small ? 0.94 : 0.86)), half = step * 0.43;
		// the seven small ones over the control, and the line of their numbers
		const k0 = (small ? step * 0.92 : Math.min(step * 0.86, wide ? 116 : 96)) / BROAD, mini = HIGH * k0 + 6, line = small ? 17 : 18, under = line + 19;
		// the names of the ways stand under the control where their longest word has room; how far its line lies over what comes
		// under them, which is more where they take two lines
		const named = !small && step > 75, foot = named && step < 126 ? 54 : 36;
		// the part of the picture that is the town's, and how high all of it is
		const whole = wide ? Math.max(tall, 610) : 0, x0 = wide ? pad + left - 10 : 0, y0 = wide ? -36 : 34;
		const g = small ? w / 108 : wide ? Math.min((w - x0) / SPAN, (whole - foot - under - mini - 6 - y0) / (OVER + UNDER)) : Math.min(w / 128, 6);
		const y1 = wide ? whole - foot - under - mini - 6 : y0 + (OVER + UNDER) * g;
		this.stand = { x: (x0 + w) / 2, y: (y0 + y1) / 2 + ((OVER - UNDER) / 2) * g, g };
		this.big = { wide: 0.97 * type + 2.5, tall: small ? 51 : 66, most: Math.max(2.6 * type, 26 * g) };
		this.edge = [x0 + (wide ? 104 : 74), (wide ? 0 : y0) + 22, w - 74, y1 - (small ? 26 : 34)];
		place.reach = small ? [MID.x, MID.y, 46, 84] : [MID.x, MID.y, 66, 122];

		this.heading = null;
		this.row = null;
		// it fades away at its lower end and at its upper one, where it has no edge of its own
		place.veils = [[-400, y1 + (wide ? 4 : 0), w + 400, y1 + 4000, wide ? 70 : 40, 0], [-400, -4000, w + 400, -this.above, wide ? 60 : 80, 0]];
		const row0 = wide ? whole - foot - under : y1 + (small ? 70 : 22) + mini, rail = row0 + under;
		this.rail = { x: pad + side + half, w: many * step };
		let key: { x: number; y: number; w: number };
		if (wide) {
			// (the title is as large as lets its first sentence stand on one line)
			const at = { x: pad, y: -6, w: left, size: Math.round(left * 0.127), column: true }, room = rail - 42 - LEGEND.under - 34;
			while (at.size > 30 && this.measure(at) > room) at.size -= 2;
			this.heading = at;
			key = { x: pad, y: Math.max(at.y + this.measure(at) + 26, rail - 42 - LEGEND.under), w: left + 8 };
			place.veils.push([-400, -400, x0 - 10, y1 + 400, 130, 0]);
			this.knob = { x: pad, y: rail - 42, w: side + half + many * step, h: 78, side: side + half, type: 26 };
			this.height = whole;
		} else if (small) {
			this.knob = { x: pad, y: y1 + 24, w: inner, h: rail + 36 - y1 - 24, inset: half };
			key = { x: pad, y: rail + 36 + 26, w: inner };
			this.height = key.y + LEGEND.under;
		} else {
			this.knob = { x: pad, y: rail - 42, w: side + half + many * step, h: 78, side: side + half, type: 22 };
			key = { x: pad, y: rail + foot + (named ? 22 : 12), w: inner };
			this.height = key.y + LEGEND.beside;
		}
		this.key = legend(ink, dots, key, !wide && !small);

		this.feet = WAYS.map((_, i) => ({ x: this.rail.x + i * step, y: row0 - 5 }));
		this.row0 = row0;
		this.room = named ? step - 8 : 0;
		this.small.length = 0;
		WAYS.forEach((_, i) => this.small.push(this.mini(i, this.feet[i], k0)));
		this.tops = this.small.map(({ view }, i) => Math.min(...seats[WAYS[i]].flatMap(([x, y, z]) => [0, WIDE].flatMap((a) => [0, WIDE].map((b) => view.at(x + a, y + b, z + STOREY)[1])))));
		this.models = [place, ...this.small];
		this.build();
	}

	/** the town and its streets, the homes, the columns and the wind */
	private build() {
		const { place, homes, phone: small, stand: { g } } = this, next = seeded(4), near = kept.filter((h) => Math.hypot(h.at[0] - MID.x, h.at[1] - MID.y) < place.reach[3] + 12), { walls, lines, ways } = stage(near, small, [118, 186], next);
		homes.fine = small ? 0.5 : 1;
		homes.bright = 0.5;
		homes.walls.light = [104, 138, 186];
		homes.panes.light = [196, 212, 236];
		homes.again();

		this.bounds.clear();
		const { x: a, y: b, wide, deep } = PLOT;
		fence(this.bounds, [[a - 1, b - 1], [a + wide + 1, b - 1], [a + wide + 1, b + deep + 1], [a - 1, b + deep + 1]], EDGE, 0.42);

		// trees along the street, and on what the homes leave of their plot
		this.leaf = { px: small ? 0.62 : clamp(g * 0.13, 0.62, 0.86), many: small ? 24 : 44 };
		const off = (x: number, y: number, v?: number) => PLACES.every(([a, b, p]) => (v === undefined ? p.every((q) => q < 0) : p[v] < 0) || Math.hypot(a - x, b - y) > 4);
		this.street.clear();
		for (const [x, y] of planted(30, 290, small ? 13 : 11, 5.2, (x, y) => !built(x, y, 1.2, near) && off(x, y))) tree(this.street, x, y, 1.9 + 0.5 * next(), this.leaf.many, this.leaf.px, 0.7, next);
		const park: P2[] = [];
		for (let i = 0; i < 900 && park.length < 60; i++) {
			const x = PLOT.x + 2 + 86 * next(), y = PLOT.y + 2 + 36 * next();
			if (park.every(([a, b]) => Math.hypot(a - x, b - y) > 6.2)) park.push([x, y]);
		}
		this.trees = park.map((at) => ({ at, size: 1.8 + 0.8 * next(), seed: Math.floor(next() * 1e6), on: 0, to: 0 }));
		this.rooted = WAYS.map((id, v) => park.map(([x, y]) => free(seats[id], x, y, 3) && off(x, y, v)));

		const how = { share: small ? 0.7 : 1, pace: PACE, px: g, tail: small ? 1 : 1.1, width: small ? 1.1 : 1.2, swell: small ? 0.7 : 0.85 };
		this.air = new Winds((id) => flights(winds[id], QUANTUM, how));
		place.faces = [walls, homes.walls, homes.panes];
		place.lines = [lines, ways, this.bounds, homes.lines];
		place.motes = [this.street, this.park, this.columns.dots];
		this.was = -1;
		this.over = -1;
	}
	/** by way: which of the trees have room on the plot */
	private rooted: boolean[][] = [];
	private plant() {
		const { park, leaf } = this;
		park.clear();
		for (const t of this.trees) if (t.on > 0.02) tree(park, ...t.at, t.size * (0.5 + 0.5 * t.on), leaf.many, leaf.px, 0.7 * t.on, seeded(t.seed));
	}

	/** one of the ways, small, on its plot, with the column of the place that is told; `k`: px for a metre */
	private mini(v: number, at: { x: number; y: number }, k: number): Model {
		const m = new Model(), homes = new Homes(seats[WAYS[v]], seeded(11)), plot = new Lines(), column = new Lines(), [x, y, p] = PLACES[TOLD[v]], { x: a, y: b, wide, deep } = PLOT;
		Object.assign(m.view, { cx: MID.x, cy: MID.y, turn: LOOK[v], tilt: TILT, scale: k, x: at.x, y: at.y - LOW[v] * k });
		homes.fine = 0;
		homes.bright = 0.46;
		homes.draw();
		homes.walls.light = [84, 112, 152];
		plot.way([[a, b, 0], [a + wide, b, 0], [a + wide, b + deep, 0], [a, b + deep, 0]], EDGE, 0.3, 0.8, true);
		for (let q = 0; q < p[v]; q += 2) column.line([x, y, high(q)], [x, y, high(q + 2) + 0.7], heat(q + 1), 1, 2.4);
		m.faces = [homes.walls];
		m.lines = [homes.lines, plot, column];
		return m;
	}

	aim(v: number) {
		const first = this.was < 0, { columns } = this;
		v = this.v = Math.round(v);
		if (v !== this.was) {
			const goal = HIGHS[v], [x, y] = PLACES[TOLD[v]];
			this.homes.stand(seats[WAYS[v]]);
			this.since = first ? 99 : 0;
			// what falls does so at once; what rises waits until the homes are there, that by the place that is told first
			columns.to(goal, goal.map((p, i) => (p < columns.highs[i] ? 0 : RISE_AFTER + 0.008 * Math.hypot(PLACES[i][0] - x, PLACES[i][1] - y))));
			this.trees.forEach((t, i) => (t.to = this.rooted[v][i] ? 1 : 0));
			if (this.air.ask(WAYS[v])) this.place.threads = this.air.all;
			this.over = -1;
			this.was = v;
		}
		if (first) this.turned();
		this.small.forEach((m, i) => (m.lines[0].on = i === v ? 1.5 : 0.62));
	}
	/** how far the town has to be moved aside for the number of the place that is told to be in the picture, px */
	private get off() {
		if (!this.phone) return 0;
		const { place: { view }, stand: { x: mid } } = this, [x] = PLACES[TOLD[this.v]], c = Math.cos(LOOK[this.v]), s = Math.sin(LOOK[this.v]), at = mid + view.scale * ((x - MID.x) * c + (PLACES[TOLD[this.v]][1] - MID.y) * s);
		return Math.max(0, 62 - at) - Math.max(0, at - this.wide + 62);
	}
	private look() {
		const { stand, turn, near, aside } = this;
		Object.assign(this.place.view, { cx: MID.x, cy: MID.y, turn: turn.at, tilt: TILT, scale: stand.g * near.at, x: stand.x + aside.at, y: stand.y });
	}
	/** it is seen as this way of standing is to be seen, at once */
	private turned() {
		this.turn.put(LOOK[this.v]);
		this.near.put(NEAR[this.v]);
	}
	/** whether the number of the place that is told is there: not before the first of its dots are */
	private get told() {
		return this.since > RISE_AFTER && (this.columns.there || this.columns.highs[TOLD[this.v]] >= 1);
	}
	/** how the place is seen from now on */
	private get way(): View[] {
		const { place: { view }, v } = this;
		return [view, Object.assign(new View(), view, { turn: LOOK[v], scale: this.stand.g * NEAR[v] })];
	}

	live(dt: number, still: boolean, soon = dt) {
		const { columns, air, v, stand: { g }, phone } = this;
		this.t = this.still ? STILL : this.t + dt;
		this.place.clock = this.t;
		this.since = still ? 99 : this.since + soon;
		columns.live(soon, still, phone ? 1.05 : clamp(g * 0.27, 1.2, 1.7), TOLD[v], this.over, TILT);
		air.live(soon, still, WAYS[v], this.since > WIND_AFTER);
		let grown = still || !this.park.n;
		for (const t of this.trees) {
			const was = t.on;
			t.on = still ? t.to : t.to > t.on ? (this.since > 0.9 ? Math.min(1, t.on + soon / 0.8) : t.on) : Math.max(t.to, t.on - soon / 0.3);
			grown ||= t.on !== was;
		}
		if (grown) this.plant();
	}
	go(dt: number): boolean {
		const { v, columns } = this, fly = this.homes.go(dt), more = super.go(dt);
		this.homes.draw();
		const turns = [this.turn.go(LOOK[v], dt, 0.0005), this.near.go(NEAR[v], dt, 0.0005), this.aside.go(this.off, dt, 0.2)].some(Boolean);
		this.look();
		const rises = columns.follow(this.way, TOLD[v], this.big, this.told ? dt : undefined);
		return more || fly || this.since < 3 || turns || rises || !columns.there || !this.air.there(WAYS[v]);
	}
	arrive() {
		super.arrive();
		this.homes.arrive(this.still);
		this.homes.draw();
		this.turned();
		this.look();
		this.aside.put(this.off);
		this.look();
		this.columns.follow(this.way, TOLD[this.v], this.big);
	}

	labels(): Label[] {
		// the names of the ways stand under the control where there is room for them
		const { feet, row0, v, room } = this;
		return [
			...this.key,
			...WAYS.flatMap((id, i): Label[] => {
				const p = PLACES[TOLD[i]][2][i], x = feet[i].x;
				return [{ key: `p${i}`, x, y: row0, text: '', says: `${p}%`, at: 'middle', kind: room ? 'name' : 'mark', tone: tone(p) }, ...(room ? [{ key: `n${i}`, x, y: row0 + 51, text: `${id}N`, at: 'middle', w: room, kind: 'mark', tone: i === v ? undefined : 'quiet' } as Label] : [])];
			})
		];
	}
	/** the number over the column of the place that is told, and that place's name; the number of the one a mouse is over */
	along(): Label[] {
		const { place: { view }, columns, v, over, phone } = this, k = TOLD[v], out: Label[] = [];
		if (this.told) {
			const [x, y] = columns.told(view), up = phone ? 36 : 48;
			out.push({ key: 'here', x, y: y - up, text: '', says: columns.says(k), at: 'middle', kind: 'big', tone: tone(columns.highs[k]), clear: true }, { key: 'where', x, y: y - up - (phone ? 18 : 21), text: `${WAYS[v]}W`, at: 'middle', kind: 'mark', clear: true });
		}
		if (over >= 0 && over !== k) {
			const [x, y] = columns.free(view, over, POINTED);
			out.push({ key: 'over', x, y: y - POINTED.up, text: '', says: columns.says(over), at: 'middle', kind: 'name', clear: true });
		}
		if (v === COURTS && over !== YARD && columns.there) {
			const [x, y] = columns.free(view, YARD, POINTED);
			out.push({ key: 'yard', x, y: y - POINTED.up, text: '', says: columns.says(YARD), at: 'middle', kind: 'name', clear: true });
		}
		// the name of the wind stands where it comes in: from the middle of the picture against it as far as the edge. (It does not
		// run along there while the view turns: it is gone, and comes out again as that is nearly done)
		const [x0, y0, x1, y1] = this.edge, [x, y] = view.at(0, 0), [a, b] = view.at(-GOES[0], -GOES[1]), far = Math.min((x1 - x0) / Math.abs(a - x), (y1 - y0) / Math.abs(b - y)) / 2;
		out.push({ key: 'from', x: (x0 + x1) / 2 + (a - x) * far, y: (y0 + y1) / 2 + (b - y) * far - 9, text: 'from', at: 'middle', kind: 'mark', clear: true, on: smooth(1.1 - this.turn.far(LOOK[v]) / 0.025) });
		return out;
	}
	hit(x: number, y: number) {
		const { feet, row0, tops } = this, i = feet.findIndex((f) => Math.abs(f.x - x) < (feet[1].x - feet[0].x) / 2);
		return i >= 0 && y < row0 + 20 && y > tops[i] - 3 ? i : undefined;
	}
	point(at: readonly [number, number] | null) {
		// (while the homes fly and the columns follow them there is nothing to tell yet)
		const i = at && this.columns.there ? this.columns.under(this.place, ...at, this.phone ? 20 : 13) : -1;
		if (i === this.over) return false;
		this.over = i;
		return true;
	}
	numbers(): Numbers {
		const v = Math.round(this.v);
		return { v, chance: PLACES[TOLD[v]][2][v] };
	}
}
