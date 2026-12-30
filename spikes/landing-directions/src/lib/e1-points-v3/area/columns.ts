// Columns of dots that stand on the ground of a town, a dot for every per cent of the chance that a gust comes there, the
// higher the redder; and the lines that say what those dots and the colours of the wind are.
import { speeds } from './air-ways.js';
import { AMBER } from './build.js';
import type { Ink } from './ink.js';
import { clamp, mix, smooth } from './math.js';
import { Motes, type Model, type View } from './model.js';
import type { Label } from './scene.js';
import type { RGB, Stipple } from './stipple.js';

/** how high a row of a column is, m: two dots, 2 % */
const ROW = 1.24;
/** how long a column takes to its new height, s */
const RISE = 1.1;
const LOW: RGB = [156, 184, 222], HOT: RGB = [255, 104, 78];
/** the colour of what is so high, in %: the higher the redder */
export const heat = (p: number): RGB => {
	const [a, b, k] = p < 38 ? [LOW, AMBER, smooth((p - 10) / 28)] : [AMBER, HOT, smooth((p - 38) / 20)];
	return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
};
/** the tone of a number that says how high one is */
export const tone = (p: number): Label['tone'] => (p > 50 ? 'red' : p > 24 ? 'warm' : undefined);
/** how high one is, in m over the ground */
export const high = (p: number) => 0.7 + ROW * Math.max(0, Math.ceil(p / 2) - 1);
/** What a number over a column takes, px: so much to either side of it, and so far up over the top it stands on; `most`: how far it
 *  goes up at most to stand over others */
export type Room = { readonly wide: number; readonly tall: number; readonly most: number };
/** what the small one over the column that is pointed at takes: it stands `up` over that */
export const POINTED: Room & { readonly up: number } = { wide: 18, tall: 25, most: 60, up: 28 };
/** how long one that comes to stand in its way takes to lift it, s */
const LIFTS = 0.36;

