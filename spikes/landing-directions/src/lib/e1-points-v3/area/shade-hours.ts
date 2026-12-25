// What a day in the street feels like, from six in the morning to eight in the evening: without trees, and with the
// trees at the age they are set to. Between the two lies what their shade takes off, in fine dots; over them the range
// in which the heat is very hard on whoever walks in it. A light goes along both at the hour that is running in the street.
import { AMBER, GLOW, RED } from './build.js';
import type { Label } from './scene.js';
import type { Field, Ink, Stroke } from './ink.js';
import { mix, smooth } from './math.js';
import { oclock } from './say.js';
import { DANGER, DAWN, DUSK, feels, OLD, STRAIN } from './shade.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const LINE: RGB = [150, 162, 178], PALE: RGB = [206, 222, 244], GREY: RGB = [148, 160, 178], HOT = tint(RED, [255, 150, 110], 0.35), MILD = tint(AMBER, RED, 0.25);
/** °C at its foot */
const LOW = 26;
const HOURS = DUSK - DAWN;

type Dot = { i: number; h: number; t: number };

export class Hours {
	x = 0;
	y = 0;
	w = 0;
	h = 0;
	/** how wide it is with the names of its bounds, which go on after the day has ended; `w` is the day's part of it */
	private all = 0;
	/** °C at its top: high enough for a line of words over the hottest hour, where they do not stand over the whole */
	private high = 47;
	private small = false;
	private s!: Stipple;
	private now: Dot[] = [];
	private off: Dot[] = [];
	private hand!: Stroke;
	private tick!: Stroke;
	private ends: number[] = [];
	private band!: Field;
	private v = 0;
	/** the age asked for, which the words go to at once */
	private to = 0;
	private at = 15;
	private readonly px = (h: number) => this.x + (this.w * (h - DAWN)) / HOURS;
	private readonly py = (t: number) => this.y + (this.h * (this.high - t)) / (this.high - LOW);
	lay(s: Stipple, ink: Ink, x: number, y: number, all: number, h: number, small: boolean) {
		// from six in the evening on the day is under the lower bound, and the name of that begins there
		const w = Math.min(all, (all - (small ? 112 : 212)) / (1 - 2.05 / HOURS)), high = small ? 43 : 47;
		Object.assign(this, { s, x, y, all, w, h, small, high });
		const { px, py } = this;
		// where the heat is very hard
		this.band = ink.field(2, RED, 0.02, 0.24);
		this.band.to(0, x, y, py(DANGER));
		this.band.to(1, x + all, y, py(DANGER));
		this.band.ton = 1;
		ink.rule([[x, py(DANGER)], [x + all, py(DANGER)]], RED, 0.6, 1);
		ink.rule([[x, py(STRAIN)], [x + all, py(STRAIN)]], LINE, 0.3, 1);
		ink.rule([[x, y + h], [x + w, y + h]], LINE, 0.42, 1);
		for (let k = DAWN; k <= DUSK; k++) ink.rule([[px(k), y + h], [px(k), y + h + (k % 3 ? 3 : 5)]], LINE, 0.42, 1);
		// what the shade takes off: a fixed field of dots, of which those between the two lines show
		this.off = [];
		const step = small ? 4.4 : 5;
		for (let row = 1; row * step < h; row++)
			for (let q = x + (row % 2 ? step / 2 : 0); q <= x + w; q += step) {
				const at = DAWN + ((q - x) / w) * HOURS, t = high - ((row * step) / h) * (high - LOW);
				if (t < feels(null, at) - 0.15 && t > feels(OLD, at)) this.off.push({ i: s.put(q, y + row * step, 0.95, tint(MILD, HOT, smooth((t - DANGER + 2) / 3)), 0, 0.5, 8), h: at, t });
			}
		const line = (gap: number, r: number, each: (h: number, q: number) => void) => {
			// evenly along the line rather than along the day
			let long = gap;
			for (let k = 0, was = 0; k <= 2 * w; k++) {
				const at = DAWN + (k / (2 * w)) * HOURS, yy = py(feels(null, at));
				if (k) long += Math.hypot(0.5, yy - was);
				was = yy;
				if (long < gap) continue;
				long -= gap;
				each(at, r);
			}
		};
		line(small ? 5 : 6, 0.9, (at, r) => s.put(px(at), py(feels(null, at)), r, feels(null, at) > DANGER ? tint(GREY, RED, 0.5) : GREY, 0.85));
		this.now = [];
		line(small ? 3.7 : 4.2, small ? 1.1 : 1.3, (at, r) => this.now.push({ i: s.put(px(at), py(feels(null, at)), r, PALE, 1, 0.5, 60), h: at, t: 0 }));
		this.hand = ink.stroke(2, GLOW, 1.2);
		this.tick = ink.stroke(2, GLOW, 1);
		this.ends = [s.put(x, y, 13, GLOW, 0, 0.5, 60), s.put(x, y, 2.2, GREY, 0, 0.5, 60), s.put(x, y, 2.9, GLOW, 0, 0.5, 60)];
	}
	aim(v: number) {
		this.to = v;
	}
	/** the age of the trees */
	grow(y: number) {
		const { s, py } = this;
		this.v = y;
		for (const d of this.now) {
			const t = feels(y, d.h);
			s.ty[d.i] = py(t);
			const c = tint(PALE, HOT, smooth((t - DANGER + 0.7) / 1.1));
			s.ink(d.i, c, 1);
		}
		for (const d of this.off) s.ta[d.i] = 0.62 * smooth((d.t - feels(y, d.h)) / 0.7 - 0.3);
	}
	/** the light at the hour that is running; it goes out where the day begins and ends */
	run(h: number) {
		const { s, hand, tick, ends, px, py, y, v } = this, x = px(h), a = py(feels(null, h)), b = py(feels(v, h)), on = smooth((h - DAWN) / 0.5) * smooth((DUSK - h) / 0.5);
		this.at = h;
		const put = (l: Stroke, y0: number, y1: number, how: number) => {
			l.x.fill(x);
			l.tx.fill(x);
			l.y[0] = l.ty[0] = y0;
			l.y[1] = l.ty[1] = y1;
			l.on = l.ton = how;
		};
		put(hand, a, b, 0.75 * on);
		put(tick, y + this.h - 3, y + this.h + 6, 0.9 * on);
		s.set(ends[0], x, b, 0.4 * on);
		s.set(ends[1], x, a, on);
		s.set(ends[2], x, b, on);
	}
	labels(): Label[] {
		const { x, y, w, all, small, px, py, to } = this, mark = { kind: 'mark' as const };
		// its name hangs under the line of now, on this side or the other of the line of strain
		const over = py(DANGER), half = (62 * HOURS) / w, low = Math.max(py(feels(to, 12.2 - half)), py(feels(to, 12.2)), py(feels(to, 12.2 + half))) + 7, under = low + 20 > py(STRAIN) ? py(STRAIN) + 5 : low;
		const both: Label[] = [
			{ key: 'strain', x: x + all, y: py(STRAIN) - (small ? 38 : 21), text: 'strain', w: small ? 112 : undefined, at: 'end', tone: 'quiet', ...mark },
			{ key: 'with', x: px(12.2), y: under, text: 'with', at: 'middle', ...mark }
		];
		return small
			? [
					{ key: 'danger', x, y: y - 42, text: 'danger', tone: 'red', ...mark },
					{ key: 'long', x, y: y - 22, text: 'long', ...mark },
					{ key: 'over', x: x + all, y: over - 19, text: 'over', at: 'end', tone: 'red', ...mark },
					{ key: 'bare', x, y: over + 3, text: 'bare', w: 52, tone: 'quiet', ...mark },
					...both
				]
			: [
					{ key: 'danger', x: x + 8, y: y + 2, text: 'danger', tone: 'red', ...mark },
					{ key: 'long', x: x + all - 8, y: y + 2, text: 'long', at: 'end', ...mark },
					{ key: 'bare', x: px(8.35), y: py(37.4), text: 'bare', at: 'end', tone: 'quiet', ...mark },
					...both
				];
	}
	/** the hours along its foot: the one that is running takes the place of those near it */
	along(): Label[] {
		const { px, y, h, small, at } = this, to = y + h + 8, apart = (k: number) => (small ? (k === DAWN ? 4.4 : 2.6) : 1.6), now = Math.round(at);
		const all: Label[] = (small ? [DAWN, 12, DUSK] : [6, 9, 12, 15, 18]).filter((k) => Math.abs(k - at) > apart(k)).map((k) => ({ key: `h${k}`, x: px(k), y: to, text: `h${k}`, kind: 'mark', at: k === DAWN && this.x < 60 ? 'start' : 'middle', tone: 'quiet' }));
		return at < DAWN + 0.15 || at > DUSK - 0.15 ? all : [...all, { key: 'now', x: px(at), y: to, text: `h${now}`, kind: 'mark', at: 'middle' }];
	}
}
/** the words for its hours */
export const hourWords = Object.fromEntries(Array.from({ length: HOURS + 1 }, (_, i) => [`h${DAWN + i}`, DAWN + i === 12 ? { en: 'noon', ko: '정오' } : oclock(DAWN + i)]));
