// Canvas2D renderer for the district masterplan: a fine-line site plan seen in perspective, with
// the energy network carrying moving pulses and, here and there, a building lifting a small
// forecast — its daily load with a copper posterior band — that fades and moves on.
import {
	HOURS,
	loadShape,
	makeDistrict,
	mulberry32,
	posterior,
	type Building,
	type District,
	type Pt
} from './district.js';

export type Camera = {
	w: number;
	h: number;
	/** plan rotation (rad), pitch (rad), camera distance, focal length (px) */
	theta: number;
	phi: number;
	d: number;
	f: number;
	/** screen centre (px) of the look-at point and its forward offset on the plan */
	cy: number;
	ty: number;
	/** glyph size in world units */
	glyphW: number;
	glyphH: number;
	slots: number;
};

export function cameraFor(w: number, h: number): Camera {
	if (w < 700) {
		return {
			w,
			h,
			theta: (42 * Math.PI) / 180,
			phi: (34 * Math.PI) / 180,
			d: 4.4,
			f: 520,
			cy: h * 0.5,
			ty: 0.05,
			glyphW: 0.5,
			glyphH: 0.3,
			slots: 3
		};
	}
	const k = Math.min(w / 1440, h / 795);
	return {
		w,
		h,
		theta: (45 * Math.PI) / 180,
		phi: (30 * Math.PI) / 180,
		d: 3.6,
		f: 900 * k,
		cy: h * 0.42,
		ty: 0.25,
		glyphW: 0.34,
		glyphH: 0.2,
		slots: 5
	};
}

export type Drift = { yaw: number; pitch: number; pan: number };

type Glyph = {
	b: number;
	start: number;
	hold: number;
	from: Float32Array[];
	to: Float32Array[];
	updateAt: number;
};

const INK = '11,11,11';
const COPPER = '180,96,47';
const PAPER = '#edeeec';

export class MasterplanScene {
	district: District;
	cam: Camera;
	shapes: Float32Array[];
	reveal0: Float32Array;
	glyphs: (Glyph | null)[] = [];
	nextPick = 0;
	pickRand = mulberry32(99);
	candidates: number[];

	look: 'solid' | 'hatch' = 'solid';
	hatch: CanvasPattern | null = null;

	/** Screen-space 45° poché for the hatched look (built once per device pixel ratio). */
	setHatch(ctx: CanvasRenderingContext2D, dpr: number) {
		const tile = document.createElement('canvas');
		const n = Math.round(4 * dpr);
		tile.width = n;
		tile.height = n;
		const t = tile.getContext('2d');
		if (!t) return;
		t.strokeStyle = 'rgba(11,11,11,0.85)';
		t.lineWidth = Math.max(1, 0.7 * dpr);
		t.beginPath();
		t.moveTo(-1, n + 1);
		t.lineTo(n + 1, -1);
		t.moveTo(-1, 1);
		t.lineTo(1, -1);
		t.moveTo(n - 1, n + 1);
		t.lineTo(n + 1, n - 1);
		t.stroke();
		const pat = ctx.createPattern(tile, 'repeat');
		pat?.setTransform(new DOMMatrix().scale(1 / dpr));
		this.hatch = pat;
	}

	constructor(cam: Camera) {
		this.district = makeDistrict();
		this.cam = cam;
		const d = this.district;
		this.shapes = d.buildings.map((b) => loadShape(b.type, b.seed));
		// reveal order: outward from the energy centre
		this.reveal0 = new Float32Array(d.buildings.length);
		d.buildings.forEach((b, i) => {
			this.reveal0[i] = Math.hypot(b.c[0] - d.plant[0], b.c[1] - d.plant[1]);
		});
		this.candidates = [];
		d.buildings.forEach((b, i) => {
			if (b.type !== 'plant' && b.size > 0.022) this.candidates.push(i);
		});
		this.glyphs = new Array(cam.slots).fill(null);
	}

	setCamera(cam: Camera) {
		this.cam = cam;
		if (this.glyphs.length !== cam.slots) this.glyphs = new Array(cam.slots).fill(null);
	}

