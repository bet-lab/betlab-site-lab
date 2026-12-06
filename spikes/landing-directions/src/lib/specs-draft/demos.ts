// Draft: drawing helpers for the glossary's looping demos (Demo.svelte). Pure functions, so every
// demo draws the same source picture the same way and the differences between terms stand out.
import type { Attachment } from 'svelte/attachments';

/** Runs `frame(seconds)` on every animation frame while the element is on screen. */
export function ticker(frame: (t: number) => void): Attachment<HTMLElement> {
	return (node) => {
		let raf = 0;
		let on = false;
		// Once removed, a frame or an observer callback already queued must not start the loop again.
		let alive = true;
		const t0 = performance.now();
		const step = (now: number) => {
			if (!alive || !on) return;
			frame((now - t0) / 1000);
			raf = requestAnimationFrame(step);
		};
		const io = new IntersectionObserver(([e]) => {
			if (!alive) return;
			if (e.isIntersecting && !on) {
				on = true;
				raf = requestAnimationFrame(step);
			} else if (!e.isIntersecting && on) {
				on = false;
				cancelAnimationFrame(raf);
			}
		});
		io.observe(node);
		return () => {
			alive = false;
			on = false;
			io.disconnect();
			cancelAnimationFrame(raf);
		};
	};
}

/** Marks the element `data-off` while it is off screen (its CSS animations pause there). */
export const onScreen: Attachment<HTMLElement> = (node) => {
	const io = new IntersectionObserver(([e]) => node.toggleAttribute('data-off', !e.isIntersecting));
	io.observe(node);
	return () => io.disconnect();
};

const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * A pretend scroll position over time, 0 (top) to 1 (bottom), for the scroll demos: down to 0.55,
 * a pause, down to the end, a pause, back up to 0.3 (to show what reverses), then to the top.
 */
const SCROLL: [number, number][] = [
	[0, 0],
	[1.2, 0.55],
	[2.6, 0.55],
	[3.4, 1],
	[4.0, 1],
	[5.4, 0.3],
	[6.0, 0.3],
	[7.0, 0],
	[7.6, 0]
];
export const SCROLL_PERIOD = 7.6;
export function scrollAt(t: number): number {
	const u = t % SCROLL_PERIOD;
	for (let i = 1; i < SCROLL.length; i++) {
		const [t1, p1] = SCROLL[i];
		const [t0, p0] = SCROLL[i - 1];
		if (u <= t1) return lerp(p0, p1, smooth((u - t0) / (t1 - t0 || 1)));
	}
	return 0;
}

/** The shared source picture, tone 0 (dark) to 1 (light): a lit sphere in front of a sky gradient. */
export function tone(x: number, y: number): number {
	const sky = 0.82 - 0.5 * y;
	const dx = (x - 0.4) / 0.26;
	const dy = (y - 0.52) / 0.42;
	const r2 = dx * dx + dy * dy;
	if (r2 < 1) {
		const z = Math.sqrt(1 - r2);
		const lit = Math.max(0, -0.55 * dx - 0.5 * dy + 0.67 * z);
		return 0.06 + 0.9 * lit;
	}
	const ground = y > 0.8 ? 0.25 + 0.2 * (1 - y) : sky;
	return Math.min(1, Math.max(0, ground));
}

/** Fits a canvas to its CSS size at the device pixel ratio; returns the context in CSS pixels. */
export function fit(canvas: HTMLCanvasElement): { g: CanvasRenderingContext2D; w: number; h: number } | null {
	const g = canvas.getContext('2d');
	if (!g) return null;
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	const dpr = Math.min(2, window.devicePixelRatio || 1);
	const bw = Math.round(w * dpr);
	const bh = Math.round(h * dpr);
	if (canvas.width !== bw || canvas.height !== bh) {
		canvas.width = bw;
		canvas.height = bh;
	}
	g.setTransform(dpr, 0, 0, dpr, 0, 0);
	return { g, w, h };
}

/** Small seeded random, so stippling and grain look the same on every load. */
export function rng(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let r = Math.imul(s ^ (s >>> 15), 1 | s);
		r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
		return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
	};
}

const PAPER = '#f1ede4';
const INK = '#1d2026';

