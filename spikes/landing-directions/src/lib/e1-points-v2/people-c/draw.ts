// The drawing of the lab in section, in dots on one grid: what the section cuts (walls, floors, the
// roof) is filled solid with dots, as a section's cut is filled in ink; the ground is a line with the
// earth stippled below it, thinning with depth; footings under every wall; the grid lines of the
// structure and one chain of equal dimensions over the roof. Every room is lit by its own lamp
// (light.ts) and has a few motes of light drifting up through it.
import { field, hash, shade, tone, type Box, type RGB } from './light.js';

const INK: RGB = [235, 230, 220];
const GLASS: RGB = [143, 178, 201];

export type Plan = {
	/** CSS px of the whole canvas */
	w: number;
	h: number;
	/** the building's outer box: its outer walls, its lowest floor and its top slab */
	box: Box;
	/** the rooms, inside the walls */
	rooms: Box[];
	/** bays across (one roof tooth each) */
	cols: number;
	/** the grid step of the dots (CSS px) */
	cell: number;
	/** the drawing's details (grid lines, dimensions): off for the small copy */
	fine: boolean;
};

const layer = (w: number, h: number, dpr: number) => {
	const c = document.createElement('canvas');
	c.width = Math.max(1, Math.round(w * dpr));
	c.height = Math.max(1, Math.round(h * dpr));
	const g = c.getContext('2d')!;
	g.scale(dpr, dpr);
	return { c, g };
};

const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
	g.moveTo(x + r, y);
	g.arc(x, y, r, 0, Math.PI * 2);
};

const inside = (b: Box, x: number, y: number) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;

/** Where the roof's teeth rise: their height for a bay of this width. */
export const roofRise = (bay: number) => Math.round(Math.min(110, Math.max(44, bay * 0.2)));

