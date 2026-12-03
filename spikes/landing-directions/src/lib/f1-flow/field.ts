// The opening's flow field, read from the photograph itself: the structure tensor of the
// brightness gives, at every point, the direction along the strongest edge (bridge, quay,
// building corners, reflections). Lines are integrated through that field, oriented with a
// gentle prevailing drift so the whole picture streams one way.
import { Acc, gauss } from './geom.js';
import type { BuildCtx, Pt, Scene } from './types.js';

export type Field = {
	gw: number;
	gh: number;
	W: number;
	H: number;
	vx: Float32Array;
	vy: Float32Array;
	str: Float32Array; // 0..1 edge strength
	warm: Float32Array; // -1 cool .. 1 warm
};

/** Draws the photo with the same cover crop as the page (object-fit: cover + object-position) and analyses it. */
export function fieldFromImage(img: HTMLImageElement, W: number, H: number, posX: number): Field | null {
	const gw = 240;
	const gh = Math.max(40, Math.round((gw * H) / W));
	const c = document.createElement('canvas');
	c.width = gw;
	c.height = gh;
	const g = c.getContext('2d', { willReadFrequently: true });
	if (!g || !img.naturalWidth) return null;
	const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
	const dw = img.naturalWidth * s;
	const dh = img.naturalHeight * s;
	const ox = (W - dw) * posX;
	const oy = (H - dh) * 0.5;
	const k = gw / W;
	g.drawImage(img, ox * k, oy * k, dw * k, dh * k);
	let data: Uint8ClampedArray;
	try {
		data = g.getImageData(0, 0, gw, gh).data;
	} catch {
		return null;
	}
	const n = gw * gh;
	const lum = new Float32Array(n);
	const warm = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const r = data[i * 4] / 255;
		const gg = data[i * 4 + 1] / 255;
		const b = data[i * 4 + 2] / 255;
		lum[i] = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
		warm[i] = Math.max(-1, Math.min(1, (r - b) * 2.2 * Math.min(1, lum[i] * 2.5)));
	}
	const at = (x: number, y: number) => lum[Math.min(gh - 1, Math.max(0, y)) * gw + Math.min(gw - 1, Math.max(0, x))];
	let jxx = new Float32Array(n);
	let jxy = new Float32Array(n);
	let jyy = new Float32Array(n);
	for (let y = 0; y < gh; y++)
		for (let x = 0; x < gw; x++) {
			const gx =
				at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
			const gy =
				at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
			const i = y * gw + x;
			jxx[i] = gx * gx;
			jxy[i] = gx * gy;
			jyy[i] = gy * gy;
		}
	const blur = (a: Float32Array, r: number) => {
		const t = new Float32Array(n);
		const o = new Float32Array(n);
		for (let y = 0; y < gh; y++) {
			let acc = 0;
			for (let x = -r; x <= r; x++) acc += a[y * gw + Math.min(gw - 1, Math.max(0, x))];
			for (let x = 0; x < gw; x++) {
				t[y * gw + x] = acc / (2 * r + 1);
				acc += a[y * gw + Math.min(gw - 1, x + r + 1)] - a[y * gw + Math.max(0, x - r)];
			}
		}
		for (let x = 0; x < gw; x++) {
			let acc = 0;
			for (let y = -r; y <= r; y++) acc += t[Math.min(gh - 1, Math.max(0, y)) * gw + x];
			for (let y = 0; y < gh; y++) {
				o[y * gw + x] = acc / (2 * r + 1);
				acc += t[Math.min(gh - 1, y + r + 1) * gw + x] - t[Math.max(0, y - r) * gw + x];
			}
		}
		return o;
	};
	for (let pass = 0; pass < 2; pass++) {
		jxx = blur(jxx, 3);
		jxy = blur(jxy, 3);
		jyy = blur(jyy, 3);
	}
	const vx = new Float32Array(n);
	const vy = new Float32Array(n);
	const str = new Float32Array(n);
	let maxS = 1e-6;
	const raw = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		raw[i] = Math.sqrt(jxx[i] + jyy[i]);
		if (raw[i] > maxS) maxS = raw[i];
	}
	// prevailing drift: left to right, slightly rising
	const dx = 0.985;
	const dy = -0.17;
	for (let i = 0; i < n; i++) {
		const a = jxx[i] - jyy[i];
		const coh = Math.sqrt(a * a + 4 * jxy[i] * jxy[i]) / (jxx[i] + jyy[i] + 1e-6);
		// gradient direction angle; the edge tangent is perpendicular to it
		const th = 0.5 * Math.atan2(2 * jxy[i], a) + Math.PI / 2;
		let tx = Math.cos(th);
		let ty = Math.sin(th);
		if (tx * dx + ty * dy < 0) {
			tx = -tx;
			ty = -ty;
		}
		const s = Math.min(1, (raw[i] / maxS) * 2.2);
		str[i] = s;
		const w = Math.min(0.92, s * coh * 1.6);
		const ux = tx * w + dx * (1 - w);
		const uy = ty * w + dy * (1 - w);
		const l = Math.hypot(ux, uy) || 1;
		vx[i] = ux / l;
		vy[i] = uy / l;
	}
	return { gw, gh, W, H, vx, vy, str, warm: blur(warm, 2) };
}

