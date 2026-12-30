// The same 120 homes, stacked in one way after another. Each is a box of 10 × 10 m, a storey high, with a balcony to the
// south and windows to the west, and the lights that are on in it go with it. When they are to stand another way those
// that are not in their place already rise one after another, the topmost first, and fly to the new one, which fills from
// the ground up.
import { clamp, mix, smooth } from './math.js';
import { Faces, Lines } from './model.js';
import type { RGB } from './stipple.js';

/** the lower corner of a home, towards the west and the south, m */
export type Seat = readonly [x: number, y: number, z: number];
export const WIDE = 10, HIGH = 3;
const EDGE: RGB = [214, 226, 244];
/** how long a home flies, and how long after the first the last one sets off, s */
const FLIGHT = 1, AFTER = 0.85;

type Home = {
	/** where it is, where it has set off from, and where it goes */
	at: [number, number, number];
	from: [number, number, number];
	to: Seat;
	/** how far it is on its way: −… while it waits, 1 there */
	k: number;
	high: number;
	/** the light in each of its windows, and how much its walls catch */
	lit: number[];
	tone: number;
};
const cell = (x: number, y: number, z: number) => Math.round(x * 4) + 4096 * (Math.round(y * 4) + 4096 * Math.round(z));

/** Who goes where, in the order they set off. Whoever is bound for one of the places keeps it; of the others the topmost
 * goes to the lowest that is free, and of those of one height to the nearest. */
function bound(homes: readonly { at: Seat; to: Seat }[], seats: readonly Seat[]) {
	const want = new Map(seats.map((s) => [cell(...s), s])), move: number[] = [], goes = new Map<number, Seat>();
	homes.forEach(({ to }, i) => {
		if (!want.delete(cell(...to))) move.push(i);
	});
	const free = [...want.values()].sort((a, b) => a[2] - b[2]);
	for (const i of move.sort((a, b) => homes[b].at[2] - homes[a].at[2])) {
		const { at } = homes[i], far = (s: Seat) => Math.hypot(s[0] - at[0], s[1] - at[1]);
		let best = 0;
		for (let j = 1; j < free.length && free[j][2] === free[0][2]; j++) if (far(free[j]) < far(free[best])) best = j;
		goes.set(i, free.splice(best, 1)[0]);
	}
	return goes;
}