/** The still part of the drawing: everything but the light. */
export const drawBuilding = (plan: Plan, dpr: number) => {
	const { w, h, box, rooms, cols, cell: c, fine } = plan;
	const { c: canvas, g } = layer(w, h, dpr);
	const r = c * 0.4;
	const ox = box.x % c;
	const oy = box.y % c;
	const ground = box.y + box.h;
	const bay = box.w / cols;
	const rise = roofRise(bay);
	const roofTop = box.y - rise;
	const t = Math.max(c * 2.6, 8); // the roof slab
	const isRoom = (x: number, y: number) => rooms.some((b) => inside(b, x, y));

	// the walls inside the outer box, and the floors and the top slab
	const walls: number[] = []; // x of the middle of each wall that goes down to the ground
	const ink = (a: number) => (g.fillStyle = `rgb(${INK[0]} ${INK[1]} ${INK[2]} / ${a})`);

	// the sky: a little night air, thinning upwards
	g.beginPath();
	for (let y = oy; y < ground; y += c)
		for (let x = ox; x < w; x += c) {
			if (inside(box, x, y)) continue;
			const k = hash(Math.round(x / c), Math.round(y / c), 3);
			if (k < 0.022 + 0.03 * (y / ground)) dot(g, x, y, r * 0.8);
		}
	ink(0.16);
	g.fill();

	// what the section cuts
	g.beginPath();
	for (let y = box.y + c / 2; y < ground; y += c)
		for (let x = box.x + c / 2; x < box.x + box.w; x += c) if (!isRoom(x, y)) dot(g, x, y, r);
	ink(0.5);
	g.fill();
	g.beginPath();
	// the roof: a slab along each tooth's slope
	for (let i = 0; i < cols; i++) {
		const xa = box.x + i * bay;
		const xb = xa + bay;
		for (let x = xa + c / 2; x < xb; x += c) {
			const top = box.y - (rise * (x - xa)) / bay;
			for (let y = top + c / 2; y < top + t; y += c) if (y < box.y) dot(g, x, y, r);
		}
	}
	ink(0.6);
	g.fill();

	// the glass of each tooth, upright, and its mullion
	g.beginPath();
	for (let i = 0; i < cols; i++) {
		const xb = box.x + (i + 1) * bay;
		for (let y = roofTop + c; y < box.y; y += c) {
			dot(g, xb - c * 0.5, y, r * 0.7);
			dot(g, xb - c * 1.6, y, r * 0.7);
		}
	}
	g.fillStyle = `rgb(${GLASS[0]} ${GLASS[1]} ${GLASS[2]} / 0.7)`;
	g.fill();

	// the walls that stand on the ground: found from the lowest row of rooms
	const lowest = Math.max(...rooms.map((b) => b.y + b.h));
	const low = rooms.filter((b) => Math.abs(b.y + b.h - lowest) < 1).sort((a, b) => a.x - b.x);
	walls.push((box.x + (low[0]?.x ?? box.x)) / 2);
	for (let i = 0; i < low.length - 1; i++) walls.push((low[i].x + low[i].w + low[i + 1].x) / 2);
	walls.push((box.x + box.w + ((low.at(-1)?.x ?? 0) + (low.at(-1)?.w ?? 0))) / 2);
	const wallW = low.length ? Math.max(c * 2, low[0].x - box.x) : c * 4;

	// footings under the walls
	const stem = Math.max(18, c * 6);
	const foot = Math.max(10, c * 3);
	const footings: Box[] = walls.map((x) => ({ x: x - wallW / 2 - c * 3, y: ground + stem, w: wallW + c * 6, h: foot }));
	const stems: Box[] = walls.map((x) => ({ x: x - wallW / 2, y: ground, w: wallW, h: stem }));
	g.beginPath();
	for (const b of [...footings, ...stems])
		for (let y = b.y + c / 2; y < b.y + b.h; y += c) for (let x = b.x + c / 2; x < b.x + b.w; x += c) dot(g, x, y, r);
	ink(0.5);
	g.fill();

	// the ground: one line across the whole width, the earth stippled below it
	g.beginPath();
	for (let x = ox; x < w; x += c) dot(g, x, ground + c * 0.5, r);
	ink(0.55);
	g.fill();
	g.beginPath();
	const soil = [...footings, ...stems];
	for (let y = ground + c * 1.5; y < h; y += c)
		for (let x = ox; x < w; x += c) {
			if (soil.some((b) => inside(b, x, y))) continue;
			const d = y - ground;
			const k = hash(Math.round(x / c), Math.round(y / c), 7);
			if (k < 0.5 * Math.exp(-d / 38) + 0.06 * Math.max(0, 1 - d / (h - ground))) dot(g, x, y, r * 0.85);
		}
	ink(0.3);
	g.fill();

	if (fine) {
		// the grid lines of the structure, dash and dot, through every wall that stands on the ground
		g.beginPath();
		for (const x of walls) {
			const gx = ox + Math.round((x - ox) / c) * c;
			let k = 0;
			for (let y = roofTop - 30; y < Math.min(h - c, ground + stem + foot + 28); y += c, k++) {
				const m = k % 9;
				if (m < 5 || m === 7) {
					if (inside(box, gx, y) && !isRoom(gx, y)) continue;
					dot(g, gx, y, r * 0.55);
				}
			}
		}
		// one chain of dimensions over the roof: the same span again and again
		const dy = oy + Math.round((roofTop - 20 - oy) / c) * c;
		const x0 = walls[0];
		const x1 = walls.at(-1) ?? x0;
		for (let x = ox + Math.ceil((x0 - ox) / c) * c; x <= x1; x += c) dot(g, x, dy, r * 0.55);
		for (const x of walls) for (let k = -3; k <= 3; k++) dot(g, x + k * c * 0.55, dy + k * c * 0.55, r * 0.6);
		ink(0.34);
		g.fill();
	}
	return canvas;
};

/** The row of lamps of a room: its half length, and the part of the room's width its colours spread over. */
const lamps = (room: Box) => {
	const half = Math.min(room.w * 0.17, 120) * (room.w / room.h > 1.6 ? 1.6 : 1);
	return { half, span: Math.min(0.9, Math.max(0.5, (half * 2) / room.w + 0.36)) };
};