export function drawHalftone(c: HTMLCanvasElement, ink = INK, paper = PAPER) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	g.fillStyle = paper;
	g.fillRect(0, 0, w, h);
	g.fillStyle = ink;
	const cell = 7;
	for (let y = cell / 2; y < h; y += cell)
		for (let x = cell / 2; x < w; x += cell) {
			const r = (cell / 2) * 1.12 * Math.sqrt(1 - tone(x / w, y / h));
			if (r < 0.25) continue;
			g.beginPath();
			g.arc(x, y, r, 0, Math.PI * 2);
			g.fill();
		}
}

export function drawStipple(c: HTMLCanvasElement) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	g.fillStyle = PAPER;
	g.fillRect(0, 0, w, h);
	g.fillStyle = INK;
	const rand = rng(7);
	const n = Math.round(w * h * 0.32);
	for (let i = 0; i < n; i++) {
		const x = rand() * w;
		const y = rand() * h;
		if (rand() > Math.pow(1 - tone(x / w, y / h), 1.3) * 0.55) continue;
		g.beginPath();
		g.arc(x, y, 0.95, 0, Math.PI * 2);
		g.fill();
	}
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export function drawDither(c: HTMLCanvasElement) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	g.fillStyle = PAPER;
	g.fillRect(0, 0, w, h);
	g.fillStyle = INK;
	const px = 3;
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const v = tone((i * px) / w, (j * px) / h);
			if (v < (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16) g.fillRect(i * px, j * px, px, px);
		}
}

const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export function drawDuotone(c: HTMLCanvasElement, dark = '#1b2a5c', light = '#f2b45a') {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const a = hex(dark);
	const b = hex(light);
	const px = 2;
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const v = tone((i * px) / w, (j * px) / h);
			g.fillStyle = `rgb(${a.map((x, k) => Math.round(lerp(x, b[k], v))).join(' ')})`;
			g.fillRect(i * px, j * px, px, px);
		}
}

/** A smooth grey render of the source with fresh film grain on top. */
export function drawGrain(c: HTMLCanvasElement, seed: number) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const px = 2;
	const rand = rng(seed);
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const v = tone((i * px) / w, (j * px) / h) * 225 + 20 + (rand() - 0.5) * 46;
			const k = Math.max(0, Math.min(255, Math.round(v)));
			g.fillStyle = `rgb(${k} ${k} ${k})`;
			g.fillRect(i * px, j * px, px, px);
		}
}

export type Particle = { x: number; y: number; vx: number; vy: number };

/** A direction at every point, from a few layered sines — a stand-in for noise. */
export function fieldAngle(x: number, y: number, t: number): number {
	return (
		Math.sin(x * 3.1 + t * 0.3) * 1.2 + Math.cos(y * 4.3 - t * 0.2) * 1.1 + Math.sin((x + y) * 2.2) * 0.7
	);
}

export function seedParticles(n: number, seed = 3): Particle[] {
	const rand = rng(seed);
	return Array.from({ length: n }, () => ({ x: rand(), y: rand(), vx: 0, vy: 0 }));
}

/** Particle system: points drift on the field and wrap around; drawn as dots. */
export function stepParticles(c: HTMLCanvasElement, ps: Particle[], t: number, trails: boolean) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	if (trails) {
		g.fillStyle = 'rgb(16 20 26 / 0.09)';
		g.fillRect(0, 0, w, h);
	} else {
		g.fillStyle = '#10141a';
		g.fillRect(0, 0, w, h);
	}
	g.fillStyle = trails ? 'rgb(150 205 255 / 0.85)' : 'rgb(235 240 246 / 0.9)';
	for (const p of ps) {
		const a = fieldAngle(p.x, p.y, t);
		p.vx = lerp(p.vx, Math.cos(a) * 0.0016, 0.08);
		p.vy = lerp(p.vy, Math.sin(a) * 0.0016, 0.08);
		p.x = (p.x + p.vx + 1) % 1;
		p.y = (p.y + p.vy + 1) % 1;
		g.fillRect(p.x * w, p.y * h, trails ? 1.2 : 1.6, trails ? 1.2 : 1.6);
	}
}