export class Homes {
	readonly walls = new Faces();
	readonly panes = new Faces();
	readonly lines = new Lines();
	/** how strong their lines are */
	bright = 0.5;
	/** how much is drawn on them: 0 only their edges, 1 all of it */
	fine = 1;
	private readonly all: Home[] = [];
	private stale = true;
	/** the places they are to have */
	private seats: readonly Seat[];
	constructor(
		private readonly first: readonly Seat[],
		next: () => number
	) {
		this.walls.light = [70, 96, 134];
		this.panes.light = [176, 194, 222];
		this.seats = first;
		for (const s of first) this.all.push({ at: [...s], from: [...s], to: s, k: 1, high: 0, lit: Array.from({ length: 4 }, (_, i) => (next() < (i < 2 ? 0.42 : 0.28) ? 0.3 + 0.4 * next() : 0)), tone: next() });
	}
	/** they are to stand there */
	stand(seats: readonly Seat[]) {
		this.seats = seats;
		const goes = bound(this.all, seats);
		if (!goes.size) return;
		let i = 0;
		for (const [n, to] of goes) {
			const h = this.all[n];
			h.from = [...h.at];
			h.to = to;
			h.k = (-AFTER * i++) / goes.size / FLIGHT;
			h.high = Math.max(h.at[2], to[2]) + 5 + 0.16 * Math.hypot(to[0] - h.at[0], to[1] - h.at[1]);
		}
		this.stale = true;
	}
	/** whether any of them is still on its way */
	go(dt: number) {
		let on = false;
		for (const h of this.all) {
			if (h.k >= 1) continue;
			on = this.stale = true;
			h.k = Math.min(1, h.k + dt / FLIGHT);
			const k = clamp(h.k), e = smooth(k);
			for (const i of [0, 1]) h.at[i] = mix(h.from[i], h.to[i], e);
			// up, across, and down
			h.at[2] = k < 0.5 ? mix(h.from[2], h.high, smooth(k * 2)) : mix(h.high, h.to[2], smooth(k * 2 - 1));
			if (k >= 1) h.at = [...h.to];
		}
		return on;
	}
	/** They are there at once. `anew`: each where it would have gone from its first place: whoever wants no movement finds
	 *  one picture for one place of the control, whichever way led there */
	arrive(anew: boolean) {
		const { first } = this, goes = anew && bound(first.map((s) => ({ at: s, to: s })), this.seats);
		this.all.forEach((h, i) => {
			if (goes) h.to = goes.get(i) ?? first[i];
			h.at = [...h.to];
			h.k = 1;
		});
		this.stale = true;
	}
	/** they are to be drawn anew, whether they have moved or not */
	again() {
		this.stale = true;
	}
	/** draws them where they are, if that has changed */
	draw() {
		if (!this.stale) return;
		this.stale = false;
		const { walls, panes, lines, bright: A, fine } = this, W = WIDE, H = HIGH;
		walls.clear();
		panes.clear();
		lines.clear();
		const has = new Set(this.all.filter((h) => h.k >= 1).map((h) => cell(...h.at)));
		for (const h of this.all) {
			const [x, y, z] = h.at, rests = h.k >= 1, by = (dx: number, dy: number, dz: number) => rests && has.has(cell(x + dx, y + dy, z + dz));
			const west = by(-W, 0, 0), east = by(W, 0, 0), south = by(0, -W, 0), north = by(0, W, 0), over = by(0, 0, H), t = 0.05 * h.tone;
			/** a window of its south wall, or of its west one */
			const pane = (u: number, w: number, z0: number, z1: number, i: number, side: boolean) => {
				const p = [[u, z0], [u + w, z0], [u + w, z1], [u, z1]].map(([a, b]) => (side ? [x - 0.02, y + a, z + b] : [x + a, y - 0.02, z + b]));
				if (h.lit[i]) panes.face(p, h.lit[i]);
				if (fine > 0.3) lines.way(p, EDGE, A * 0.26 * fine, 0.8, true);
			};
			if (!south) {
				walls.face([[x, y, z], [x + W, y, z], [x + W, y, z + H], [x, y, z + H]], 0.16 + t);
				pane(1, 3.6, 0.3, 2.4, 1, false);
				pane(5.6, 3.4, 0.3, 2.4, 0, false);
				// the floor of the balcony, and its rail
				if (fine > 0.6) {
					lines.line([x, y - 0.9, z], [x + W, y - 0.9, z], EDGE, A * 0.26, 0.8);
					lines.line([x, y - 0.9, z + 1.05], [x + W, y - 0.9, z + 1.05], EDGE, A * 0.32, 0.8);
				}
				lines.line([x, y, z + H], [x + W, y, z + H], EDGE, over ? A * 0.45 : A * 1.6, over ? 1 : 1.2);
				lines.line([x + W, y, z], [x + W, y, z + H], EDGE, east ? A * 0.4 : A * 1.5, east ? 0.8 : 1.2);
				if (!rests || !z) lines.line([x, y, z], [x + W, y, z], EDGE, rests ? A * 0.6 : A * 1.2);
			}
			if (!west) {
				walls.face([[x, y, z], [x, y + W, z], [x, y + W, z + H], [x, y, z + H]], 0.09 + t);
				pane(2, 1.6, 0.9, 2.3, 2, true);
				pane(6.4, 1.6, 0.9, 2.3, 3, true);
				lines.line([x, y, z + H], [x, y + W, z + H], EDGE, over ? A * 0.38 : A * 1.6, over ? 1 : 1.2);
				lines.line([x, y, z], [x, y, z + H], EDGE, south ? A * 0.32 : A * 1.6, south ? 0.8 : 1.2);
				if (!north) lines.line([x, y + W, z], [x, y + W, z + H], EDGE, A * 1.5, 1.2);
				if (!rests || !z) lines.line([x, y, z], [x, y + W, z], EDGE, rests ? A * 0.5 : A * 1.2);
			}
			if (!over) {
				walls.face([[x, y, z + H], [x + W, y, z + H], [x + W, y + W, z + H], [x, y + W, z + H]], 0.27 + t * 0.6);
				// its edges, and what lies in a flat roof: the joints between one home and the next
				lines.line([x + W, y, z + H], [x + W, y + W, z + H], EDGE, east ? A * 0.2 : A * 1.4, east ? 0.8 : 1.1);
				lines.line([x, y + W, z + H], [x + W, y + W, z + H], EDGE, north ? A * 0.2 : A * 1.4, north ? 0.8 : 1.1);
			}
			// a wall towards the north or the east is not seen, but hides what is behind it while the home flies
			if (!rests) walls.face([[x + W, y, z], [x + W, y + W, z], [x + W, y + W, z + H], [x + W, y, z + H]], 0.05);
		}
	}
}
