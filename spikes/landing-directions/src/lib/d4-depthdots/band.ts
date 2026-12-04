// The band between two clouds: a thick ribbon of dots that leaves from real dots of the first cloud
// and lands on real dots of the next. The ribbon is woven of lanes — parallel streamlines across its
// width, a few layers deep — so it reads as one flowing sheet, not a spray. Only the centre line is
// shared (two cubic segments per transition); every dot keeps its own lane.
import { brightAround, mulberry32, pointNear, type Cloud } from './cloud.js';
import type { BandData } from './gl.js';
import type { Vec3 } from './scenes.js';

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Depth range (cloud camera space) the band may leave from or land on: not the far sky line. */
export const ANCHOR_Z: [number, number] = [3.2, 9.5];

/**
 * Centre line: two cubic segments, from a dot of the first cloud through `mid` (in front of the
 * camera halfway through the transition) to a dot of the next. The tangent at `mid` runs from the
 * start to the end, so the band sweeps across the frame instead of diving at the lens.
 */
export function bandCurve(
	a: Cloud,
	oa: Vec3,
	src: [number, number],
	b: Cloud,
	ob: Vec3,
	dst: [number, number],
	mid: Vec3
): Vec3[] {
	const p0 = add(oa, pointNear(a, src[0], src[1], ANCHOR_Z[0], ANCHOR_Z[1]));
	const p6 = add(ob, pointNear(b, dst[0], dst[1], ANCHOR_Z[0], ANCHOR_Z[1]));
	const sub = (x: Vec3, y: Vec3): Vec3 => [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
	const len = (x: Vec3) => Math.hypot(x[0], x[1], x[2]);
	const along = sub(p6, p0);
	const t: Vec3 = along.map((x) => x / Math.max(1e-6, len(along))) as Vec3;
	const l1 = len(sub(mid, p0)) / 3, l2 = len(sub(p6, mid)) / 3;
	const lift: Vec3 = [0, 0.35, 0];
	const p1 = add(add(p0, sub(mid, p0).map((x) => x / 3) as Vec3), lift);
	const p2: Vec3 = sub(mid, t.map((x) => x * l1) as Vec3);
	const p4: Vec3 = add(mid, t.map((x) => x * l2) as Vec3);
	const p5 = add(sub(p6, sub(p6, mid).map((x) => x / 3) as Vec3), lift);
	return [p0, p1, p2, mid, p4, p5, p6];
}

/** Saturated warm and cold dots of a cloud: the colours the band may carry. */
function palette(c: Cloud) {
	const warm: number[] = [], cool: number[] = [];
	for (let k = 0; k < c.count; k++) {
		const r = c.col[k * 4], g = c.col[k * 4 + 1], b = c.col[k * 4 + 2];
		const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
		const sat = (mx - mn) / (mx + 1);
		const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
		if (r > b + 40 && sat > 0.38 && lum > 110) warm.push(k);
		else if (b > r + 30 && sat > 0.35 && lum > 45) cool.push(k);
	}
	return { warm, cool };
}

export function buildBand(
	count: number,
	lanes: number,
	a: Cloud,
	oa: Vec3,
	src: [number, number],
	b: Cloud,
	ob: Vec3,
	dst: [number, number],
	seed: number
): BandData {
	const rand = mulberry32(seed);
	const from = brightAround(a, src[0], src[1], 0.14, ANCHOR_Z[0], ANCHOR_Z[1]);
	const to = brightAround(b, dst[0], dst[1], 0.14, ANCHOR_Z[0], ANCHOR_Z[1]);
	const pa = palette(a), pb = palette(b);
	const lane = new Float32Array(count * 4);
	const s = new Float32Array(count * 3);
	const d = new Float32Array(count * 3);
	const colA = new Uint8Array(count * 4);
	const colB = new Uint8Array(count * 4);
	const pick = (list: number[], fallback: number) => (list.length ? list[Math.floor(rand() * list.length)] : fallback);
	// each lane is either warm or cold along its whole length, so the sheet shows coloured threads
	const laneCool = Array.from({ length: lanes }, () => rand() < 0.36);
	for (let i = 0; i < count; i++) {
		const l = Math.floor(rand() * lanes);
		const layer = Math.floor(rand() * 3) - 1;
		lane[i * 4] = rand();
		lane[i * 4 + 1] = ((l + 0.5) / lanes) * 2 - 1;
		lane[i * 4 + 2] = layer + (rand() - 0.5) * 0.35;
		lane[i * 4 + 3] = rand();
		const ka = pick(from, 0), kb = pick(to, 0);
		for (let j = 0; j < 3; j++) {
			s[i * 3 + j] = a.pos[ka * 4 + j] + oa[j];
			d[i * 3 + j] = b.pos[kb * 4 + j] + ob[j];
		}
		const cool = laneCool[l];
		const ca = cool ? pick(pa.cool, ka) : pick(pa.warm, ka);
		const cb = cool ? pick(pb.cool, kb) : pick(pb.warm, kb);
		for (let j = 0; j < 3; j++) {
			colA[i * 4 + j] = a.col[ca * 4 + j];
			colB[i * 4 + j] = b.col[cb * 4 + j];
		}
		colA[i * 4 + 3] = 255;
		colB[i * 4 + 3] = 255;
	}
	return { count, lane, src: s, dst: d, colA, colB };
}
