// The frame put on the canvas: the sheet on the desk, and over it the drawing with what a coloured pencil has added: the
// ways in, the building they come to, and the floor the school is on. It knows nothing of time.
import { place, type Cam } from '../walk/cam.js';
import type { Album } from '../walk/album.js';
import { DESK, ENDS, HERE, SHEETS, WAYS, bent, leadFrom, type Cut, type Point } from './space.js';

export type View = {
	cam: Cam;
	/** How far the photograph of the sheet has given way to plain paper, and all the drawings before it to the last one. */
	plain: number;
	alone: number;
	/** What is said stands left of the first and under the second, in px of the stage: the last drawing ends before it. */
	clear: { left: number; foot: number };
	/** Where names stand on the drawing, in px of the stage, and how firmly: the pencil is thinner there. */
	names: readonly { x: number; y: number; w: number; h: number }[];
	said: number;
	/** How far the ways are drawn, each from where one gets off, and how wide the pencil's line is, in px. */
	ways: number;
	line: number;
	/** How far the building is coloured in, and how strongly. */
	whole: number;
	wash: number;
	/** How far its third floor is. */
	floor: number;
	/** The line from that floor to what is said about it: where it ends, in px across the stage, and how far it is drawn. */
	lead?: { to: number; t: number };
};
export type Painter = {
	/** Fit the canvas to its box. */
	fit(): void;
	/** A picture has come: whatever it needs before it can be drawn is done now, not on the way. */
	came(name: string): void;
	/** False when the picture is not there: the canvas keeps what it showed. */
	draw(v: View): boolean;
	/** The browser let go of the canvas: it is empty until the next drawing. */
	lost(): boolean;
};

/** The page's ground and paper (`--ground`, `--paper`) and the coloured pencil (`--lamp-deep`). */
const GROUND = '#0b1420';
const PAPER = '#efece5';
const COLOUR = [147, 85, 44] as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** What a coloured pencil leaves on rough paper: its colour, thinner here and there. One tile, repeated. */
function grain(): HTMLCanvasElement {
	const n = 192;
	const of = document.createElement('canvas');
	of.width = of.height = n;
	const g = of.getContext('2d');
	if (!g) return of;
	let seed = 7;
	const rnd = () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const raw = Float32Array.from({ length: n * n }, rnd);
	const at = (x: number, y: number) => raw[((y + n) % n) * n + ((x + n) % n)];
	const px = g.createImageData(n, n);
	for (let y = 0; y < n; y++)
		for (let x = 0; x < n; x++) {
			const near = (at(x, y) * 2 + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1) + at(x + 1, y - 1) + at(x - 1, y + 1)) / 8;
			const i = (y * n + x) * 4;
			px.data.set(COLOUR, i);
			px.data[i + 3] = 255 * Math.min(1, Math.max(0.5, 0.9 + (near - 0.5) * 1.5));
		}
	g.putImageData(px, 0, 0);
	return of;
}

/** Where a rubber has gone over the pencil: white, and soft at its edge. */
function rub(): HTMLCanvasElement {
	const [w, h] = [96, 48];
	const of = document.createElement('canvas');
	of.width = w;
	of.height = h;
	const g = of.getContext('2d');
	if (!g) return of;
	const px = g.createImageData(w, h);
	const edge = (v: number) => {
		const t = clamp((1 - Math.abs(v * 2 - 1)) / 0.46);
		return t * t * (3 - 2 * t);
	};
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.data.set([255, 255, 255, 255 * edge((x + 0.5) / w) * edge((y + 0.5) / h)], (y * w + x) * 4);
	g.putImageData(px, 0, 0);
	return of;
}

/** A picture whose sides are soft, so that it can lie on a coarser one of the same place. */
function soft(img: HTMLImageElement): HTMLCanvasElement | HTMLImageElement {
	const of = document.createElement('canvas');
	of.width = img.naturalWidth;
	of.height = img.naturalHeight;
	const g = of.getContext('2d');
	if (!g) return img;
	g.drawImage(img, 0, 0);
	g.globalCompositeOperation = 'destination-in';
	for (const [x, y] of [[of.width, 0], [0, of.height]] as const) {
		const fade = g.createLinearGradient(0, 0, x, y);
		for (const [stop, o] of [[0, 0], [0.05, 0.5], [0.1, 1], [0.9, 1], [0.95, 0.5], [1, 0]]) fade.addColorStop(stop, `rgb(0 0 0 / ${o})`);
		g.fillStyle = fade;
		g.fillRect(0, 0, of.width, of.height);
	}
	return of;
}

/** A way, and how long it is. */
const drawnBy = (points: readonly Point[]) => ({
	path: new Path2D(bent(points)),
	length: points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0)
});
const outline = (points: readonly Point[]) => {
	const path = new Path2D();
	points.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p)));
	path.closePath();
	return path;
};