/** Gradient (luma) wipe: each cell changes scene when a moving threshold passes its map value. */
export function drawGradientWipe(c: HTMLCanvasElement, t: number) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const u = (t % 5) / 5;
	// Threshold: up 0→1 in the first half, back down in the second, with holds at the ends.
	const k = u < 0.5 ? smooth(Math.min(1, Math.max(0, (u - 0.08) / 0.34))) : 1 - smooth(Math.min(1, Math.max(0, (u - 0.58) / 0.34)));
	const px = 4;
	for (let j = 0; j * px < h; j++)
		for (let i = 0; i * px < w; i++) {
			const x = (i * px) / w;
			const y = (j * px) / h;
			// The map: far (top) first, with a soft cloud-like wobble.
			const m = Math.min(1, Math.max(0, 0.15 + 0.7 * y + 0.12 * Math.sin(x * 9 + y * 4) * Math.cos(y * 7 - x * 3)));
			const b = m < k * 1.15 - 0.05;
			const v = tone(x, y);
			if (b) {
				const q = Math.round(lerp(40, 236, v));
				g.fillStyle = `rgb(${q} ${Math.round(q * 0.92)} ${Math.round(q * 0.8)})`;
			} else {
				const q = Math.round(lerp(18, 120, 1 - v));
				g.fillStyle = `rgb(${Math.round(q * 0.6)} ${Math.round(q * 0.8)} ${q + 40})`;
			}
			g.fillRect(i * px, j * px, px, px);
		}
}

// ── Timed paths for the scroll, type and camera demos ───────────────────────────────────────────

type Ease = (x: number) => number;
const linear: Ease = (x) => x;
const easeOut: Ease = (x) => 1 - Math.pow(1 - x, 3);
/** A key: [time, value, easing of the segment that ends at this key (smooth by default)]. */
type Key = [number, number, Ease?];

/** Value of a keyed path at time t; the path loops every last key's time. */
function keyed(keys: Key[], t: number): number {
	const period = keys[keys.length - 1][0];
	const u = ((t % period) + period) % period;
	for (let i = 1; i < keys.length; i++) {
		const [t1, v1, e = smooth] = keys[i];
		const [t0, v0] = keys[i - 1];
		if (u <= t1) return lerp(v0, v1, e(Math.min(1, Math.max(0, (u - t0) / (t1 - t0 || 1)))));
	}
	return keys[keys.length - 1][1];
}

/** Hold: the thumb moves down at one steady speed, waits, then goes back to the top. */
const HOLD_SCROLL: Key[] = [
	[0, 0],
	[0.5, 0],
	[5.1, 1, linear],
	[5.8, 1],
	[7.0, 0],
	[7.5, 0]
];
export const holdScrollAt = (t: number) => keyed(HOLD_SCROLL, t);
/** The scroll range over which the sequence holds still. */
export const HOLD_SPAN: [number, number] = [0.36, 0.64];
/** Sequence progress for a scroll position: half, a hold while the scroll goes on, the rest. */
export function holdProgress(p: number): number {
	const [a, b] = HOLD_SPAN;
	if (p < a) return (p / a) * 0.5;
	if (p < b) return 0.5;
	return 0.5 + ((p - b) / (1 - b)) * 0.5;
}

/** Smooth scroll: wheel notches over time ([time, distance]); six down, a pause, six up. */
const WHEEL_STEP = 0.14;
const WHEEL: [number, number][] = [
	...[0.4, 0.72, 1.04, 1.36, 1.68, 2.0].map((s): [number, number] => [s, WHEEL_STEP]),
	...[3.6, 3.92, 4.24, 4.56, 4.88, 5.2].map((s): [number, number] => [s, -WHEEL_STEP])
];
const WHEEL_PERIOD = 6.4;
/** The furthest the wheel takes the page, in screens. */
export const WHEEL_MAX = WHEEL_STEP * 6;
/** Page position in screens: as the wheel sets it (jumps per notch) and eased toward it. */
export function wheelAt(t: number): { stepped: number; smooth: number } {
	const u = t % WHEEL_PERIOD;
	let stepped = 0;
	let eased = 0;
	for (const [s, d] of WHEEL)
		if (s <= u) {
			stepped += d;
			eased += d * (1 - Math.exp(-(u - s) * 5));
		}
	return { stepped, smooth: eased };
}

/** Snap: free scrolls that stop between sections, each followed by a settle onto a section edge. */
const SNAP: Key[] = [
	[0, 0],
	[0.5, 0],
	[1.2, 0.62, easeOut],
	[1.35, 0.62],
	[1.85, 1],
	[2.6, 1],
	[3.1, 1.3, easeOut],
	[3.25, 1.3],
	[3.7, 1],
	[4.3, 1],
	[5.0, 1.7, easeOut],
	[5.15, 1.7],
	[5.65, 2],
	[6.4, 2],
	[7.2, 0.4, easeOut],
	[7.35, 0.4],
	[7.85, 0],
	[8.4, 0]
];
/** Page position in sections (0–2). */
export const snapAt = (t: number) => keyed(SNAP, t);