/** The lamp-light of one room, drawn once: the room moves it, brightens it and adds its motes. */
export const drawGlow = (room: Box, light: RGB[], words: Box[], cell: number, dpr: number, seed: number, at = 0.5) => {
	const { c: canvas, g } = layer(room.w, room.h, dpr);
	const r = cell * 0.4;
	const aspect = room.w / room.h;
	const { half, span } = lamps(room);
	// one path per colour and strength step keeps the drawing to a few fills
	const steps = 12;
	const buckets = light.map(() => Array.from({ length: steps }, () => new Path2D()));
	for (let y = cell / 2; y < room.h; y += cell)
		for (let x = cell / 2; x < room.w; x += cell) {
			const i = Math.round(x / cell);
			const j = Math.round(y / cell);
			let a = field(x / room.w, y / room.h, aspect, at) * shade(x, y, words);
			a = a ** 1.3 * (0.8 + 0.4 * hash(i, j, seed));
			if (a < 0.04) continue;
			const k = tone(x / room.w, light.length, hash(i, j, seed + 101), at, span);
			const s = Math.min(steps - 1, Math.floor(a * steps));
			const p = buckets[k][s];
			p.moveTo(x + r, y);
			p.arc(x, y, r, 0, Math.PI * 2);
		}
	light.forEach(([cr, cg, cb], k) =>
		buckets[k].forEach((p, s) => {
			g.fillStyle = `rgb(${cr} ${cg} ${cb} / ${Math.min(1, (s + 0.5) / steps)})`;
			g.fill(p);
		})
	);
	// the lamps themselves: one short row under the ceiling, a length of it in each of the room's colours
	const y = cell * 1.5;
	const mid = room.w * at;
	light.forEach(([cr, cg, cb], k) => {
		g.beginPath();
		for (let x = mid - half; x <= mid + half; x += cell) {
			if (Math.min(light.length - 1, Math.floor(((x - (mid - half)) / (half * 2 + 0.001)) * light.length)) !== k) continue;
			g.moveTo(x + r * 1.1, y);
			g.arc(x, y, r * 1.1, 0, Math.PI * 2);
		}
		g.fillStyle = `rgb(${cr} ${cg} ${cb})`;
		g.fill();
	});
	return canvas;
};

/**
 * The room a person's page opens in, seen from inside: its two walls, its ceiling and its floor cut
 * in section around the light.
 */
export const drawShell = (w: number, h: number, inner: Box, cell: number, dpr: number) => {
	const { c: canvas, g } = layer(w, h, dpr);
	const r = cell * 0.4;
	g.beginPath();
	for (let y = cell / 2; y < h; y += cell)
		for (let x = cell / 2; x < w; x += cell) if (!inside(inner, x, y)) dot(g, x, y, r);
	g.fillStyle = `rgb(${INK[0]} ${INK[1]} ${INK[2]} / 0.42)`;
	g.fill();
	return canvas;
};

export type Mote = { x: number; y: number; v: number; phase: number; pick: number; size: number };

/** The motes of a room: points of its light that rise slowly from the floor and fade under the ceiling. */
export const seedMotes = (room: Box, n: number, seed: number): Mote[] =>
	Array.from({ length: n }, (_, i) => ({
		x: hash(i, 1, seed) * room.w,
		y: hash(i, 2, seed) * room.h,
		v: 5 + 9 * hash(i, 3, seed),
		phase: hash(i, 4, seed) * Math.PI * 2,
		pick: hash(i, 5, seed),
		size: 0.8 + 0.7 * hash(i, 6, seed)
	}));

/**
 * Moves the motes on by dt seconds (lift > 1 hurries them) and draws them at the room's place with
 * the given strength. They show in the lamp's light, as dust does, take the colour of the light they
 * are in, and keep their distance from the words as the light does.
 */
export const drawMotes = (
	g: CanvasRenderingContext2D,
	room: Box,
	motes: Mote[],
	light: RGB[],
	cell: number,
	dt: number,
	time: number,
	lift: number,
	strength: number,
	words: Box[],
	at = 0.5
) => {
	const r = cell * 0.42;
	const aspect = room.w / room.h;
	const { span } = lamps(room);
	for (const m of motes) {
		m.y -= m.v * lift * dt;
		m.x += Math.sin(time * 0.6 + m.phase) * 4 * dt;
		if (m.y < 2) {
			m.y = room.h - 2;
			m.x = hash(Math.round(time * 1000), m.phase * 1000, 9) * room.w;
		}
		if (m.x < 2) m.x = room.w - 2;
		if (m.x > room.w - 2) m.x = 2;
	}
	for (let k = 0; k < light.length; k++) {
		const [cr, cg, cb] = light[k];
		g.fillStyle = `rgb(${cr} ${cg} ${cb})`;
		for (const m of motes) {
			const u = m.x / room.w;
			if (tone(u, light.length, m.pick, at, span) !== k) continue;
			const v = m.y / room.h;
			const lit = 0.12 + 0.88 * Math.min(1, field(u, v, aspect, at) * 1.7);
			const a = strength * lit * Math.min(1, v / 0.18) * Math.min(1, (1 - v) / 0.12) * shade(m.x, m.y, words, 18);
			if (a < 0.02) continue;
			g.globalAlpha = Math.min(1, a);
			g.beginPath();
			g.arc(room.x + m.x, room.y + m.y, r * m.size, 0, Math.PI * 2);
			g.fill();
		}
	}
	g.globalAlpha = 1;
};