	/** plan (px,py) and height pz → screen [x, y, depth] */
	project(px: number, py: number, pz: number, drift: Drift): [number, number, number] {
		const c = this.cam;
		const th = c.theta + drift.yaw;
		const X = px * Math.cos(th) - py * Math.sin(th) - drift.pan;
		const Y = px * Math.sin(th) + py * Math.cos(th) - c.ty;
		const ph = c.phi + drift.pitch;
		const zc = Y * Math.cos(ph) - pz * Math.sin(ph) + c.d;
		const yc = Y * Math.sin(ph) + pz * Math.cos(ph);
		return [c.w / 2 + (c.f * X) / zc, c.cy - (c.f * yc) / zc, zc];
	}

	/** Pick a building that is on screen, not too close to the others, mid-distance. */
	private pick(drift: Drift): number {
		const c = this.cam;
		for (let tries = 0; tries < 40; tries++) {
			const i = this.candidates[Math.floor(this.pickRand() * this.candidates.length)];
			const b = this.district.buildings[i];
			const [x, y, z] = this.project(b.c[0], b.c[1], 0, drift);
			const gw = (c.f * c.glyphW) / z;
			if (x < gw * 0.7 || x > c.w - gw * 0.7 || y < 150 + (c.f * c.glyphH) / z || y > c.h - 30) continue;
			let ok = true;
			for (const g of this.glyphs) {
				if (!g) continue;
				const o = this.district.buildings[g.b];
				const [ox, oy] = this.project(o.c[0], o.c[1], 0, drift);
				if (Math.hypot(ox - x, oy - y) < gw * 1.5) ok = false;
			}
			if (ok) return i;
		}
		return this.candidates[0];
	}

	/** Advance the glyph schedule. `now` in ms since the scene started showing glyphs. */
	schedule(now: number, drift: Drift, still: boolean) {
		const n = this.glyphs.length;
		for (let s = 0; s < n; s++) {
			const g = this.glyphs[s];
			const end = g ? g.start + g.hold + 1300 : -1;
			if (!g || (!still && now > end)) {
				// stagger the slots so they never all change together
				const start = g ? end + 250 : still ? 0 : (s * 1700) % 6000;
				if (!g || now >= start) {
					const b = this.pick(drift);
					const issue = Math.floor(this.pickRand() * 1000);
					const shape = this.shapes[b];
					const seed = this.district.buildings[b].seed;
					const q = posterior(shape, issue, seed);
					this.glyphs[s] = {
						b,
						start: g ? now : start,
						hold: 2600 + this.pickRand() * 1800,
						from: q,
						to: posterior(shape, issue + 1, seed),
						updateAt: 1400 + this.pickRand() * 600
					};
				}
			}
		}
	}

