// The room on its canvas. A sheet of paper lies over the empty room and a pencil draws on it everything that will stand there.
// When something is asked, the eye goes to the thing that answers it, and from its foot up the thing comes to stand in its own
// drawing; there it stays. Once all of them are there the paper is rolled up, and the room is left as it was drawn.
//
// The page tells it what is asked (`ask`, `leave`), what is pointed at (`point`) and how large its stage is (`fit`); what is
// where at every moment is decided here.
import type { Album } from '../walk/album.js';
import { between, place, type Box, type Cam } from '../walk/cam.js';
import { rollAt } from '../walk/roll.js';
import { clamp, smooth } from '../walk/timeline.js';
import type { Handful } from './plan.js';
import { LIES, ORDER, THINGS, TOUCH, WHOLE, homeOn, viewOf, type Stage, type Thing } from './space.js';

const INK = '#20252b';
const PAPER = '#f1eee6';
/** The pencil's lines (whole, thin, faint, broken): how wide, in pencils, and how dark. */
const PENS = [
	[1.6, 0.88],
	[0.96, 0.74],
	[0.66, 0.54],
	[0.8, 0.7]
] as const;

/** As the page opens: when each thing is begun and when it is done (ms), the room first and last what stands before it. */
const TIMES: Record<(typeof THINGS)[number], readonly [number, number]> = {
	room: [250, 1900],
	window: [700, 3700],
	sheets: [1000, 2700],
	poster: [1500, 2900],
	table: [1700, 2800],
	photos: [2100, 3300],
	laptop: [2300, 3100],
	files: [2500, 3200],
	model: [2100, 3900],
	person: [2300, 4400],
	stools: [2900, 4500],
	steps: [3100, 4700]
};
const OPENING = 4700;
/** Something is asked before the drawing is done: the rest of it is there within this. */
const RUSH = 320;
/** The eye on its way; what it finds there begins to come after `WAIT`, and is there after `COME` more (ms). */
const [WAY, WAIT, COME] = [1150, 300, 1000];
/** All of them are there: how long the last is looked at, and how long the paper takes to be rolled up (ms). */
const [REST, ROLL] = [1900, 1900];

export type Room = {
	fit(stage: Stage): void;
	/** So much of the stage is under the head of the page by now, and under the title, px. */
	under(top: number, side: number): void;
	/** The pencil's lines have come. */
	draw(lines: readonly Handful[]): void;
	/** This picture has come. */
	came(name: string): void;
	/** Its question was opened; `there`: it was open when the page came. */
	ask(t: Thing, there?: boolean): void;
	/** Its question was shut. */
	leave(t: Thing): void;
	point(t: Thing | null): void;
	/** What is at this place of the stage, px. */
	at(x: number, y: number): Thing | null;
	stop(): void;
};

/** The one who stands there, without their shadow. */
const BODY = TOUCH.find(([t]) => t === 'person')![1];

type Told = {
	/** The canvas has the room on it, or has lost it. */
	drawn(yes: boolean): void;
	/** Where the roll of paper lies on the stage, how far it is on its way, and where the picture begins and ends (`sides`: its left, how softly, its right, how softly, px). */
	roll(edge: readonly [number, number] | null, w: number, off: number, sides: readonly number[]): void;
	/** The paper is gone. */
	there(): void;
};

/** A line's share of its darkness: some are not seen on a small picture, some only from near by. */
const seen = (near: number, k: number) => (near === 0 ? 1 : near === 1 ? smooth(0.42, 0.7, k) : smooth(0.95, 1.5, k));
/** From rest to rest, and from a way already begun. */
const ease = (t: number, begun: boolean) => (begun ? 1 - (1 - t) ** 3 : t * t * t * (t * (6 * t - 15) + 10));

