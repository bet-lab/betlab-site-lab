// The same morning five times, side by side over the control, one for each way of airing the room: from nine to twelve,
// how much of the air has been breathed out before. All have one scale and one line, the limit for classrooms: over it
// a curve is red, under it pale. The breaks are faint bars behind it. A light runs along the one that is set.
import type { Label } from './scene.js';
import { AIRINGS, FROM, morning, shareOf, TILL } from './breath.js';
import type { Field, Ink, Stroke } from './ink.js';
import { clamp, mix } from './math.js';
import type { RGB, Stipple } from './stipple.js';

export const MORNINGS = AIRINGS.map(morning);
/** the share of breath at 1,000 parts of carbon dioxide in a million, which the air of classrooms is to stay under */
export const LIMIT = shareOf(1000);
/** the light of what is within the limit */
export const GOOD: RGB = [196, 214, 240];
const LINE: RGB = [150, 162, 178], OLD: RGB = [246, 108, 80], LIGHT: RGB = [255, 244, 222];
const TOP = 0.106, DIM = 0.46, EVERY = 2, N = ((TILL - FROM) * 60) / EVERY + 1;

export class Mornings {
	private s!: Stipple;
	private all: { x: number; over: Stroke; under: Stroke; body: Field; rests: Field[]; foot: Stroke }[] = [];
	private hair!: Stroke;
	private spot = 0;
	private halo = 0;
	private y = 0;
	private h = 0;
	w = 0;
	private gap = 0;
	private v = 0;
	private small = false;
	/** `x`: the middle of the first; `gap`: from one to the next; `y`: their ground */
	lay(s: Stipple, ink: Ink, x: number, gap: number, w: number, y: number, h: number, from: number, small: boolean) {
		Object.assign(this, { s, y, h, w, gap, small });
		const end = x + (MORNINGS.length - 1) * gap + w / 2, limit = this.at(LIMIT);
		const good = ink.field(2, GOOD, 0.05, 0.1);
		good.to(0, from, limit, y);
		good.to(1, end, limit, y);
		good.on = good.ton = 0;
		this.all = MORNINGS.map(({ share }, i) => {
			const x0 = x + i * gap - w / 2, px = (k: number) => x0 + (w * k) / (N - 1), height = (k: number) => this.at(share[k * EVERY]);
			const rests = [1, 2, 3].map((l) => {
				const f = ink.field(2, LINE, 0.03, 0.2), a = x0 + (w * (l * 60 - 10)) / 180, b = x0 + (w * l * 60) / 180;
				f.to(0, a, y - h, y);
				f.to(1, b, y - h, y);
				return f;
			});
			const body = ink.field(N, OLD, 0.34, 0.03), over = ink.stroke(N, OLD, small ? 1.3 : 1.6), under = ink.stroke(N, GOOD, small ? 1.3 : 1.6);
			for (let k = 0; k < N; k++) {
				const up = clamp((share[k * EVERY] - LIMIT) / 0.0012 + 0.5);
				body.to(k, px(k), height(k), y);
				over.to(k, px(k), height(k));
				under.to(k, px(k), height(k));
				over.a[k] = up;
				under.a[k] = 1 - up;
			}
			return { x: x0, over, under, body, rests, foot: ink.rule([[x0, y], [x0 + w, y]], LINE, 0.4) };
		});
		ink.rule([[from, limit], [end, limit]], GOOD, 0.5, 1);
		this.hair = ink.stroke(2, LIGHT, 1);
		this.halo = s.put(0, 0, small ? 13 : 17, [255, 170, 120], 0, 0.5, 60);
		this.spot = s.put(0, 0, small ? 2 : 2.5, LIGHT, 0, 0.5, 60);
	}
	private at = (share: number) => this.y - (share / TOP) * this.h;
	get limit() {
		return this.at(LIMIT);
	}
	get top() {
		return this.y - this.h;
	}
	aim(v: number) {
		this.v = v;
		this.all.forEach(({ over, under, body, rests, foot }, i) => {
			const k = i === v ? 1 : DIM;
			over.ton = under.ton = k;
			body.ton = i === v ? 1 : 0.4;
			foot.ton = i === v ? 0.75 : 0.34;
			for (const r of rests) r.ton = i === v ? 1 : 0.45;
		});
	}
	/** the light at an hour; `a`: how strongly it shows. Where it stands, across */
	run(hour: number, a: number): number {
		const { s, all, v, hair, y, w } = this, k = clamp((hour - FROM) / (TILL - FROM)), m = k * (MORNINGS[v].share.length - 1), i = Math.min(MORNINGS[v].share.length - 2, Math.floor(m)), { share } = MORNINGS[v], x = all[v].x + w * k, top = this.at(mix(share[i], share[i + 1], m - i));
		[y, top].forEach((to, j) => {
			hair.x[j] = hair.tx[j] = x;
			hair.y[j] = hair.ty[j] = to;
		});
		hair.on = hair.ton = 0.6 * a;
		s.set(this.spot, x, top, a);
		s.set(this.halo, x, top, 0.5 * a);
		return x;
	}
	hit(x: number, y: number): number | undefined {
		if (y < this.y - this.h - 8 || y > this.y + 26) return undefined;
		const i = Math.round((x - this.all[0].x - this.w / 2) / this.gap);
		return i < 0 || i >= this.all.length ? undefined : i;
	}
	labels(): Label[] {
		// (on the narrowest phones in fewer letters, or the five of them read as one line)
		const text = this.gap < 63 ? 'x' : 'w';
		return this.all.map(({ x }, i) => ({ key: `w${i}`, x: x + this.w / 2, y: this.y + (this.small ? 5 : 6), text: `${text}${i}`, kind: 'mark' as const, at: 'middle' as const, tone: i === this.v ? ('warm' as const) : ('quiet' as const) }));
	}
}
