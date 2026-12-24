// The skies tomorrow can have, side by side as the phases of the moon are in an almanac: for each its day as a clock
// no larger than a coin, drawn in fine rays as an engraver would, and under it what knowing it saves. The one that is
// set shines, and a touch on another asks for it.
import type { Label } from './scene.js';
import { AMBER } from './build.js';
import { DAY, sun, through, type Plan } from './clock.js';
import type { Ink, Stroke } from './ink.js';
import { clamp, mix } from './math.js';
import { across, on, ways, type Round } from './round.js';
import { rich, type RGB } from './stipple.js';

const BUY: RGB = [176, 198, 228], RING: RGB = [150, 162, 178];
const WARM = rich([255, 170, 96], 1.1), COOL = rich([164, 196, 238], 1.1);
/** a kWh in an hour, as a part of the ring's radius: the same on every clock of the scene */
export const KWH = 0.184;
/** how strongly the ones that are not set show */
const DIM = 0.46;

type Lit = { line: Stroke; full: number };
type Coin = Round & { v: number; parts: Lit[] };

export class Skies {
	private coins: Coin[] = [];
	private gap = 0;
	private low = 0;
	private v = 0;
	/** how high a clock of radius `r` stands over its middle, and how far under it, with what it saves */
	static high = (r: number) => r * (1 + 3 * KWH);
	static deep = (r: number) => r * (1 + 1.7 * KWH) + 22;
	/** sets out `n` of them from `x` over `w`, their middles at `y` */
	lay(ink: Ink, day: (v: number) => Plan, x: number, y: number, w: number, r: number, n: number, threads: number) {
		this.gap = w / (n - 1);
		this.low = y + r * (1 + 1.7 * KWH) + 2;
		// how many rays an hour has: as close together as still leaves them apart
		const per = Math.max(2, Math.round((2 * Math.PI * r) / DAY / 2.3)), rays = DAY * per;
		this.coins = Array.from({ length: n }, (_, i) => {
			const v = Math.round((100 * i) / (n - 1)), p = day(v), c: Round = { x: x + i * this.gap, y, r }, parts: Lit[] = [], clear = through(v / 100);
			const add = (line: Stroke, full: number) => {
				parts.push({ line, full });
				line.ton = 0;
				line.pace = 7;
			};
			// what comes in, a ray for every part of an hour: from the roof, and over what of it is used what is bought
			const out = (e: number) => r * (1 + 0.07 + KWH * e), sweep = (light: RGB, at: (h: number) => readonly [from: number, to: number]) => {
				const line = ink.stroke(2 * rays, light, 0.9);
				line.cut = 2;
				for (let k = 0; k < rays; k++) {
					const h = (k + 0.5) / per, some = at(h);
					some.forEach((e, i) => line.to(2 * k + i, ...on(c, h, out(e))));
					line.a.fill(some[1] - some[0] > 0.02 ? 1 : 0, 2 * k, 2 * k + 2);
				}
				add(line, 0.95);
			};
			sweep(AMBER, (h) => [0, clear * sun(h)]);
			sweep(BUY, (h) => {
				const i = Math.floor(h), used = p.direct[i] + p.own[i];
				return [used, used + p.buy[i] + p.fill[i]];
			});
			const ring = ink.stroke(49, RING, 1);
			ring.way((u) => on(c, 24 * u, r));
			add(ring, 0.7);
			for (const way of ways(p, threads)) {
				const t = ink.stroke(15, way.own ? WARM : COOL, 0.8);
				t.way((u) => {
					const [ax, ay] = across(way, mix(u, (1 - Math.cos(Math.PI * u)) / 2, 0.7));
					return [c.x + ax * r * 0.93, c.y + ay * r * 0.93];
				});
				add(t, 0.85);
			}
			return { ...c, v, parts };
		});
	}
	private near = (v: number) => clamp(1 - Math.abs(v - this.v) / (100 / (this.coins.length - 1)));
	aim(v: number) {
		this.v = v;
		for (const c of this.coins) for (const { line, full } of c.parts) line.ton = full * mix(DIM, 1, this.near(c.v));
	}
	hit(x: number, y: number): number | undefined {
		return this.coins.find((c) => Math.abs(x - c.x) < this.gap / 2 && y > c.y - Skies.high(c.r) - 6 && y < c.y + Skies.deep(c.r))?.v;
	}
	/** what each saves: the words `s<v>` */
	labels(): Label[] {
		return this.coins.map((c) => ({ key: `s${c.v}`, x: c.x, y: this.low, text: `s${c.v}`, kind: 'mark' as const, at: 'middle' as const, tone: this.near(c.v) >= 0.5 ? ('warm' as const) : ('quiet' as const) }));
	}
}