export function room(canvas: HTMLCanvasElement, pictures: Album, most: (ratio: number) => number, told: Told): Room | null {
	const ctx = canvas.getContext('2d');
	/** A thing on its way is put together here before it is laid down. */
	const apart = document.createElement('canvas');
	const mix = apart.getContext('2d');
	/** The lines that are down already as the page opens; and all of them, until something moves. */
	const sheet = document.createElement('canvas');
	const down = sheet.getContext('2d');
	if (!ctx || !mix || !down) return null;

	type Hand = { thing: number; kind: number; near: number; long: number; path: Path2D; at: number; for: number; laid: boolean };
	/** All the lines, and those of each thing. */
	let hands: Hand[] = [];
	let of: Hand[][] = [];

	let on: Stage | null = null;
	let cam: Cam = { x: 0, y: 0, k: 1 };
	/** What the eye is on, or the whole room; and the way it is on, while it is on one. */
	let eye: Thing | null = null;
	let way: { from: Cam; t: number; begun: boolean } | null = null;
	const come = new Map<Thing, { wait: number; p: number }>();
	const there = (t: Thing) => come.get(t)?.p ?? 0;

	let clock = 0;
	let rush = 0;
	let kept = true;
	let pointed: Thing | null = null;
	/** How far each thing is pointed at, and how far anything is. */
	const lit = new Map<Thing, number>();
	let dim = 0;
	/** How long everything has been there and looked at, and how far the paper is rolled up. */
	let rest = 0;
	let off = 0;
	let raf = 0;
	let before = 0;
	let done = false;
	let shown = false;
	/** The model and its lamp cut out of paper, to stand before a window that is there when they are not. */
	let ghost: HTMLCanvasElement | null = null;

	/** How softly the picture ends at its left. */
	const soft = () => (on!.beside ? clamp(on!.w * 0.065, 30, 60) : 40);
	const viewed = (t: Thing | null): Cam => (t ? viewOf(t, on!, on!.beside ? soft() : Math.min(soft(), on!.side), most(on!.ratio)) : homeOn(on!));
	/** The lines that are down are not where they were any more. */
	const loose = () => {
		kept = false;
		sheet.width = sheet.height = 0;
	};

	// ── the pencil ─────────────────────────────────────────────────────────────────────────────
	/** Lines drawn on `g` as `c` sees them: `put` a path of a kind, this dark and this wide. */
	function pencil(g: CanvasRenderingContext2D, c: Cam, by: (put: (path: Path2D, kind: number, dark: number, wide?: number) => void) => void) {
		const s = (c.k * on!.ratio) / 10;
		g.save();
		g.setTransform(s, 0, 0, s, -c.x * c.k * on!.ratio, -c.y * c.k * on!.ratio);
		g.lineCap = g.lineJoin = 'round';
		g.strokeStyle = INK;
		// as on every sheet (walk/Sheet.svelte): about a px, finer where the drawing is seen small
		const pen = (((on!.w < 720 ? 0.84 : 1.06) * Math.min(1, Math.max(0.6, 0.34 + 0.62 * c.k))) / c.k) * 10;
		by((path, kind, dark, wide = 1) => {
			g.globalAlpha = Math.min(1, dark);
			g.lineWidth = PENS[kind][0] * pen * wide;
			if (kind === 3) g.setLineDash([3 * pen, 3 * pen]);
			g.stroke(path);
			if (kind === 3) g.setLineDash([]);
		});
		g.restore();
	}
	const near = (t: Thing) => {
		const r = LIES[t];
		const c = cam;
		return r.x < c.x + on!.w / c.k && r.x + r.w > c.x && r.y < c.y + on!.h / c.k && r.y + r.h > c.y;
	};
	/** Where the picture leaves no more than a sleeve of the one who stands at its left, that is a stray line: it is not drawn. */
	const sleeve = () => smooth(0.2, 0.4, (BODY.x + BODY.w - cam.x - (on!.side + soft() / 2) / cam.k) / BODY.w);
	/** All the lines that are not things yet, `much` of their darkness. */
	function drawing(much = 1) {
		THINGS.forEach((name, i) => {
			const t = name === 'room' ? null : name;
			const p = t ? there(t) : 0;
			const whole = t === 'person' ? sleeve() : 1;
			if (p >= 1 || !whole || (t && !near(t))) return;
			const l = t ? (lit.get(t) ?? 0) : 0;
			const fade = much * whole * (1 - 0.42 * dim * (1 - l));
			ctx!.save();
			if (p > 0) {
				// what has come is not drawn any more
				ctx!.beginPath();
				ctx!.rect(0, 0, canvas.width, front(t!, p) * on!.ratio);
				ctx!.clip();
			}
			pencil(ctx!, cam, (put) => {
				for (const h of of[i]) {
					const dark = PENS[h.kind][1];
					const a = seen(h.near, cam.k) * fade * (dark + (1 - dark) * 0.9 * l);
					if (a > 0.012) put(h.path, h.kind, a, 1 + 0.35 * l);
				}
			});
			ctx!.restore();
		});
	}
	/** The drawing on its way, as the page opens, and as it was left. */
	function opening() {
		const under = !kept;
		const doing: [Hand, number][] = [];
		const laid: Hand[] = [];
		for (const h of hands) {
			const t = clamp((clock - h.at) / h.for);
			if (t <= 0 || seen(h.near, cam.k) < 0.012) continue;
			if (t < 1) doing.push([h, t]);
			else if (under || !h.laid) laid.push(h);
		}
		const lay = (g: CanvasRenderingContext2D, much: number) =>
			pencil(g, cam, (put) => {
				for (const h of laid) put(h.path, h.kind, PENS[h.kind][1] * seen(h.near, cam.k) * much);
			});
		if (under) lay(ctx!, 1 - rush);
		else {
			lay(down!, 1);
			for (const h of laid) h.laid = true;
			ctx!.globalAlpha = 1;
			ctx!.drawImage(sheet, 0, 0);
		}
		pencil(ctx!, cam, (put) => {
			for (const [h, t] of doing) {
				const dark = PENS[h.kind][1] * seen(h.near, cam.k) * (1 - rush);
				const e = t * t * (3 - 2 * t);
				if (h.kind === 3) put(h.path, 3, dark * e);
				else {
					const long = h.long * 10 + 12;
					ctx!.setLineDash([long, long]);
					ctx!.lineDashOffset = long * (1 - e);
					put(h.path, h.kind, dark);
				}
			}
			ctx!.setLineDash([]);
		});
		if (rush > 0) drawing(rush);
	}

	// ── the things ─────────────────────────────────────────────────────────────────────────────
	/** How far down the stage a thing on its way has come, px: over this there is only its drawing. */
	function front(t: Thing, p: number) {
		const r = LIES[t];
		const [y0, y1] = [(r.y - cam.y) * cam.k, (r.y + r.h - cam.y) * cam.k];
		const soft = (y1 - y0) * 0.26;
		return y1 + soft / 2 - p * (y1 - y0 + soft);
	}
	function paperModel() {
		const img = pictures.get('model');
		if (!img || ghost) return ghost;
		const c = document.createElement('canvas');
		[c.width, c.height] = [img.naturalWidth, img.naturalHeight];
		const g = c.getContext('2d');
		if (!g) return null;
		g.drawImage(img, 0, 0);
		g.globalCompositeOperation = 'source-in';
		g.fillStyle = PAPER;
		g.fillRect(0, 0, c.width, c.height);
		return (ghost = c);
	}
	function things(box: Box) {
		const { ratio } = on!;
		for (const t of ORDER) {
			const p = there(t);
			const img = p > 0 && near(t) ? pictures.get(t) : undefined;
			if (!img) continue;
			const r = LIES[t];
			// the lamp and the model are drawn before the window: the drawing keeps its paper there
			const before = t === 'window' && there('model') < 1 ? paperModel() : null;
			if (p >= 1 && !before) {
				place(ctx!, ratio, img, r, cam, box);
				continue;
			}
			const [x, y] = [Math.max(0, Math.floor((r.x - cam.x) * cam.k * ratio) - 1), Math.max(0, Math.floor((r.y - cam.y) * cam.k * ratio) - 1)];
			const w = Math.min(canvas.width, Math.ceil((r.x + r.w - cam.x) * cam.k * ratio) + 1) - x;
			const h = Math.min(canvas.height, Math.ceil((r.y + r.h - cam.y) * cam.k * ratio) + 1) - y;
			if (w <= 0 || h <= 0) continue;
			mix!.globalCompositeOperation = 'source-over';
			mix!.globalAlpha = 1;
			mix!.imageSmoothingQuality = 'high';
			mix!.clearRect(x, y, w, h);
			place(mix!, ratio, img, r, cam, box);
			if (before) {
				mix!.globalCompositeOperation = 'source-atop';
				place(mix!, ratio, before, LIES.model, cam, box);
			}
			if (p < 1) {
				const [mid, soft] = [front(t, p) * ratio, r.h * cam.k * ratio * 0.13];
				const v = mix!.createLinearGradient(0, mid - soft, 0, mid + soft);
				for (const s of [0, 0.25, 0.5, 0.75, 1]) v.addColorStop(s, `rgb(0 0 0 / ${smooth(0, 1, s)})`);
				mix!.globalCompositeOperation = 'destination-in';
				mix!.globalAlpha = 1;
				mix!.fillStyle = v;
				mix!.fillRect(x, y, w, h);
			}
			ctx!.globalAlpha = 1;
			ctx!.drawImage(apart, x, y, w, h, x, y, w, h);
		}
	}

	// ── all of it ──────────────────────────────────────────────────────────────────────────────
	/** Where the photograph or the stage ends, the picture goes over into the paper of the page: from what, over how much, at its left and its right. */
	function ends() {
		const { w, h, ratio, beside, side } = on!;
		const g = ctx!;
		g.globalCompositeOperation = 'destination-out';
		g.globalAlpha = 1;
		const fade = (x0: number, y0: number, x1: number, y1: number) => {
			const v = g.createLinearGradient(x0 * ratio, y0 * ratio, x1 * ratio, y1 * ratio);
			for (const s of [0, 0.25, 0.5, 0.75, 1]) v.addColorStop(s, `rgb(0 0 0 / ${1 - smooth(0, 1, s)})`);
			g.fillStyle = v;
			const [a, b] = x0 === x1 ? [0, y0 < y1 ? 0 : y1] : [x0 < x1 ? 0 : x1, 0];
			const [c, d] = x0 === x1 ? [w, y0 < y1 ? y1 : h] : [x0 < x1 ? x1 : w, h];
			g.fillRect(a * ratio, b * ratio, (c - a) * ratio, (d - b) * ratio);
		};
		const [left, right] = [-cam.x * cam.k, (WHOLE.w - cam.x) * cam.k];
		const [head, foot] = [-cam.y * cam.k, (WHOLE.h - cam.y) * cam.k];
		const [from, till] = [Math.max(0, left, side), Math.min(w, right)];
		const [a, b] = [beside ? soft() : Math.min(soft(), 2 * from), Math.min(soft() * 0.5, 2 * (w - till))];
		if (a > 0) fade(from, 0, from + a, 0);
		if (b > 0) fade(till, 0, till - b, 0);
		if (!beside || head > 0.5) fade(0, Math.max(0, head), 0, Math.max(0, head) + (beside ? 44 : 16));
		if (!beside || foot < h - 0.5) fade(0, Math.min(h, foot), 0, Math.min(h, foot) - (beside ? 60 : 26));
		g.globalCompositeOperation = 'source-over';
		return [from, a, till, b];
	}
	function paint() {
		if (!on || !canvas.width || !canvas.height) return;
		const under = pictures.get('under');
		if (!under) return;
		if (ctx!.isContextLost?.()) {
			shown = false;
			told.drawn(false);
			return;
		}
		const { w, h, ratio } = on;
		const box: Box = [0, 0, w, h];
		const bare = off > 0 ? pictures.get('bare') : undefined;
		const edge = bare && off < 1 ? rollAt(1 - smooth(0, 1, off), h, w) : null;
		const part = (over: boolean) => {
			if (!edge) return;
			const y = over ? 0 : h;
			ctx!.beginPath();
			ctx!.moveTo(0, y * ratio);
			ctx!.lineTo(w * ratio, y * ratio);
			ctx!.lineTo(w * ratio, edge[1] * ratio);
			ctx!.lineTo(0, edge[0] * ratio);
			ctx!.closePath();
			ctx!.clip();
		};
		ctx!.setTransform(1, 0, 0, 1, 0, 0);
		ctx!.globalCompositeOperation = 'source-over';
		ctx!.globalAlpha = 1;
		ctx!.imageSmoothingQuality = 'high';
		ctx!.clearRect(0, 0, canvas.width, canvas.height);
		if (!bare || edge) place(ctx!, ratio, under, WHOLE, cam, box);
		if (bare) {
			ctx!.save();
			part(false);
			place(ctx!, ratio, bare, WHOLE, cam, box);
			ctx!.restore();
		}
		things(box);
		if (hands.length && (!bare || edge)) {
			ctx!.save();
			part(true);
			if (clock < OPENING || (kept && !dim)) opening();
			else drawing();
			ctx!.restore();
		}
		told.roll(edge, w, off, ends());
		if (!shown) {
			shown = true;
			told.drawn(true);
		}
	}

	// ── its time ───────────────────────────────────────────────────────────────────────────────
	function step(now: number) {
		raf = 0;
		if (!on || done) return;
		const dt = before ? clamp(now - before, 0, 50) : 16;
		before = now;
		let more = false;
		if (hands.length && clock < OPENING && pictures.get('under')) {
			more = true;
			clock = Math.min(OPENING, clock + dt);
			if (rush > 0) rush = Math.min(1, rush + dt / RUSH);
			if (rush >= 1) clock = OPENING;
			if (clock >= OPENING) rush = 0;
		}
		if (way) {
			more = true;
			way.t += dt / WAY;
			if (way.t >= 1) way = null;
		}
		const was = cam;
		cam = way ? between(way.from, viewed(eye), ease(way.t, way.begun)) : viewed(eye);
		if (kept && (cam.k !== was.k || cam.x !== was.x || cam.y !== was.y)) loose();
		let all = come.size === ORDER.length;
		for (const [t, c] of come) {
			if (c.p >= 1) continue;
			all = false;
			if (c.wait > 0) c.wait -= dt;
			else if (pictures.get(t)) c.p = Math.min(1, c.p + dt / COME);
			else continue;
			more = true;
		}
		for (const t of ORDER) {
			const [l, to] = [lit.get(t) ?? 0, t === pointed && clock >= OPENING ? 1 : 0];
			if (l !== to) lit.set(t, l + clamp(to - l, -dt / 160, dt / 160));
			more ||= l !== to;
		}
		const to = pointed && clock >= OPENING ? 1 : 0;
		if (dim !== to) {
			dim += clamp(to - dim, -dt / 160, dt / 160);
			more = true;
		}
		// everything is there: a last look at the last of them, back to the whole room, and the paper goes
		if (all && off < 1) {
			rest += dt;
			more = true;
			if (eye && rest > REST) look(null);
			else if (!eye && !way && rest > 500 && pictures.get('bare')) {
				off = Math.min(1, off + dt / ROLL);
				if (off >= 1) told.there();
			}
		}
		paint();
		if (more) wake();
		else before = 0;
	}
	function wake() {
		if (!raf && !done && on) raf = requestAnimationFrame(step);
	}
	function fetch(t: Thing) {
		pictures.ask(t);
		// what stands before the window is cut out of its view
		if (t === 'window') pictures.ask('model');
	}
	function look(t: Thing | null) {
		if (!on || (eye === t && !way)) return;
		loose();
		way = { from: cam, t: 0, begun: !!way };
		eye = t;
		wake();
	}

	return {
		fit(stage) {
			on = stage;
			const [w, h] = [Math.round(stage.w * stage.ratio), Math.round(stage.h * stage.ratio)];
			if (!w || !h) return;
			if (canvas.width !== w || canvas.height !== h) {
				[canvas.width, canvas.height] = [apart.width, apart.height] = [w, h];
				if (kept) {
					// the lines that are down are laid down again on a sheet of this size
					[sheet.width, sheet.height] = [w, h];
					for (const one of hands) one.laid = false;
				}
			}
			if (!way) cam = viewed(eye);
			paint();
			wake();
		},
		under(top, side) {
			if (!on || (on.top === top && on.side === side)) return;
			// the eye keeps what it is on in the middle of what there is to see
			if (eye || !on.beside) wake();
			[on.top, on.side] = [top, side];
		},
		draw(all) {
			hands = all.map(([thing, kind, nearness, long, d]) => ({ thing, kind, near: nearness, long, path: new Path2D(d), at: 0, for: 1, laid: false }));
			of = THINGS.map((_, i) => hands.filter((h) => h.thing === i));
			of.forEach((own, i) => {
				const [from, till] = TIMES[THINGS[i]];
				// several are always under way, as if more than one hand drew
				const over = Math.max(2.5, own.length * 0.12);
				const each = (till - from) / (own.length + over);
				own.forEach((h, n) => ([h.at, h.for] = [from + n * each, each * (over + 1)]));
			});
			wake();
		},
		came(name) {
			if (name === 'model') paperModel();
			// whoever has asked one asks another: the rest is fetched behind the first
			if (come.size && come.has(name as Thing)) pictures.fill();
			wake();
		},
		ask(t, already = false) {
			if (!come.has(t)) {
				come.set(t, already ? { wait: 0, p: 1 } : { wait: WAIT, p: 0 });
				fetch(t);
			}
			rest = 0;
			if (already) wake();
			else {
				if (clock < OPENING) rush ||= 0.001;
				look(t);
			}
		},
		leave(t) {
			rest = 0;
			if (eye === t) look(null);
		},
		point(t) {
			if (pointed === t) return;
			pointed = t;
			if (t) fetch(t);
			wake();
		},
		at(x, y) {
			const [u, v] = [cam.x + x / cam.k, cam.y + y / cam.k];
			return TOUCH.find(([, r]) => u >= r.x && u <= r.x + r.w && v >= r.y && v <= r.y + r.h)?.[0] ?? null;
		},
		stop() {
			done = true;
			cancelAnimationFrame(raf);
			for (const c of [apart, sheet, ghost]) if (c) c.width = c.height = 0;
		}
	};
}
