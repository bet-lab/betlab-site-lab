// Small line drawings laid onto each scene, in that image's own coordinates (viewBox 1000 wide).
// They are illustrative shapes, not data: a forecast with its band, three distributions over three
// towers, a network over rooftops, and flows that narrow as they reach the city (exergy).
import { line, curveCatmullRom, curveBasis } from 'd3-shape';
import { scenes, type Scene } from './scenes.js';

export type Mark = { d: string; kind: 'stroke' | 'fill' | 'dash' | 'node' | 'plate' };

const vbH = (id: Scene['id']) => {
	const s = scenes.find((x) => x.id === id)!;
	return Math.round((1000 * s.size[1]) / s.size[0]);
};
export const viewBoxFor = (id: Scene['id']) => `0 0 1000 ${vbH(id)}`;

function rand(seed: number) {
	let s = seed;
	return () => {
		s = (s * 16807) % 2147483647;
		return (s - 1) / 2147483646;
	};
}

function building(): Mark[] {
	const r = rand(7);
	const pts: [number, number][] = [];
	for (let i = 0; i <= 26; i++) {
		const x = 90 + i * 18.5;
		const y = 205 - 34 * Math.sin(i / 3.1) - 18 * Math.sin(i / 1.3) + (r() - 0.5) * 16;
		pts.push([x, y]);
	}
	const last = pts[pts.length - 1];
	const fut: [number, number][] = [last];
	const up: [number, number][] = [];
	const lo: [number, number][] = [];
	for (let i = 1; i <= 20; i++) {
		const x = last[0] + i * 19;
		const y = 205 - 34 * Math.sin((26 + i) / 3.1) - 10 * Math.sin((26 + i) / 1.3);
		const w = 6 + i * 2.6;
		fut.push([x, y]);
		up.push([x, y - w]);
		lo.push([x, y + w]);
	}
	const l = line().curve(curveCatmullRom);
	const band = `M${last[0]},${last[1]} ${up.map((p) => `L${p[0]},${p[1]}`).join(' ')} ${lo
		.reverse()
		.map((p) => `L${p[0]},${p[1]}`)
		.join(' ')} Z`;
	return [
		{ d: band, kind: 'fill' },
		{ d: l(pts)!, kind: 'stroke' },
		{ d: l(fut)!, kind: 'dash' },
		{ d: `M${last[0]},128 V284`, kind: 'dash' }
	];
}

function gauss(cx: number, base: number, sd: number, h: number) {
	const pts: [number, number][] = [];
	for (let i = -3.2; i <= 3.2001; i += 0.2) pts.push([cx + i * sd, base - h * Math.exp(-(i * i) / 2)]);
	return pts;
}

function block(): Mark[] {
	const l = line().curve(curveBasis);
	const out: Mark[] = [];
	const towers = [
		{ cx: 246, base: 236, sd: 20, h: 70 },
		{ cx: 438, base: 244, sd: 34, h: 52 },
		{ cx: 742, base: 252, sd: 14, h: 88 }
	];
	for (const t of towers) {
		const p = gauss(t.cx, t.base, t.sd, t.h);
		out.push({ d: l(p)! + ` L${p[p.length - 1][0]},${t.base} L${p[0][0]},${t.base} Z`, kind: 'fill' });
		out.push({ d: l(p)!, kind: 'stroke' });
		out.push({ d: `M${t.cx - 3.4 * t.sd},${t.base} H${t.cx + 3.4 * t.sd}`, kind: 'dash' });
	}
	return out;
}

function district(): Mark[] {
	const n: [number, number][] = [
		[392, 248], [500, 246], [633, 246], [758, 246], [542, 292], [708, 321], [417, 350],
		[883, 300], [167, 300], [117, 342], [250, 408], [617, 404], [892, 392], [300, 214], [560, 178]
	];
	const e: [number, number][] = [
		[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [3, 7], [5, 7], [4, 6], [0, 6], [6, 10], [8, 9],
		[8, 0], [9, 10], [10, 11], [11, 5], [7, 12], [12, 11], [13, 0], [13, 8], [14, 1], [14, 2]
	];
	const out: Mark[] = e.map(([a, b]) => ({ d: `M${n[a][0]},${n[a][1]} L${n[b][0]},${n[b][1]}`, kind: 'stroke' as const }));
	const plants = new Set([4, 11, 8]);
	n.forEach((p, i) => {
		const r = plants.has(i) ? 6 : 3.2;
		out.push({
			d: plants.has(i)
				? `M${p[0] - r},${p[1] - r} h${2 * r} v${2 * r} h${-2 * r} Z`
				: `M${p[0] - r},${p[1]} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`,
			kind: 'node'
		});
	});
	return out;
}

function taper(p0: [number, number], c: [number, number], p1: [number, number], w0: number) {
	const left: [number, number][] = [];
	const right: [number, number][] = [];
	for (let i = 0; i <= 40; i++) {
		const t = i / 40;
		const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0];
		const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1];
		const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]);
		const dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
		const L = Math.hypot(dx, dy) || 1;
		const w = (w0 * (1 - 0.88 * t)) / 2;
		left.push([x - (dy / L) * w, y + (dx / L) * w]);
		right.push([x + (dy / L) * w, y - (dx / L) * w]);
	}
	return `M${left.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L')} L${right
		.reverse()
		.map((p) => p.map((v) => v.toFixed(1)).join(','))
		.join(' L')} Z`;
}

function city(): Mark[] {
	const core: [number, number] = [358, 312];
	return [
		{ d: taper([930, 150], [700, 120], core, 64), kind: 'fill' },
		{ d: taper([880, 610], [640, 520], core, 48), kind: 'fill' },
		{ d: taper([60, 600], [160, 380], core, 40), kind: 'fill' },
		{ d: taper([120, 60], [300, 120], core, 30), kind: 'fill' },
		{ d: `M${core[0] - 7},${core[1]} a7,7 0 1,0 14,0 a7,7 0 1,0 -14,0`, kind: 'node' }
	];
}

export const marks: Record<Scene['id'], Mark[]> = {
	room: [],
	building: building(),
	block: block(),
	district: district(),
	city: city()
};
