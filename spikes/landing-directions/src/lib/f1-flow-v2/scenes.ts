// The two abstract movements after the photographs. Both scenes give line i the same rank
// r = (i + 0.5) / L, entering at the left edge in rank order, and keep that order everywhere
// along the path. Any blend of two such shapes keeps the order too, so lines never cross
// while they re-route: bundle -> fan -> converge on the door.
import { Acc, cubic, line, smooth } from './geom.js';
import type { BuildCtx, Pt, Scene } from './types.js';

export type Door = { p: Pt; a: [Pt, Pt]; b: [Pt, Pt] };

const entryY = (r: number, H: number) => H * (0.03 + 0.94 * r);

function fanPaths(ctx: BuildCtx) {
	const { L, W, H, mobile } = ctx;
	const B: Pt = [W * (mobile ? 0.3 : 0.34), H * (mobile ? 0.42 : 0.47)];
	const bw = mobile ? 14 : 22;
	const bundle: Pt[][] = [];
	const fan: Pt[][] = [];
	for (let i = 0; i < L; i++) {
		const r = (i + 0.5) / L;
		const y0 = entryY(r, H);
		const yb = B[1] + (r - 0.5) * bw;
		const inp = cubic([-30, y0], [W * 0.12, y0], [B[0] - W * 0.12, yb], [B[0], yb], 22);
		// bundled: one tight river running on with a slow common swell
		const riv: Pt[] = [];
		for (let k = 1; k <= 26; k++) {
			const x = B[0] + ((W + 30 - B[0]) * k) / 26;
			const u = (x - B[0]) / (W - B[0]);
			riv.push([x, yb + H * 0.05 * Math.sin(u * Math.PI * 1.4) * smooth(u * 3)]);
		}
		// fanned: the river opens into a spread that fills the height, still in rank order
		const yf = H * (0.04 + 0.92 * r);
		const fo = cubic([B[0], yb], [B[0] + W * 0.2, yb], [W * 0.72, yf], [W + 30, yf], 26, true);
		bundle.push([...inp, ...riv]);
		fan.push([...inp, ...fo]);
	}
	return { bundle, fan, B };
}

const fanCol = (B: Pt, W: number, H: number) => (x: number, y: number) => {
	if (x <= B[0]) return 0.5 + 0.38 * smooth((x - B[0] * 0.4) / (B[0] * 0.6));
	const u = (x - B[0]) / (W - B[0]);
	const spread = Math.min(1, Math.abs(y - B[1]) / (H * 0.45));
	return 0.88 - u * spread * 0.75;
};

/** Bundle -> fan: the lines gather into one river, then the river opens into many paths. */
export function flowScene(ctx: BuildCtx): Scene {
	const { L, M, W, H, rng: r } = ctx;
	const { bundle, fan, B } = fanPaths(ctx);
	const acc = new Acc();
	const col = fanCol(B, W, H);
	for (let i = 0; i < L; i++) {
		const rr = (i + 0.5) / L;
		acc.add(fan[i], {
			alpha: 0.16 + 0.22 * (1 - Math.abs(rr - 0.5) * 1.2),
			spd: 150 + 40 * r(),
			col,
			alt: bundle[i],
			altCol: col,
			key: rr
		});
	}
	return acc.finish(L, M, r, {
		tail: ctx.mobile ? 120 : 190,
		marks: [],
		fade: true,
		altGate: (_g, p) => 1 - smooth((p - 0.16) / 0.5)
	});
}

/** Fan -> door: the same lines close in on one point beside the links and run on as their underlines. */
export function doorScene(ctx: BuildCtx, d: Door): Scene {
	const { L, M, W, H, rng: r, mobile } = ctx;
	const { fan, B } = fanPaths(ctx);
	const acc = new Acc();
	const fcol = fanCol(B, W, H);
	for (let i = 0; i < L; i++) {
		const rr = (i + 0.5) / L;
		const y0 = entryY(rr, H);
		const py = d.p[1] + (rr - 0.5) * (mobile ? 8 : 12);
		const P: Pt = [d.p[0], py];
		const toP = cubic([-30, y0], [W * 0.22, y0], [P[0] - W * (mobile ? 0.18 : 0.22), py], P, 34);
		const [s0, s1] = rr < 0.5 ? d.a : d.b;
		const off = rr < 0.5 ? (rr - 0.25) * 4 : (rr - 0.75) * 4;
		const u0: Pt = [s0[0], s0[1] + off];
		const u1: Pt = [s1[0], s1[1] + off];
		const bend = cubic(P, [P[0] + 26, py], [u0[0] - 30, u0[1]], u0, 10, true);
		const pts = [...toP, ...bend, ...line(u0, u1, 10, true)];
		const px = d.p[0];
		acc.add(pts, {
			alpha: 0.22 + 0.12 * (1 - Math.abs(rr - 0.5) * 2),
			spd: 160 + 40 * r(),
			col: (x) => 0.5 + 0.47 * smooth((x - px + W * 0.25) / (W * 0.25)),
			alt: fan[i],
			altCol: fcol,
			key: rr
		});
	}
	return acc.finish(L, M, r, {
		tail: mobile ? 130 : 200,
		marks: [],
		altGate: (_g, p) => 1 - smooth((p - 0.24) / 0.46)
	});
}