/** Typewriter: when each character lands, with a small uneven rhythm like real typing. */
export function typeTimes(text: string, start = 0.5): number[] {
	const rand = rng(11);
	let s = start;
	return [...text].map((ch) => {
		const at = s;
		s += 0.055 + 0.06 * rand() + (ch === ' ' ? 0.05 : 0);
		return at;
	});
}
const TYPE_PERIOD = 6;
const TYPE_HOLD = 4.4;
const TYPE_ERASE = 0.03;
/** Characters on screen at time t, and whether the caret is moving (typing or erasing). */
export function typedAt(t: number, times: number[]): { n: number; active: boolean } {
	const u = t % TYPE_PERIOD;
	const n = times.length;
	if (u < TYPE_HOLD) {
		const k = times.filter((s) => s <= u).length;
		return { n: k, active: u >= times[0] - 0.05 && u < times[n - 1] + 0.2 };
	}
	const gone = Math.floor((u - TYPE_HOLD) / TYPE_ERASE);
	return gone < n ? { n: n - gone, active: true } : { n: 0, active: false };
}

/** Variable font: weight 100→900, then width 100→125→62, then back, with short holds. */
const AX_T = [0, 0.3, 1.5, 1.8, 2.8, 3.1, 4.3, 4.6, 5.6, 5.9, 6.9];
const WGHT = [100, 100, 900, 900, 900, 900, 900, 900, 100, 100, 100];
const WDTH = [100, 100, 100, 100, 125, 125, 62, 62, 62, 62, 100];
export function axesAt(t: number): { wght: number; wdth: number } {
	return {
		wght: keyed(AX_T.map((s, i): Key => [s, WGHT[i]]), t),
		wdth: keyed(AX_T.map((s, i): Key => [s, WDTH[i]]), t)
	};
}

/**
 * Camera demos: two halves of 3.2 s, the camera move (mode 0) then its look-alike (mode 1: zoom
 * for dolly, pan for truck); each goes 0→1, holds, and comes back to 0 before the switch.
 */
const CAM: Key[] = [
	[0, 0],
	[0.3, 0],
	[1.6, 1],
	[2.2, 1],
	[3.0, 0],
	[3.2, 0]
];
export function camAt(t: number): { mode: 0 | 1; k: number } {
	const u = t % 6.4;
	return { mode: u < 3.2 ? 0 : 1, k: keyed(CAM, u % 3.2) };
}

/**
 * Fly-through: the camera travels down a street of towers; each tower grows as it nears and
 * slides off the side of the frame as it is passed. Distance fades into the sky colour.
 */
