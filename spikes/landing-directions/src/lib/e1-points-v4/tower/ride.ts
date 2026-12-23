// Where on the building the reader is. The years of a kind of publication stand one under another, a band of storeys
// each. While the list is read the wall passes slowly, and from one year to the next it goes a band down. The next
// kind starts again at its latest year: a ride up. At the end of the page the building comes down to its own ground.

/** storeys from one year to the next */
export const BAND = 26;
/** a ride between two kinds is this long (storeys), however many years lie between */
const RIDE = 46;
/** from the last year to where it is written once more, over the ground floor … */
const DOWN = 58;
/** … and from the middle of that to the line the building stands on */
export const FOOT = 10;

export type Stop = { kind: string; year: number; i: number; top: number; end: number };

/** The place in the list that a line of the page is at: the year, and how far on its way to the next (-0.5…0.5). */
export const placeAt = (stops: Stop[], line: number): { stop: Stop; on: number } | null => {
	if (!stops.length) return null;
	let n = 0;
	while (n + 1 < stops.length && stops[n + 1].top <= line) n++;
	const s = stops[n], high = Math.max(1, s.end - s.top), u = Math.min(1, Math.max(0, (line - s.top) / high));
	// inside a year the wall hardly moves; near its ends it goes on to the next one, which is up when its heading in
	// the list comes to rest (56px on)
	const SLOW = 0.055, side = (t: Stop | undefined, most: number) => (t && t.kind === s.kind ? Math.min(most, 0.45 * Math.min(high, t.end - t.top)) : 0);
	const before = side(stops[n - 1], 60), after = side(stops[n + 1], 110);
	const soft = (x: number) => x * x * (3 - 2 * x);
	let on = (u - 0.5) * 2 * SLOW;
	const a = line - s.top, b = s.end - line;
	if (before && a < before) on = -0.5 + soft(0.5 + Math.max(0, a) / before / 2) * 2 * (0.5 - SLOW) - (0.5 - SLOW) + (on + SLOW);
	else if (after && b < after) on = 0.5 - (soft(0.5 + Math.max(0, b) / after / 2) * 2 * (0.5 - SLOW) - (0.5 - SLOW)) + (on - SLOW);
	return { stop: s, on };
};

export class Ride {
	/** the storey at the reading line, and its speed (storeys a second) */
	pos = 0;
	vel = 0;
	/** the storey of the latest year of the kind being read */
	base = 0;
	years: number[] = [];
	/** the line the building stands on */
	ground = Infinity;
	/** the year being read: its number in `years`; and whether the building is down on its ground */
	i = 0;
	low = false;
	private key = '';
	private order = 0;
	private last = false;
	private to = 0;

	/** the storey where the last year is written once more, over the ground floor */
	get foot() {
		return this.base + (this.years.length - 1) * BAND + DOWN;
	}

	/**
	 * What the reader is at now. `key` names the list (its kind and what was chosen), `order` where it stands among
	 * the kinds, `end` how far the page has come to its foot (0…1), `under` how many storeys are in sight under the
	 * reading line; `at`: a year looked at before going there.
	 */
	aim(key: string, order: number, last: boolean, years: number[], i: number, on: number, end: number, under: number, at: number | null, first: boolean) {
		const down = last ? end : 0, len = (years.length - 1) * BAND + DOWN;
		const rel = at !== null ? at * BAND : (i + on) * BAND * (1 - down) + len * down;
		if (first) {
			this.base = 0;
			this.ground = last ? len + FOOT : Infinity;
		} else if (key !== this.key) {
			const seen = this.pos + under + 2 > this.ground;
			// the latest year of the next list lies up the building; the way back leads down it. Where the ground is in
			// sight, or would be, there is only the other way
			let up = order > this.order || seen || key.split('/')[0] === this.key.split('/')[0];
			if (last && Math.round(this.pos - RIDE - rel) + len + FOOT < this.pos + under + 4) up = false;
			this.base = Math.round(this.pos + (up ? -RIDE : RIDE) - rel);
			if (last) this.ground = this.base + len + FOOT;
			else if (!seen) this.ground = Infinity;
		} else if (!last && this.ground !== Infinity && this.pos + under + 2 < this.ground) this.ground = Infinity;
		this.key = key;
		this.order = order;
		this.last = last;
		this.years = years;
		this.i = at ?? i;
		this.low = at === null && down > 0.3;
		this.to = this.base + rel;
		if (first) this.pos = this.to;
	}

	/** Moves on by `dt` s, as a lift does: off gently, fast between, gently in. Answers how many storeys have passed. */
	go(dt: number, calm: boolean): number {
		const was = this.pos;
		if (calm) {
			this.pos = this.to;
			this.vel = 0;
			return 0;
		}
		const T = 0.17, w = 2 / T, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
		const off = Math.min(90, Math.max(-90, this.pos - this.to)), aim = this.pos - off;
		const t = (this.vel + w * off) * dt;
		this.vel = (this.vel - w * t) * k;
		this.pos = aim + (off + t) * k;
		if (Math.abs(this.pos - this.to) < 0.002 && Math.abs(this.vel) < 0.02) {
			this.pos = this.to;
			this.vel = 0;
		}
		return Math.abs(this.pos - was);
	}

	/** The year is close enough to the reading line to be written in full light. */
	get there() {
		return Math.abs(this.pos - (this.low ? this.foot : this.base + this.i * BAND)) < 15;
	}
}