export function painter(canvas: HTMLCanvasElement, cut: Cut, album: Album): Painter | null {
	const ctx = canvas.getContext('2d', { alpha: false });
	const sheet = document.createElement('canvas');
	const ink = sheet.getContext('2d', { alpha: false });
	if (!ctx || !ink) return null;
	let ratio = 1;
	const [whole, ...nearer] = SHEETS[cut];
	const last = nearer.at(-1)!;
	const { whole: house, floor, box, ways } = HERE[cut];
	const houseLine = outline(house);
	const floors = floor.map((f) => ({ path: outline(f), of: f, long: Math.hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]) }));
	const drawn = WAYS.map((w) => drawnBy(ways[w]));
	const softened = new Map<string, HTMLCanvasElement | HTMLImageElement>();
	const pencil = ink.createPattern(grain(), 'repeat');
	const rubbed = rub();

	/** The strokes of a pencil filling a shape from its left to its right, `t` of the way. */
	const fillIn = (path: Path2D, b: { x: number; y: number; w: number; h: number }, gap: number, lean: number, t: number, width: number) => {
		ink.save();
		ink.clip(path);
		ink.beginPath();
		const run = b.h * lean;
		const end = b.x - run + (b.w + run) * t;
		for (let x = b.x - run; x < end; x += gap) {
			// not a comb: every stroke starts and leans a little differently
			const j = Math.sin(x * 12.9898) * 43758.5453;
			const o = (j - Math.floor(j) - 0.5) * gap * 0.8;
			ink.moveTo(x + o, b.y + b.h);
			ink.lineTo(x + run + o * 0.4, b.y);
		}
		ink.lineWidth = width;
		ink.stroke();
		ink.restore();
	};

	return {
		fit() {
			ratio = Math.min(2, window.devicePixelRatio || 1);
			const w = Math.round(canvas.clientWidth * ratio);
			const h = Math.round(canvas.clientHeight * ratio);
			if (!w || !h) return;
			// each by itself: a painter that takes over the canvas finds it at its size, and its own sheet not
			for (const c of [canvas, sheet])
				if (c.width !== w || c.height !== h) {
					c.width = w;
					c.height = h;
				}
		},
		came(name) {
			const img = album.get(name);
			if (img && name !== last.name && nearer.some((n) => n.name === name)) softened.set(name, soft(img));
		},
		draw({ cam, plain, alone: single, clear, names, said, ways: along, line, whole: into, wash, floor: on, lead }) {
			if (ctx.isContextLost?.() || ink.isContextLost?.()) return false;
			const [photo, base] = [album.get(`${cut}/sheet`), album.get(whole.name)];
			if (!photo || !base) return false;
			const [w, h] = [canvas.width, canvas.height];
			const all = [0, 0, w / ratio, h / ratio] as const;
			const s = cam.k * ratio;

			// ── the pencil, on white ──
			ink.setTransform(1, 0, 0, 1, 0, 0);
			ink.globalCompositeOperation = 'source-over';
			ink.globalAlpha = 1;
			ink.fillStyle = '#fff';
			ink.fillRect(0, 0, w, h);
			ink.imageSmoothingQuality = 'high';
			/** Fine enough, in pixels of the picture to a unit. */
			const fine = (of: { at: { w: number } }, img: HTMLImageElement) => img.naturalWidth / of.at.w;
			const steps = nearer.map((n) => ({ ...n, img: album.get(n.name) })).filter((n) => n.img);
			// each comes in as the one before it grows too coarse; the last ends by itself, and is alone on the paper
			let before = fine(whole, base);
			const shown = steps.map((n) => {
				const o = clamp((s - before * 0.95) / (before * 0.45));
				before = fine(n, n.img!);
				return { ...n, o };
			});
			const alone = shown.at(-1)?.name === last.name ? single : 0;
			if (alone < 1) {
				const covered = shown.findLastIndex((n) => n.o >= 1 && n.name !== last.name && n.at.x <= cam.x && n.at.x + n.at.w >= cam.x + w / s && n.at.y + n.at.h >= cam.y + h / s);
				if (covered < 0) place(ink, ratio, base, whole.at, cam, all);
				shown.forEach((n, i) => {
					if (n.name === last.name || n.o <= 0 || i < covered) return;
					place(ink, ratio, softened.get(n.name) ?? n.img!, n.at, cam, all, n.o);
				});
			}
			if (alone > 0) {
				// it is white at its sides, and so is everything round it
				const [x0, y0] = [Math.ceil((last.at.x - cam.x) * s) + 1, Math.ceil((last.at.y - cam.y) * s) + 1];
				const [x1, y1] = [Math.floor((last.at.x + last.at.w - cam.x) * s) - 1, Math.floor((last.at.y + last.at.h - cam.y) * s) - 1];
				if (alone < 1) {
					ink.globalAlpha = alone;
					ink.fillStyle = '#fff';
					const [top, foot] = [Math.max(0, y0), Math.min(h, y1)];
					ink.fillRect(0, 0, w, top);
					ink.fillRect(0, foot, w, h - foot);
					ink.fillRect(0, top, Math.max(0, x0), foot - top);
					ink.fillRect(x1, top, w - x1, foot - top);
				}
				place(ink, ratio, shown.at(-1)!.img!, last.at, cam, all, alone);
			}

			if (said > 0) {
				ink.globalAlpha = said * 0.86;
				for (const n of names) ink.drawImage(rubbed, (n.x - 16) * ratio, (n.y - 9) * ratio, (n.w + 32) * ratio, (n.h + 18) * ratio);
			}

			// ── the coloured pencil, in the units of the picture ──
			if (pencil) {
				ink.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s);
				// its grain stays where it is on the paper, and about as coarse on the screen
				const o = 1 / 2 ** Math.round(Math.log2(s));
				pencil.setTransform(new DOMMatrix([o, 0, 0, o, 0, 0]));
				ink.strokeStyle = pencil;
				ink.lineCap = ink.lineJoin = 'round';
				const px = 1 / cam.k;
				if (into > 0 && wash > 0) {
					ink.globalCompositeOperation = 'multiply';
					ink.globalAlpha = wash;
					fillIn(houseLine, box, box.w / 34, 0.62, into, box.w / 52);
					ink.globalAlpha = wash * clamp(into * 3);
					ink.lineWidth = 1.5 * px;
					ink.stroke(houseLine);
				}
				if (along > 0) {
					ink.globalCompositeOperation = 'darken';
					ink.globalAlpha = 1;
					ink.lineWidth = line * px;
					for (const { path, length } of drawn) {
						ink.setLineDash(along < 1 ? [length * along, length * 2] : []);
						ink.stroke(path);
					}
					ink.setLineDash([]);
				}
				if (alone > 0) {
					// the ways go no further than the drawing does, and neither runs into what is said or into the end of the stage
					const { left, top, right, foot } = ENDS[cut];
					const [x0, y0, x1, y1] = [cam.x, cam.y, cam.x + w / s, cam.y + h / s];
					const end = Math.min(foot[1], y1, y0 + clear.foot * px);
					const start = Math.max(left[1], x0 + clear.left * px);
					ink.globalCompositeOperation = 'source-over';
					ink.globalAlpha = alone;
					for (const [from, to, upright] of [
						[Math.max(left[0], start + 44 * px), start, false],
						[right[0], right[1], false],
						[top[0], top[1], true],
						[Math.min(foot[0], end - 72 * px), end, true]
					] as const) {
						const out = to < from;
						const [a, b] = upright ? [y0, y1] : [x0, x1];
						const [near, far] = out ? [a, Math.min(b, from)] : [Math.max(a, from), b];
						if (far <= near) continue;
						const fade = upright ? ink.createLinearGradient(0, from, 0, to) : ink.createLinearGradient(from, 0, to, 0);
						fade.addColorStop(0, 'rgb(255 255 255 / 0)');
						fade.addColorStop(1, 'rgb(255 255 255 / 1)');
						ink.fillStyle = fade;
						if (upright) ink.fillRect(x0, near, x1 - x0, far - near);
						else ink.fillRect(near, y0, far - near, y1 - y0);
					}
				}
				if (on > 0) {
					ink.globalCompositeOperation = 'multiply';
					const total = floors.reduce((a, f) => a + f.long, 0);
					let done = 0;
					for (const { path, of, long } of floors) {
						const t = clamp((on * total - done) / long);
						done += long;
						if (t <= 0) continue;
						const [xs, ys] = [of.map((p) => p[0]), of.map((p) => p[1])];
						const b = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
						ink.globalAlpha = 0.92;
						fillIn(path, b, 2.1 * px, 0.3, t, 1.7 * px);
						ink.globalAlpha = 0.8 * t;
						ink.lineWidth = 1.2 * px;
						ink.stroke(path);
					}
				}
				if (lead && lead.t > 0) {
					const [x, y] = leadFrom(cut);
					const from = (x - cam.x) * cam.k;
					const to = from + (lead.to - from) * lead.t;
					ink.globalCompositeOperation = 'darken';
					ink.globalAlpha = 1;
					ink.lineWidth = 1.6 * px;
					ink.beginPath();
					ink.moveTo(x, y);
					ink.lineTo(cam.x + to / cam.k, y);
					ink.stroke();
				}
			}

			// ── the sheet on the desk, and the drawing on it ──
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.globalCompositeOperation = 'source-over';
			ctx.globalAlpha = 1;
			ctx.imageSmoothingQuality = 'high';
			ctx.fillStyle = plain < 1 ? GROUND : PAPER;
			ctx.fillRect(0, 0, w, h);
			if (plain < 1) {
				place(ctx, ratio, photo, DESK[cut], cam, all);
				if (plain > 0) {
					ctx.globalAlpha = plain;
					ctx.fillStyle = PAPER;
					ctx.fillRect(0, 0, w, h);
				}
			}
			ctx.globalAlpha = 1;
			ctx.globalCompositeOperation = 'multiply';
			ctx.drawImage(sheet, 0, 0);
			ctx.globalCompositeOperation = 'source-over';
			return true;
		},
		lost: () => !!ctx.isContextLost?.() || !!ink.isContextLost?.()
	};
}