export function drawFlyThrough(c: HTMLCanvasElement, t: number) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const sky = g.createLinearGradient(0, 0, 0, h);
	sky.addColorStop(0, '#1c2a3a');
	sky.addColorStop(1, '#2f4458');
	g.fillStyle = sky;
	g.fillRect(0, 0, w, h);
	const hy = h * 0.56;
	g.fillStyle = '#0f1720';
	g.fillRect(0, hy, w, h - hy);

	const focal = h * 0.9;
	const camZ = t * 7;
	const camX = 0.5 * Math.sin(t * 0.45);
	const camY = 1.4;
	const far = 70;
	const px = (x: number, z: number) => w / 2 + ((x - camX) * focal) / z;
	const py = (y: number, z: number) => hy + ((camY - y) * focal) / z;
	const fog = (z: number) => Math.min(1, Math.max(0, (z - 6) / (far - 6)));
	const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((x, i) => Math.round(lerp(x, b[i], k))).join(' ')})`;
	const SKY = [46, 66, 86];

	// Centre-line dashes on the road, every 4 units.
	g.fillStyle = 'rgb(244 231 200 / 0.55)';
	for (let k = Math.floor(camZ / 4); k * 4 - camZ < far; k++) {
		const z0 = k * 4 - camZ;
		const z1 = z0 + 1.6;
		if (z1 < 0.6) continue;
		const a = Math.max(0.6, z0);
		g.beginPath();
		g.moveTo(px(-0.08, a), py(0, a));
		g.lineTo(px(0.08, a), py(0, a));
		g.lineTo(px(0.08, z1), py(0, z1));
		g.lineTo(px(-0.08, z1), py(0, z1));
		g.fill();
	}

	// Towers on both sides, every 6 units, drawn far to near.
	type Tower = { x0: number; x1: number; z0: number; z1: number; top: number; side: number };
	const towers: Tower[] = [];
	for (let k = Math.floor(camZ / 6); k * 6 - camZ < far; k++)
		for (const side of [-1, 1]) {
			const r = rng(k * 2 + (side > 0 ? 1 : 0) + 1000);
			const z0 = k * 6 - camZ + (side > 0 ? 3 : 0);
			const depth = 2.2 + 1.6 * r();
			if (z0 + depth < 0.5) continue;
			const inner = 2.2 + 0.8 * r();
			const width = 1.6 + 1.4 * r();
			const top = 3 + 7 * r();
			towers.push({
				x0: side * inner,
				x1: side * (inner + width),
				z0,
				z1: z0 + depth,
				top,
				side
			});
		}
	towers.sort((a, b) => b.z0 - a.z0);
	for (const tw of towers) {
		const zn = Math.max(0.5, tw.z0);
		// Street-facing side: from the near edge to the far edge.
		g.fillStyle = mix([26, 34, 44], SKY, fog(tw.z1));
		g.beginPath();
		g.moveTo(px(tw.x0, zn), py(0, zn));
		g.lineTo(px(tw.x0, zn), py(tw.top, zn));
		g.lineTo(px(tw.x0, tw.z1), py(tw.top, tw.z1));
		g.lineTo(px(tw.x0, tw.z1), py(0, tw.z1));
		g.fill();
		// Front face, with a few lit windows.
		if (tw.z0 < 0.5) continue;
		const l = px(Math.min(tw.x0, tw.x1), zn);
		const r = px(Math.max(tw.x0, tw.x1), zn);
		const top = py(tw.top, zn);
		const bot = py(0, zn);
		g.fillStyle = mix([58, 74, 92], SKY, fog(zn));
		g.fillRect(l, top, r - l, bot - top);
		const k = 1 - fog(zn);
		if (k <= 0.05) continue;
		g.fillStyle = `rgb(244 231 200 / ${0.75 * k})`;
		const cw = (r - l) / 4;
		const ch = (bot - top) / Math.round(tw.top * 1.4);
		for (let yy = top + ch * 0.4; yy < bot - ch; yy += ch)
			for (let xx = l + cw * 0.4; xx < r - cw * 0.5; xx += cw) g.fillRect(xx, yy, cw * 0.4, ch * 0.4);
	}
}

/**
 * Orbit: the camera circles a tower once every 12 s, looking down a little, so each side comes
 * into view in turn; the far hills slide the other way, as they do when a camera goes round.
 * Drawn by projecting the box by hand (CSS 3D is flattened by some renderers).
 */
export function drawOrbit(c: HTMLCanvasElement, t: number) {
	const f = fit(c);
	if (!f) return;
	const { g, w, h } = f;
	const th = ((t % 12) / 12) * Math.PI * 2;
	const hy = h * 0.66;
	const sky = g.createLinearGradient(0, 0, 0, hy);
	sky.addColorStop(0, '#efe6d6');
	sky.addColorStop(1, '#d9cdb8');
	g.fillStyle = sky;
	g.fillRect(0, 0, w, hy);

	// Far hills: one turn of the camera slides them by three tiles.
	const tile = w * 0.4;
	const off = (((th / (Math.PI * 2)) * 3 * tile) % tile) - tile;
	g.fillStyle = '#cdbfa6';
	g.fillRect(0, h * 0.57, w, hy - h * 0.57);
	for (let x = off; x < w + tile; x += tile)
		for (const [dx, rx, ry, col] of [
			[0.2, 0.22, 0.09, '#cdbfa6'],
			[0.62, 0.14, 0.06, '#c2b398']
		] as const) {
			g.fillStyle = col;
			g.beginPath();
			g.ellipse(x + dx * tile, h * 0.57, rx * w, ry * w, 0, Math.PI, 0);
			g.fill();
		}
	g.fillStyle = '#bfb199';
	g.fillRect(0, hy, w, h - hy);

	// Camera: world turned by th about the tower's axis, tilted 14° down, 6 units away.
	const cx = w / 2;
	const cy = h * 0.7;
	const focal = w * 0.66;
	const tilt = (14 * Math.PI) / 180;
	const view = (x: number, y: number, z: number): [number, number, number] => {
		const x1 = x * Math.cos(th) + z * Math.sin(th);
		const z1 = -x * Math.sin(th) + z * Math.cos(th);
		return [x1, y * Math.cos(tilt) + z1 * Math.sin(tilt), -y * Math.sin(tilt) + z1 * Math.cos(tilt) + 6];
	};
	const proj = ([x, y, z]: [number, number, number]): [number, number] => [cx + (focal * x) / z, cy - (focal * y) / z];

	// Shadow on the ground.
	g.save();
	g.translate(cx, h * 0.69);
	g.scale(1, 0.2);
	const sh = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.22);
	sh.addColorStop(0, 'rgb(29 32 38 / 0.3)');
	sh.addColorStop(1, 'rgb(29 32 38 / 0)');
	g.fillStyle = sh;
	g.beginPath();
	g.arc(0, 0, w * 0.22, 0, Math.PI * 2);
	g.fill();
	g.restore();

	// The tower: 2 × 2 wide, 2.7 high. Each face: four corners (bottom-left, bottom-right,
	// top-right, top-left as seen from outside), its outward normal, a fill and its marks.
	const H = 2.7;
	type P3 = [number, number, number];
	type Face = { pts: P3[]; n: P3; fill: string; marks?: (q: (u: number, v: number) => [number, number]) => void };
	const quad = (q: (u: number, v: number) => [number, number], u0: number, v0: number, u1: number, v1: number) => {
		const a = q(u0, v0);
		const b = q(u1, v0);
		const d = q(u1, v1);
		const e = q(u0, v1);
		g.beginPath();
		g.moveTo(a[0], a[1]);
		g.lineTo(b[0], b[1]);
		g.lineTo(d[0], d[1]);
		g.lineTo(e[0], e[1]);
		g.fill();
	};
	const faces: Face[] = [
		{
			pts: [[-1, 0, -1], [1, 0, -1], [1, H, -1], [-1, H, -1]],
			n: [0, 0, -1],
			fill: '#2a2f37',
			marks: (q) => {
				g.fillStyle = '#f4e7c8';
				for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) quad(q, (i + 0.3) / 6, (j + 0.25) / 9, (i + 0.75) / 6, (j + 0.7) / 9);
			}
		},
		{
			pts: [[1, 0, -1], [1, 0, 1], [1, H, 1], [1, H, -1]],
			n: [1, 0, 0],
			fill: '#4a515c',
			marks: (q) => {
				g.fillStyle = '#343a43';
				for (let i = 0; i < 8; i++) quad(q, (i + 0.72) / 8, 0, (i + 0.95) / 8, 1);
			}
		},
		{
			pts: [[1, 0, 1], [-1, 0, 1], [-1, H, 1], [1, H, 1]],
			n: [0, 0, 1],
			fill: '#3a414b',
			marks: (q) => {
				g.fillStyle = '#9fb0c0';
				quad(q, 0.36, 0, 0.64, 1);
			}
		},
		{
			pts: [[-1, 0, 1], [-1, 0, -1], [-1, H, -1], [-1, H, 1]],
			n: [-1, 0, 0],
			fill: '#4a515c',
			marks: (q) => {
				g.fillStyle = '#6b7380';
				for (let j = 0; j < 9; j++) quad(q, 0, (j + 0.8) / 9, 1, (j + 1) / 9);
			}
		},
		{ pts: [[-1, H, -1], [1, H, -1], [1, H, 1], [-1, H, 1]], n: [0, 1, 0], fill: '#8a929e' }
	];
	const shown = faces
		.map((fc) => {
			const vs = fc.pts.map((p) => view(...p));
			const mid = vs.reduce((s, v) => [s[0] + v[0] / 4, s[1] + v[1] / 4, s[2] + v[2] / 4] as P3, [0, 0, 0] as P3);
			const o = view(0, 0, 0);
			const tip = view(fc.n[0], fc.n[1], fc.n[2]);
			const n = [tip[0] - o[0], tip[1] - o[1], tip[2] - o[2]];
			return { fc, vs, mid, facing: n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0 };
		})
		.filter((x) => x.facing)
		.sort((a, b) => b.mid[2] - a.mid[2]);
	for (const { fc, vs } of shown) {
		const s = vs.map(proj);
		g.fillStyle = fc.fill;
		g.beginPath();
		s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
		g.fill();
		if (fc.marks) {
			// A point on the face at (u across, v up), projected.
			const [a, b, , d] = fc.pts;
			fc.marks((u, v) =>
				proj(view(a[0] + (b[0] - a[0]) * u, a[1] + (d[1] - a[1]) * v, a[2] + (b[2] - a[2]) * u))
			);
		}
	}
}