	draw(ctx: CanvasRenderingContext2D, t: number, drift: Drift, glyphTime: number, still: boolean) {
		const c = this.cam;
		const d = this.district;
		const P = (p: Pt, z = 0) => this.project(p[0], p[1], z, drift);
		ctx.clearRect(0, 0, c.w, c.h);
		ctx.lineJoin = 'miter';
		ctx.lineCap = 'butt';
		const rv = (dist: number) => (still ? 1 : Math.max(0, Math.min(1, (t - 150 - dist * 520) / 420)));

		// block outlines (curb lines)
		ctx.beginPath();
		for (const bl of d.blocks) {
			const a = rv(Math.hypot((bl.x0 + bl.x1) / 2 - d.plant[0], (bl.y0 + bl.y1) / 2 - d.plant[1]));
			if (a <= 0) continue;
			const pts = [P([bl.x0, bl.y0]), P([bl.x1, bl.y0]), P([bl.x1, bl.y1]), P([bl.x0, bl.y1])];
			ctx.moveTo(pts[0][0], pts[0][1]);
			for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]);
			ctx.closePath();
		}
		ctx.lineWidth = 0.5;
		ctx.strokeStyle = `rgba(${INK},0.42)`;
		ctx.stroke();

		// avenue centre lines, dashed
		ctx.save();
		ctx.setLineDash([3, 4]);
		ctx.beginPath();
		for (const line of d.avenues) {
			const a = P(line[0]);
			const b = P(line[1]);
			ctx.moveTo(a[0], a[1]);
			ctx.lineTo(b[0], b[1]);
		}
		ctx.lineWidth = 0.5;
		ctx.strokeStyle = `rgba(${INK},${still ? 0.3 : 0.3 * Math.min(1, t / 900)})`;
		ctx.stroke();
		ctx.restore();

		// river: banks and a few water lines
		ctx.beginPath();
		d.water.forEach((line, li) => {
			if (li > 1) return;
			line.forEach((pt, k) => {
				const p = P(pt);
				if (k === 0) ctx.moveTo(p[0], p[1]);
				else ctx.lineTo(p[0], p[1]);
			});
		});
		ctx.lineWidth = 0.75;
		ctx.strokeStyle = `rgba(${INK},${still ? 0.75 : 0.75 * Math.min(1, t / 900)})`;
		ctx.stroke();
		ctx.beginPath();
		d.water.forEach((line, li) => {
			if (li < 2) return;
			line.forEach((pt, k) => {
				const p = P(pt);
				if (k === 0) ctx.moveTo(p[0], p[1]);
				else ctx.lineTo(p[0], p[1]);
			});
		});
		ctx.save();
		ctx.setLineDash([14, 7]);
		ctx.lineWidth = 0.5;
		ctx.strokeStyle = `rgba(${INK},${still ? 0.38 : 0.38 * Math.min(1, t / 900)})`;
		ctx.stroke();
		ctx.restore();

		// parks and tanks: hairline circles
		ctx.beginPath();
		for (const tr of d.trees) {
			if (rv(Math.hypot(tr.c[0] - d.plant[0], tr.c[1] - d.plant[1])) <= 0) continue;
			const p = P(tr.c);
			const r = (c.f * tr.r) / p[2];
			if (r < 0.7) continue;
			ctx.moveTo(p[0] + r, p[1]);
			ctx.ellipse(p[0], p[1], r, r * Math.sin(c.phi + drift.pitch) * 1.15, 0, 0, Math.PI * 2);
		}
		ctx.lineWidth = 0.5;
		ctx.strokeStyle = `rgba(${INK},0.7)`;
		ctx.stroke();

		// solar field rows and playing fields
		ctx.beginPath();
		for (const row of d.panels) {
			if (rv(Math.hypot(row[0][0] - d.plant[0], row[0][1] - d.plant[1])) <= 0) continue;
			const p0 = P(row[0]);
			ctx.moveTo(p0[0], p0[1]);
			for (let i = 1; i < row.length; i++) {
				const p = P(row[i]);
				ctx.lineTo(p[0], p[1]);
			}
		}
		ctx.lineWidth = 0.6;
		ctx.strokeStyle = `rgba(${INK},0.75)`;
		ctx.stroke();

		// building footprints, batched by reveal alpha. Hatched look: outlines with a 45° poché,
		// solar roofs with their panel rows instead, the energy centre solid. Solid look: ink
		// figure-ground with paper-coloured panel rows.
		const hatched = this.look === 'hatch' && this.hatch !== null;
		const bins: Path2D[] = Array.from({ length: 6 }, () => new Path2D());
		const outline: Path2D[] = Array.from({ length: 6 }, () => new Path2D());
		const solid = new Path2D();
		const pv = new Path2D();
		d.buildings.forEach((b, i) => {
			const a = rv(this.reveal0[i]);
			if (a <= 0) return;
			const k = Math.min(5, Math.floor(a * 5.999));
			if (hatched && b.type === 'plant') {
				this.polygon(solid, b.poly, drift);
				return;
			}
			const rows = b.pv && a >= 1 ? this.pvHatch(pv, b, drift) : false;
			const path = hatched && rows ? outline[k] : bins[k];
			this.polygon(path, b.poly, drift);
			if (b.hole) this.polygon(path, b.hole.slice().reverse(), drift);
		});
		bins.forEach((path, k) => {
			const a = (k + 1) / 6;
			if (hatched && this.hatch) {
				ctx.globalAlpha = a;
				ctx.fillStyle = this.hatch;
				ctx.fill(path, 'evenodd');
				ctx.globalAlpha = 1;
				ctx.lineWidth = 0.6;
				ctx.strokeStyle = `rgba(${INK},${(0.9 * a).toFixed(3)})`;
				ctx.stroke(path);
				ctx.stroke(outline[k]);
			} else {
				ctx.fillStyle = `rgba(${INK},${a.toFixed(3)})`;
				ctx.fill(path, 'evenodd');
			}
		});
		ctx.fillStyle = `rgba(${INK},1)`;
		ctx.fill(solid);
		ctx.lineWidth = 0.5;
		ctx.strokeStyle = hatched ? `rgba(${INK},0.85)` : 'rgba(237,238,236,0.75)';
		ctx.stroke(pv);

		// energy network and its pulses
		const netA = still ? 1 : Math.max(0, Math.min(1, (t - 600) / 900));
		if (netA > 0) this.drawNetwork(ctx, t, drift, netA, still);

		// forecasts lifted from buildings
		if (glyphTime >= 0) {
			this.schedule(glyphTime, drift, still);
			for (const g of this.glyphs) if (g) this.drawGlyph(ctx, g, glyphTime, drift, still);
		}
	}

	private polygon(path: Path2D, poly: Pt[], drift: Drift) {
		const p0 = this.project(poly[0][0], poly[0][1], 0, drift);
		path.moveTo(p0[0], p0[1]);
		for (let i = 1; i < poly.length; i++) {
			const p = this.project(poly[i][0], poly[i][1], 0, drift);
			path.lineTo(p[0], p[1]);
		}
		path.closePath();
	}

	/** Thin rows across a roof read as a PV array. Returns false when too small to draw. */
	private pvHatch(path: Path2D, b: Building, drift: Drift): boolean {
		let x0 = Infinity;
		let y0 = Infinity;
		let x1 = -Infinity;
		let y1 = -Infinity;
		for (const [x, y] of b.poly) {
			x0 = Math.min(x0, x);
			y0 = Math.min(y0, y);
			x1 = Math.max(x1, x);
			y1 = Math.max(y1, y);
		}
		const [, , z] = this.project(b.c[0], b.c[1], 0, drift);
		const px = (this.cam.f * 0.0045) / z;
		if (px < 2.2 || b.hole) return false;
		const m = 0.003;
		if (b.pvDir === 0) {
			for (let y = y0 + m; y < y1 - m * 0.5; y += 0.0045) {
				const a = this.project(x0 + m, y, 0, drift);
				const c = this.project(x1 - m, y, 0, drift);
				path.moveTo(a[0], a[1]);
				path.lineTo(c[0], c[1]);
			}
		} else {
			for (let x = x0 + m; x < x1 - m * 0.5; x += 0.0045) {
				const a = this.project(x, y0 + m, 0, drift);
				const c = this.project(x, y1 - m, 0, drift);
				path.moveTo(a[0], a[1]);
				path.lineTo(c[0], c[1]);
			}
		}
		return true;
	}

	private drawNetwork(ctx: CanvasRenderingContext2D, t: number, drift: Drift, alpha: number, still: boolean) {
		const d = this.district;
		ctx.beginPath();
		for (const line of d.network) {
			for (let i = 0; i < line.length; i++) {
				const p = this.project(line[i][0], line[i][1], 0, drift);
				if (i === 0) ctx.moveTo(p[0], p[1]);
				else ctx.lineTo(p[0], p[1]);
			}
		}
		ctx.lineWidth = 1.25;
		ctx.strokeStyle = `rgba(${INK},${alpha.toFixed(3)})`;
		ctx.stroke();
		// hub and line ends as small square nodes
		ctx.beginPath();
		const hub = this.project(d.plant[0], d.plant[1], 0, drift);
		ctx.rect(hub[0] - 4, hub[1] - 4, 8, 8);
		for (const line of d.network) {
			const e = line[line.length - 1];
			const p = this.project(e[0], e[1], 0, drift);
			ctx.rect(p[0] - 2.5, p[1] - 2.5, 5, 5);
		}
		ctx.fillStyle = `rgba(${INK},${alpha})`;
		ctx.fill();
		if (still) return;
		// pulses travel outward along each line at a steady pace
		ctx.beginPath();
		const speed = 0.00018; // plan units per ms
		d.network.forEach((line, li) => {
			let len = 0;
			const seg: number[] = [];
			for (let i = 1; i < line.length; i++) {
				const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
				seg.push(l);
				len += l;
			}
			const spacing = 0.16;
			const off = ((t * speed + li * 0.071) % spacing) - spacing;
			for (let s = off; s < len; s += spacing) {
				if (s < 0) continue;
				let rem = s;
				let k = 0;
				while (k < seg.length - 1 && rem > seg[k]) rem -= seg[k++];
				const f = rem / seg[k];
				const x = line[k][0] + (line[k + 1][0] - line[k][0]) * f;
				const y = line[k][1] + (line[k + 1][1] - line[k][1]) * f;
				const p = this.project(x, y, 0, drift);
				const r = Math.max(1.4, Math.min(3.4, 9 / p[2]));
				ctx.moveTo(p[0] + r, p[1]);
				ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
			}
		});
		ctx.fillStyle = `rgba(${INK},${alpha})`;
		ctx.fill();
	}

	private drawGlyph(ctx: CanvasRenderingContext2D, g: Glyph, now: number, drift: Drift, still: boolean) {
		const c = this.cam;
		const b = this.district.buildings[g.b];
		const age = still ? 1800 : now - g.start;
		if (age < 0) return;
		const fadeIn = Math.min(1, age / 700);
		const out = still ? 0 : Math.max(0, (age - 700 - g.hold) / 600);
		const alpha = fadeIn * (1 - out);
		if (alpha <= 0) return;
		const base = this.project(b.c[0], b.c[1], 0, drift);
		const top = this.project(b.c[0], b.c[1], c.glyphH * 0.45, drift);
		const lift = (base[1] - top[1]) * Math.min(1, age / 500);
		const gw = (c.f * c.glyphW) / base[2];
		const gh = (c.f * c.glyphH) / base[2];
		const x0 = base[0] - gw / 2;
		const y0 = base[1] - lift; // glyph baseline
		// stem from the footprint up to the glyph
		ctx.beginPath();
		ctx.moveTo(base[0] + 0.25, base[1]);
		ctx.lineTo(base[0] + 0.25, y0);
		ctx.lineWidth = 0.75;
		ctx.strokeStyle = `rgba(${INK},${(0.9 * alpha).toFixed(3)})`;
		ctx.stroke();
		ctx.beginPath();
		ctx.rect(base[0] - 1.5, base[1] - 1.5, 3, 3);
		ctx.fillStyle = `rgba(${INK},${alpha})`;
		ctx.fill();

		// band: blends to a re-issued posterior halfway through
		const u = still ? 0 : Math.max(0, Math.min(1, (age - g.updateAt) / 900));
		const e = u * u * (3 - 2 * u);
		const q = (k: number, h: number) => g.from[k][h] + (g.to[k][h] - g.from[k][h]) * e;
		const draw = still ? 1 : Math.min(1, Math.max(0, (age - 250) / 650));
		const hEnd = Math.max(1, Math.round(HOURS * draw));
		const X = (h: number) => x0 + (h / HOURS) * gw;
		const Y = (v: number) => y0 - v * gh;
		const band = (lo: number, hi: number) => {
			const path = new Path2D();
			for (let h = 0; h <= hEnd; h++) path.lineTo(X(h), Y(q(hi, h)));
			for (let h = hEnd; h >= 0; h--) path.lineTo(X(h), Y(q(lo, h)));
			path.closePath();
			return path;
		};
		const outer = band(0, 4);
		// knock the plan out from the baseline up to p90, so the forecast reads as a paper flag
		const knock = new Path2D();
		knock.moveTo(X(0), y0);
		for (let h = 0; h <= hEnd; h++) knock.lineTo(X(h), Y(q(4, h)));
		knock.lineTo(X(hEnd), y0);
		knock.closePath();
		ctx.globalAlpha = alpha;
		ctx.lineWidth = 4;
		ctx.lineJoin = 'round';
		ctx.strokeStyle = PAPER;
		ctx.stroke(knock);
		ctx.fillStyle = PAPER;
		ctx.fill(knock);
		ctx.lineJoin = 'miter';
		ctx.globalAlpha = 1;
		ctx.fillStyle = `rgba(${COPPER},${(0.15 * alpha).toFixed(3)})`;
		ctx.fill(outer);
		ctx.fillStyle = `rgba(${COPPER},${(0.3 * alpha).toFixed(3)})`;
		ctx.fill(band(1, 3));
		ctx.beginPath();
		for (let h = 0; h <= hEnd; h++) ctx.lineTo(X(h), Y(q(2, h)));
		ctx.lineWidth = 1;
		ctx.strokeStyle = `rgba(${COPPER},${(0.6 * alpha).toFixed(3)})`;
		ctx.stroke();
		// baseline hairline
		ctx.beginPath();
		ctx.moveTo(x0, Math.round(y0) + 0.25);
		ctx.lineTo(x0 + gw, Math.round(y0) + 0.25);
		ctx.lineWidth = 0.5;
		ctx.strokeStyle = `rgba(${INK},${(0.8 * alpha).toFixed(3)})`;
		ctx.stroke();
	}
}