export class Columns {
	readonly dots = new Motes();
	/** how high each is now, % */
	readonly highs: number[];
	private from: number[];
	private goal: readonly number[];
	/** how many s each waits before it sets off, and how long ago they were told to, s */
	private wait: readonly number[] = [];
	private since = 1e3;
	private last = 0;
	/** what they look like now */
	private drawn = '';
	/** the one whose number is told, what that takes, and how far each of the others holds it up over its own top, 0…1 */
	private one = -1;
	private room: Room = { wide: 0, tall: 0, most: 0 };
	private readonly holds: number[];
	/** `at`: where each stands, m */
	constructor(
		private readonly at: readonly (readonly [x: number, y: number, ...rest: unknown[]])[],
		highs: readonly number[]
	) {
		this.highs = [...highs];
		this.from = [...highs];
		this.goal = highs;
		this.holds = highs.map(() => 0);
	}
	/** they are to be so high; `wait`: after so many s each */
	to(goal: readonly number[], wait: readonly number[]) {
		this.from = [...this.highs];
		this.goal = goal;
		this.wait = wait;
		this.last = Math.max(...wait) + RISE;
		this.since = 0;
	}
	/** whether all of them are as high as they are to be */
	get there() {
		return this.since >= this.last;
	}
	/** `dt` s on, or there at once; `r`: how large a dot is, px; the one that is told and the one that is pointed at stand out */
	live(dt: number, still: boolean, r: number, told: number, over: number, tilt: number) {
		const { highs, from, goal, wait, dots } = this, going = !this.there, look = `${r} ${told} ${over}`;
		if (!going && look === this.drawn) return;
		if (going) {
			this.since = still ? 1e3 : this.since + dt;
			goal.forEach((p, i) => (highs[i] = mix(from[i], p, smooth((this.since - wait[i]) / RISE))));
		}
		this.drawn = look;
		dots.clear();
		highs.forEach((h, i) => {
			const [x, y] = this.at[i], n = Math.round(h), lit = i === told || i === over;
			for (let j = 0; j < n; j++) dots.mote(x, y, 0.7 + ROW * (j >> 1), lit ? r * 1.16 : r, heat(j + 0.5), lit ? 1 : 0.78, (j % 2 ? 0.5 : -0.5) * ROW * Math.cos(tilt), 0);
		});
	}
	/** how high it is, as it is said */
	says(i: number) {
		return `${Math.round(this.highs[i]) || '<1'}%`;
	}
	/** the top of one of them in the picture, px, where they are so high */
	private top(view: View, i: number, highs: readonly number[] = this.highs): [x: number, y: number] {
		const [x, y] = this.at[i], [u, v] = view.at(x, y, high(highs[i]));
		return [u, v];
	}
	/** those whose dots are where a number over one of them would stand, so that it has to go over their tops */
	private amid(view: View, i: number, { wide, tall, most }: Room, highs: readonly number[] = this.highs): number[] {
		const [x, y] = this.top(view, i, highs), out: number[] = [];
		let up = y;
		// (one after the other, that with the lowest top first: over it the number may come to where the next is)
		for (const { j, v, foot } of this.at
			.map(([a, b], j) => ({ j, u: this.top(view, j, highs)[0], v: this.top(view, j, highs)[1], foot: view.at(a, b)[1] }))
			.filter(({ j, u, v }) => j !== i && highs[j] > 2 && Math.abs(u - x) < wide && v < y && v > y - most)
			.sort((p, q) => q.v - p.v))
			if (foot > up - tall) {
				out.push(j);
				up = v;
			}
		return out;
	}
	/** where a number over one of them stands, px */
	free(view: View, i: number, room: Room): [x: number, y: number] {
		const [x, y] = this.top(view, i);
		return [x, Math.min(y, ...this.amid(view, i, room).map((j) => this.top(view, j)[1]))];
	}
	/** The number over the one that is told. It rides on the highest top of those that are in its way, or will be before all of
	 *  them are as high as they are to be and the place is seen as it is to be. Whichever comes to be one of them lifts it by
	 *  and by, before it is there. `way`: how the place is seen now and from now on; `dt`: so many s on (none: it is where it has
	 *  to be at once); whether it still has some way to go */
	follow(way: readonly View[], i: number, room: Room, dt?: number): boolean {
		const { holds } = this, [view] = way, now = dt === undefined || i !== this.one, amid = new Set(this.amid(view, i, room));
		[this.one, this.room] = [i, room];
		// where it stands (which at once is over those that are in its way already)
		const [x] = this.top(view, i), [, at] = now ? this.free(view, i, room) : this.told(view);
		for (const j of way.flatMap((view) => [this.highs, this.goal].flatMap((highs) => this.amid(view, i, room, highs)))) {
			// (one right behind it whose lowest dot is still over it is not in its way yet)
			const [u, foot] = view.at(this.at[j][0], this.at[j][1]);
			if (foot > at - room.tall || Math.abs(u - x) > room.wide) amid.add(j);
		}
		holds.forEach((is, j) => {
			const to = amid.has(j) ? 1 : 0;
			// (one that is no higher than the number stands anyway makes no difference to it)
			holds[j] = now || (to && this.top(view, j)[1] >= at) ? to : clamp(is + clamp(to - is, -dt! / LIFTS, dt! / LIFTS));
		});
		return holds.some((is, j) => is !== (amid.has(j) ? 1 : 0));
	}
	/** where that number stands, px */
	told(view: View): [x: number, y: number] {
		const [x, y] = this.top(view, this.one);
		return [x, y - Math.max(0, ...this.holds.map((is, j) => (is ? smooth(is) * Math.min(this.room.most, y - this.top(view, j)[1]) : 0)))];
	}
	/** whether what of it is at that height of the picture, px, can be seen: the town has not faded away there, and no building
	 *  is in the way */
	private seen(place: Model, i: number, py: number) {
		const { view } = place, [a, b] = this.at[i], [u, v] = view.at(a, b), up = Math.max(0, v - py) / (view.scale * Math.cos(view.tilt));
		return place.shows(u, py, [a, b]) > 0.3 && !place.faces.some((f) => f.hides(view, a, b, up));
	}
	/** The one that is there in the picture, `near` px about it (none: −1): one that has dots, and whose dots can be seen at
	 *  the height that is pointed at. `is`: whether one counts without that */
	under(place: Model, x: number, y: number, near: number, is: (i: number) => boolean = () => false) {
		const { view } = place;
		let best = -1;
		this.at.forEach(([a, b], i) => {
			const [u, v] = view.at(a, b), top = this.top(view, i)[1], d = Math.abs(u - x) + Math.max(0, top - 10 - y, y - v - 12);
			if (d < near && (is(i) || (this.highs[i] >= 0.5 && this.seen(place, i, clamp(y, top, v))))) [best, near] = [i, d];
		});
		return best;
	}
}

/** how much of the picture `legend` takes from its `y` down, px, with what has to stay free under it: where the one is under the
 *  other, and where they are side by side */
export const LEGEND = { under: 90, beside: 60 };
/** what a dot of a column is and what the colours of the wind say, in a place of the picture: one under the other, or side by side */
export function legend(ink: Ink, dots: Stipple, { x, y, w }: { x: number; y: number; w: number }, beside: boolean): Label[] {
	for (let i = 0; i < 6; i++) dots.put(x + 3 + 5 * (i % 2), y + 9 - 5 * Math.floor(i / 2), 1.5, LOW, 0.9, 0.5, 5);
	const long = Math.min(beside ? w / 2 : w - 8, 342);
	return [{ key: 'dot', x: x + 24, y: y - 5, w: beside ? w / 2 - 30 : w - 24, text: 'dot', kind: 'mark' }, ...(beside ? speeds(ink, x + w - long, y + 4, long) : speeds(ink, x, y + 34, long))];
}