function sample(f: Field, x: number, y: number, a: Float32Array) {
	const gx = Math.min(f.gw - 1.001, Math.max(0, (x / f.W) * f.gw - 0.5));
	const gy = Math.min(f.gh - 1.001, Math.max(0, (y / f.H) * f.gh - 0.5));
	const x0 = Math.floor(gx);
	const y0 = Math.floor(gy);
	const fx = gx - x0;
	const fy = gy - y0;
	const i = y0 * f.gw + x0;
	return (
		a[i] * (1 - fx) * (1 - fy) + a[i + 1] * fx * (1 - fy) + a[i + f.gw] * (1 - fx) * fy + a[i + f.gw + 1] * fx * fy
	);
}

/** Procedural stand-in used until the photo has loaded (or if it fails): a soft swirling drift. */
function proceduralField(W: number, H: number): Field {
	const gw = 120;
	const gh = Math.max(30, Math.round((gw * H) / W));
	const n = gw * gh;
	const vx = new Float32Array(n);
	const vy = new Float32Array(n);
	const str = new Float32Array(n).fill(0.35);
	const warm = new Float32Array(n);
	for (let y = 0; y < gh; y++)
		for (let x = 0; x < gw; x++) {
			const u = x / gw;
			const v = y / gh;
			const a = -0.17 + 0.35 * Math.sin(u * 5.1 + v * 3.3) + 0.2 * Math.cos(v * 7.7 - u * 2.1);
			vx[y * gw + x] = Math.cos(a);
			vy[y * gw + x] = Math.sin(a);
		}
	return { gw, gh, W, H, vx, vy, str, warm };
}

export function opening(ctx: BuildCtx, field: Field | null): Scene {
	const { L, M, W, H, rng: r } = ctx;
	const f = field && field.W === W && field.H === H ? field : proceduralField(W, H);
	const acc = new Acc();
	const step = ctx.mobile ? 4 : 5;
	let tries = 0;
	while (acc.items.length < L && tries < L * 12) {
		tries++;
		const x = -20 + r() * (W + 40);
		const y = r() * H;
		const s0 = sample(f, x, y, f.str);
		// seed more lines where the photograph has structure
		if (r() > 0.06 + s0 * 1.25) continue;
		const pts: Pt[] = [[x, y]];
		let px = x;
		let py = y;
		let strSum = 0;
		const steps = 70 + Math.floor(r() * 90);
		for (let k = 0; k < steps; k++) {
			const ux = sample(f, px, py, f.vx);
			const uy = sample(f, px, py, f.vy);
			// midpoint (RK2) for smooth curves
			const mx = px + ux * step * 0.5;
			const my = py + uy * step * 0.5;
			const vx = sample(f, mx, my, f.vx);
			const vy = sample(f, mx, my, f.vy);
			px += vx * step;
			py += vy * step;
			if (px < -40 || px > W + 40 || py < -40 || py > H + 40) break;
			strSum += sample(f, px, py, f.str);
			pts.push([px, py]);
		}
		if (pts.length < 24) continue;
		const avg = strSum / pts.length;
		acc.add(pts, {
			alpha: 0.1 + 0.55 * Math.min(1, avg * 1.4) + 0.03 * gauss(r),
			spd: 46 + 120 * avg + 14 * r(),
			col: (px2, py2) => 0.5 + 0.42 * sample(f, px2, py2, f.warm)
		});
	}
	return acc.finish(L, M, r, { tail: ctx.mobile ? 110 : 150, marks: [] });
}
