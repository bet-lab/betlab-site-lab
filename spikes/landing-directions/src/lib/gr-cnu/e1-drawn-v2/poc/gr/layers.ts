// Candidate B of 그린리모델링이란?: the first study of the photograph with heat laid over it (overlay),
// as sheets laid one by one over the same picture of one building. The pictures and the maps that go
// with them — where the windows, the wall and the roof are, and where heat leaves — are that study's,
// read from where it keeps them. What is drawn here is which sheet does what, and the pencil.
import { asset } from '$app/paths';
import { spots } from '../../../overlay/scene.js';

const file = asset as unknown as (path: string) => string;
const at = (name: string) => file(`/sites/gr-cnu/overlay/media/hero/${name}`);

export type Set = 'desk' | 'phone';
export const pictures = (set: Set) => ({
	before: at(`${set}/before.webp`),
	after: at(`${set}/after.webp`),
	mask: at(`${set}/mask.png`),
	heat: at(`${set}/heat.png`)
});

/** A place on the picture the pencil marks: where heat leaves, and once that part is done, what was
 * done there. x and y are percentages of the picture. `fix` is the sheet that mends it. */
export type Mark = { key: string; x: number; y: number; rx: number; ry: number; name: string; done?: string; fix: number; side: 'l' | 'r' | 't' | 'b' };

/** The sizes of the pencil rings, as percentages of the picture's width and height. */
const RING: Record<string, [number, number]> = {
	glass: [2.4, 3.6],
	frame: [2.6, 3.6],
	slab: [4.6, 2.2],
	roof: [5, 2.4],
	wall: [3.2, 3.6],
	door: [3, 5]
};
const PHONE_RING: Record<string, [number, number]> = {
	glass: [6.5, 3.2],
	frame: [6.5, 3.2],
	slab: [11, 1.7],
	roof: [11, 1.9],
	wall: [7, 2.4],
	door: [6, 3]
};
/** What a mended place is called. The frame, the wall and the door say nothing once done. */
const DONE: Record<string, string> = { glass: '단열 창호', slab: '외단열', roof: '옥상 단열' };
const FIX = [1, 2, 3] as const;
const SIDE: Record<string, Mark['side']> = { above: 't', below: 'b', left: 'l', right: 'r' };

export const marks = (set: Set): Mark[] => [
	...spots[set].map((s) => {
		const [rx, ry] = (set === 'desk' ? RING : PHONE_RING)[s.key];
		return { key: s.key, x: s.x, y: s.y, rx, ry, name: s.name, done: DONE[s.key], fix: FIX[s.channel], side: SIDE[s.side] };
	}),
	// the roof's new plant, which only the third sheet brings
	set === 'desk'
		? { key: 'plant', x: 62, y: 15.2, rx: 6, ry: 2.2, name: '', done: '태양광 · 히트펌프', fix: 3, side: 't' as const }
		: { key: 'plant', x: 52, y: 36.6, rx: 16, ry: 1.6, name: '', done: '태양광 · 히트펌프', fix: 3, side: 't' as const }
];

/**
 * One channel of a map as an alpha mask (what a CSS mask reads), at the map's own size: the windows,
 * the wall or the roof of the mask map; the heat of the windows, of the wall's slab edges or of the
 * roof's edge in the heat map. `gain` lifts a faint map.
 */
export async function alpha(src: string, channel: 0 | 1 | 2, gain = 1): Promise<string> {
	const img = new Image();
	img.src = src;
	await img.decode();
	const cv = document.createElement('canvas');
	cv.width = img.naturalWidth;
	cv.height = img.naturalHeight;
	const ctx = cv.getContext('2d', { willReadFrequently: true });
	if (!ctx) throw new Error('no canvas');
	ctx.drawImage(img, 0, 0);
	const data = ctx.getImageData(0, 0, cv.width, cv.height);
	const px = data.data;
	for (let i = 0; i < px.length; i += 4) {
		const a = Math.min(255, px[i + channel] * gain);
		px[i] = px[i + 1] = px[i + 2] = 0;
		px[i + 3] = a;
	}
	ctx.putImageData(data, 0, 0);
	const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/png'));
	if (!blob) throw new Error('no mask');
	return URL.createObjectURL(blob);
}

/** A ring drawn by hand around a place: a little more than once round, not quite closed, not quite round. */
export function ring(cx: number, cy: number, rx: number, ry: number, seed: number) {
	const r = (k: number) => {
		const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
		return v - Math.floor(v);
	};
	const n = 9;
	const turn = 1.16;
	const start = -2.2 + r(0) * 0.6;
	const pts: [number, number][] = [];
	for (let i = 0; i <= n; i++) {
		const t = start + (i / n) * turn * Math.PI * 2;
		const wob = 1 + (r(i + 1) - 0.5) * 0.08 + (i / n) * 0.07;
		pts.push([cx + Math.cos(t) * rx * wob, cy + Math.sin(t) * ry * wob]);
	}
	// a smooth line through the points (Catmull-Rom as cubic Béziers)
	const f = (v: number) => Math.round(v * 10) / 10;
	let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)];
		const p1 = pts[i];
		const p2 = pts[i + 1];
		const p3 = pts[Math.min(pts.length - 1, i + 2)];
		const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
		const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
		d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
	}
	return d;
}
