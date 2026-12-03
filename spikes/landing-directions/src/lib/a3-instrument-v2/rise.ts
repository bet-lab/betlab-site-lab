// Rise and gather: from every roof three lines climb, bend into one plane above the district and
// run on as a spread of possible paths that widens ahead; scrolling gathers them into one line.
// Abstract on purpose — no axis, no numbers.
import { mixRGB, type Poly, type V3 } from './lines.js';
import { BUILDINGS, C } from './scenes.js';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
	const t = clamp01((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export const FAN = { XL: -7, XR: 13.5, Y0: 8.4, Yr: 6.0, step: 0.12, per: 3 };
const SPAN = FAN.XR - FAN.XL;
export const meanY = (x: number) => FAN.Y0 + 0.5 * Math.sin(0.3 * x + 0.4) + 0.22 * Math.sin(0.85 * x + 1.3);
const dRun = (x: number) => 0.3 + (0.7 * (x - FAN.XL)) / SPAN;

type Member = { bx: number; bz: number; bh: number; c: number; k: number; p: number; dx: number };

function members(): Member[] {
	const out: Member[] = [];
	const n = BUILDINGS.length * FAN.per;
	let i = 0;
	for (const b of BUILDINGS)
		for (let j = 0; j < FAN.per; j++, i++) {
			// Positions in the spread run evenly from −1 to 1, interleaved so neighbours differ.
			const rank = (i * 7) % n;
			out.push({
				bx: b.x,
				bz: b.z,
				bh: b.h,
				c: -1 + (2 * rank) / (n - 1),
				k: 0.55 + 0.35 * (((i * 5) % 7) / 6),
				p: i * 1.7,
				dx: (j - 1) * 0.14
			});
		}
	return out;
}
const MEMBERS = members();

const env = (x: number) => 0.18 + 1.5 * clamp01((x - FAN.XL) / SPAN) ** 1.2;
const memberY = (m: Member, x: number, spread: number) =>
	meanY(x) + spread * env(x) * (1.25 * m.c + 0.35 * Math.sin(m.k * x + m.p));

/**
 * Paths for gather g in [0,1] (0 = spread, 1 = one line) and widening w in [0,1] (how far the spread
 * has opened). The segment count depends on neither.
 */
export const spreadOf = (g: number, w: number) => (0.5 + 0.5 * w) * (1 - smooth(0, 1, g));
export function fanPolys(g: number, w: number): Poly[] {
	const spread = spreadOf(g, w);
	const out: Poly[] = [];
	for (const m of MEMBERS) {
		const x0 = m.bx + m.dx;
		const xs = x0 + 1.5;
		const ys = memberY(m, xs, spread);
		// Riser from the roof, then a smooth bend into the plane z = 0.
		const rise: V3[] = [];
		for (let k = 0; k <= 10; k++) rise.push([x0, m.bh + ((FAN.Yr - m.bh) * k) / 10, m.bz]);
		const a: V3 = [x0, FAN.Yr, m.bz],
			c: V3 = [x0, ys, m.bz * 0.25],
			b: V3 = [xs, ys, 0];
		for (let k = 1; k <= 16; k++) {
			const t = k / 16,
				u = 1 - t;
			rise.push([
				u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
				u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
				u * u * a[2] + 2 * u * t * c[2] + t * t * b[2]
			]);
		}
		out.push({
			pts: rise,
			color: rise.map((_, k) => mixRGB(C.heat, C.line, clamp01((k - 8) / 18))),
			alpha: 0.72,
			width: 1.0,
			d: [0, dRun(xs)]
		});
		// The run, in short pieces so the reveal follows x; the signal coordinate stays continuous.
		const run: V3[] = [];
		for (let x = xs; x <= FAN.XR + 1e-6; x += FAN.step) run.push([x, memberY(m, x, spread), 0]);
		const colAt = (x: number) => mixRGB(mixRGB(C.line, C.cold, clamp01((x - xs) / 6)), C.heat, smooth(0.55, 1, g));
		const alAt = (x: number) => (0.62 - 0.22 * clamp01((x - xs) / SPAN)) * (1 - 0.45 * smooth(0.6, 1, g));
		let arc = ((m.p * 0.37) % 1) * 5;
		for (let k = 0; k < run.length - 1; k += 6) {
			const e = Math.min(run.length - 1, k + 6);
			const pts = run.slice(k, e + 1);
			out.push({
				pts,
				color: pts.map((p) => colAt(p[0])),
				alpha: pts.map((p) => alAt(p[0])),
				width: 0.9,
				d: [dRun(pts[0][0]), dRun(pts[pts.length - 1][0])],
				flow: Math.abs(m.c) > 0.55 ? 0 : 0.12,
				f0: arc
			});
			for (let q = 0; q < pts.length - 1; q++) arc += Math.hypot(pts[q + 1][0] - pts[q][0], pts[q + 1][1] - pts[q][1]);
		}
	}
	return out;
}

/** The one line the paths gather into; it brightens as they arrive. */
export function meanPolys(): Poly[] {
	const pts: V3[] = [];
	const x0 = Math.min(...BUILDINGS.map((b) => b.x)) + 1.4;
	for (let x = x0; x <= FAN.XR + 1e-6; x += FAN.step) pts.push([x, meanY(x), 0.01]);
	const out: Poly[] = [];
	for (let k = 0; k < pts.length - 1; k += 6) {
		const e = Math.min(pts.length - 1, k + 6);
		const seg = pts.slice(k, e + 1);
		out.push({
			pts: seg,
			color: seg.map((p) => mixRGB(C.heat, C.white, 0.3 + 0.25 * Math.sin(p[0] * 0.21))),
			alpha: 1,
			width: 1.8,
			d: [dRun(seg[0][0]), dRun(seg[seg.length - 1][0])]
		});
	}
	return out;
}

/** The spread as a faint surface between the outermost paths. */
export function fanFill(g: number, w: number) {
	const spread = spreadOf(g, w);
	const lo: V3[] = [],
		hi: V3[] = [],
		c: [number, number, number, number][] = [],
		d: number[] = [];
	for (let x = FAN.XL + 2; x <= FAN.XR + 1e-6; x += FAN.step * 2) {
		const ys = MEMBERS.filter((m) => m.bx + m.dx + 1.5 <= x).map((m) => memberY(m, x, spread));
		if (ys.length < 2) continue;
		lo.push([x, Math.min(...ys), -0.01]);
		hi.push([x, Math.max(...ys), -0.01]);
		c.push([...mixRGB(C.cold, C.heat, smooth(0.5, 1, g)), 0.06 * (0.35 + 0.65 * Math.min(1, spread))]);
		d.push(dRun(x));
	}
	return [{ lo, hi, c, d }];
}

export const forecastEnd = (): V3 => [FAN.XR - 0.6, meanY(FAN.XR - 0.6), 0];
