// Draws places on one canvas. The caller owns the loop and says, each frame, which places to draw
// where and how (a view); this keeps what is loaded, each place's working clock, and the lenses.
import type { TopicId } from '#lib/site/topics.js';
import { readWays, TRAIL } from './air.js';
import { buildCloud, coarser, LENS_K, loadGrid } from './cloud.js';
import { DotsGL, type CloudGPU, type FlowGPU, type Lens, type PathGPU, type Rect } from './gl.js';
import type { Grain } from './grain.js';
import { placeOf, type Kind, type Place, type Plate, type Pose } from './places.js';

/** the least alpha a view is drawn at (below it a place's clock may run, but nothing of it shows) */
export const DRAWN = 0.002;
/** how long (s) a place goes unasked before its clock starts over */
export const IDLE = 0.5;

export type View = {
	id: TopicId;
	rect: Rect;
	kind: Kind;
	pose: Pose;
	/** 0 the photograph · 1 dots */
	morph: number;
	alpha: number;
	/** how far the working dots have taken over (0…1) */
	work: number;
	share?: number;
	gain?: number;
	/** the words that must stay readable, in the view's own px */
	text?: Rect | null;
	textA?: number;
	/** height of the head line over the view */
	nav?: number;
	/** the least the place's clock may read (the landing ties it to the scroll) */
	floor?: number;
	/** what the place's clock is set to on this frame, once (a door that has just come into sight starts on its moment) */
	start?: number;
};

/**
 * A film that colours a place's dots. at: the film time of the frame on the texture (-1 none yet); take: the
 * frame showing now is taken even if its time is the same; up: when the last frame was taken (engine s). fade:
 * how much of the film shows — a film computed with the place's air shows only while the frame on the texture
 * is new and of the dots' moment, and comes and goes slowly. next: the earliest engine time for the next correction; lag: how long a jump has been taking (s);
 * asked: when the jump under way was asked (ms, 0 when none).
 */
type Film = {
	video: HTMLVideoElement;
	tex: WebGLTexture;
	at: number;
	take: boolean;
	up: number;
	fade: number;
	next: number;
	lag: number;
	asked: number;
};
/** rows: how many rows of dots the place was built with (the grain decides; never more than the plate has);
 * idle: how long no view has asked for it, counted from the first frame that does not (-1 while one does, and
 * before the first unasked frame has been drawn) */
type Loaded = { def: Place; plate: Plate; rows: number; cloud: CloudGPU; flow: FlowGPU; depth?: number; air?: PathGPU; film?: Film; clock: number; idle: number };

/**
 * A film that plays off the page, muted, round and round; null if it cannot play here. The films are H.264
 * High (level 3.1) in mp4 and VP9 in webm. The first kind the browser says it can play is tried for up to 15 s;
 * if it has failed or not come in 9 s the other is tried beside it, within the same 15 s, and the first to
 * come is kept (the other is let go at once, its download with it).
 */
async function openFilm(src: (ext: string) => string, signal?: AbortSignal): Promise<HTMLVideoElement | null> {
	const probe = document.createElement('video');
	const kinds = [
		['mp4', 'video/mp4; codecs="avc1.64001F"'],
		['webm', 'video/webm; codecs="vp9"']
	].filter(([, type]) => probe.canPlayType(type) !== '');
	if (!kinds.length) return null;
	const until = performance.now() + 15000;
	let won: HTMLVideoElement | null = null;
	// each try has its own stop: the load's, and the other try's coming in
	const stops: AbortController[] = [];
	const attempt = (ext: string) => {
		const stop = new AbortController();
		stops.push(stop);
		const quit = () => stop.abort();
		if (signal?.aborted) stop.abort();
		else signal?.addEventListener('abort', quit, { once: true });
		return tryFilm(src(ext), Math.max(0, until - performance.now()), stop.signal).then((v) => {
			signal?.removeEventListener('abort', quit);
			if (v && won) {
				shut(v);
				return null;
			}
			if (v) {
				won = v;
				for (const s of stops) if (s !== stop) s.abort();
			}
			return v;
		});
	};
	const first = attempt(kinds[0][0]);
	if (kinds.length < 2) return first;
	const second = new Promise<HTMLVideoElement | null>((done) => {
		let started = false;
		const start = () => {
			if (started) return;
			started = true;
			clearTimeout(wait);
			if (won || signal?.aborted) done(null);
			else attempt(kinds[1][0]).then(done);
		};
		const wait = setTimeout(start, 9000);
		first.then((v) => {
			if (!v) start();
			else if (!started) {
				started = true;
				clearTimeout(wait);
				done(null);
			}
		});
	});
	return new Promise((done) => {
		let left = 2;
		const one = (v: HTMLVideoElement | null) => {
			if (v) done(v);
			else if (--left === 0) done(null);
		};
		first.then(one);
		second.then(one);
	});
}

function tryFilm(url: string, wait: number, signal?: AbortSignal): Promise<HTMLVideoElement | null> {
	const video = document.createElement('video');
	return new Promise((done) => {
		let late: ReturnType<typeof setTimeout> | undefined, over = false;
		const end = (ok: boolean) => {
			if (over) return;
			over = true;
			clearTimeout(late);
			video.removeEventListener('loadeddata', yes);
			video.removeEventListener('error', no);
			signal?.removeEventListener('abort', no);
			if (!ok) shut(video);
			done(ok ? video : null);
		};
		const yes = () => end(true),
			no = () => end(false);
		try {
			if (signal?.aborted) return end(false);
			video.muted = true;
			video.loop = true;
			video.playsInline = true;
			video.preload = 'auto';
			video.src = url;
			late = setTimeout(no, wait);
			video.addEventListener('loadeddata', yes);
			video.addEventListener('error', no);
			signal?.addEventListener('abort', no);
			video.load();
		} catch {
			end(false);
		}
	});
}

/** Whether a film can be moved to time t (s). */
function reaches(ranges: TimeRanges, t: number) {
	for (let i = 0; i < ranges.length; i++) if (t >= ranges.start(i) - 0.01 && t <= ranges.end(i) + 0.01) return true;
	return false;
}

/** Stops a film and lets go of what it holds. */
function shut(video: HTMLVideoElement) {
	video.pause();
	video.removeAttribute('src');
	video.load();
}

const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/**
 * Calls `change` each time the screen's pixel ratio changes (zoom, a move to another screen). The CSS
 * size stays the same then, so a size observer says nothing. Returns what ends the watch.
 */
export function watchRatio(change: () => void): () => void {
	// a query matches one ratio only, so each change arms the next one
	let query: MediaQueryList;
	const arm = () => {
		query = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
		query.addEventListener('change', onChange);
	};
	const disarm = () => query.removeEventListener('change', onChange);
	const onChange = () => {
		disarm();
		arm();
		change();
	};
	arm();
	return disarm;
}

/** Where a plate lands in a view, and the lens that puts it there. `rows`: the rows of dots it was built with. */
export function frameOf(def: Place, plate: Plate, kind: Kind, rect: Rect, pose: Pose, rows = plate.rows) {
	let hp: number, cy = rect.h / 2;
	if (plate.aspect < 1) {
		// a portrait plate fills the width; on a taller view it stands on the bottom edge and the sky goes on above
		hp = rect.w / plate.aspect;
		if (hp < rect.h) cy = rect.h - hp / 2;
	} else if (kind === 'phone') {
		hp = def.band[0] * rect.h;
		cy = def.band[1] * rect.h;
	} else hp = Math.max(rect.h, rect.w / plate.aspect) * (kind === 'door' ? 1 : 1.06);
	hp *= pose.zoom ?? 1;
	let sx = pose.shift[0] * hp, sy = cy - rect.h / 2 + pose.shift[1] * hp;
	if (pose.keep && kind !== 'door' && plate.aspect >= 1) {
		// a part of the plate that must stay whole in view: on a view narrower than the pose was made for, the
		// picture draws back about that part's upper left corner (to 0.7 at most) until its right end is in, and
		// then by `back` about the same corner
		const [u0, u1, v] = pose.keep, pw = hp * plate.aspect, span = (u1 - u0) * pw;
		const x0 = rect.w / 2 + sx + (u0 - 0.5) * pw;
		const fit = span > 0 ? Math.min(1, Math.max(0.7, (rect.w * 0.985 - x0) / span)) : 1;
		const z = (1 - (1 - fit) * Math.min(1, Math.max(0, pose.hold ?? 1))) * (pose.back ?? 1);
		sx += (u0 - 0.5) * (1 - z) * pw;
		sy += (v - 0.5) * (1 - z) * hp;
		hp *= z;
	}
	sx += pose.nudge ?? 0;
	sy += pose.drop ?? 0;
	const lens: Lens = { cam: pose.cam, f: hp / LENS_K, shift: [sx, (plate.horizon - 0.5) * hp + sy], focus: pose.focus, aperture: pose.aperture };
	const cell = hp / rows;
	/** the plate as the photograph shows it (camera at the place's own viewpoint) */
	const photo: Rect = { x: rect.w / 2 + sx - (hp * plate.aspect) / 2, y: rect.h / 2 + sy - hp / 2, w: hp * plate.aspect, h: hp };
	return { lens, cell, photo };
}

export class Points {
	private glx: DotsGL;
	private loaded = new Map<TopicId, Loaded>();
	private pending = new Map<TopicId, Promise<void>>();
	private gone = false;
	private time = 0;
	// a hidden tab draws nothing, so nothing would stop its films: they stop here
	private onHide = () => {
		if (document.hidden) this.hold();
	};
	// nor does a canvas whose drawing surface the browser has taken away
	private onLost = () => this.hold();
	readonly kind: Kind;
	w = 1;
	h = 1;

	constructor(
		readonly canvas: HTMLCanvasElement,
		private media: (file: string) => string,
		readonly phone: boolean,
		readonly grain: Grain,
		/** the drawing is the head of an area's page (a place may set its dots otherwise there) */
		readonly head = false
	) {
		this.glx = new DotsGL(canvas);
		this.kind = phone ? 'phone' : 'wide';
		document.addEventListener('visibilitychange', this.onHide);
		canvas.addEventListener('webglcontextlost', this.onLost);
	}

	/** Stops every film; for a frame that draws nothing (the stage off the screen or covered, the surface lost). */
	hold() {
		for (const p of this.loaded.values()) if (p.film && !p.film.video.paused) p.film.video.pause();
	}

	/** How far off the part of a loaded place that has to stay whole in view lies (FlowData `depth`), if it has one. */
	depthOf(id: TopicId): number | undefined {
		return this.loaded.get(id)?.depth;
	}

	plateOf(id: TopicId): Plate {
		const def = placeOf(id);
		return this.phone && def.tall ? def.tall : def.plate;
	}

	load(id: TopicId, signal?: AbortSignal): Promise<void> {
		const known = this.pending.get(id);
		if (known) return known;
		const run = (async () => {
			const def = placeOf(id), plate = this.plateOf(id);
			// the film is opened on its own: whatever happens to the rest, it is either kept with the place or let go
			const film = def.video ? openFilm((ext) => this.media(`${def.video}.${ext}`), signal) : Promise.resolve(null);
			let video: HTMLVideoElement | null = null,
				kept = false;
			// an engine let go of keeps nothing; a load called off fails at once (a picture still being decoded is
			// not waited for), so that it can be asked for again
			const off = () => new DOMException('the load was called off', 'AbortError');
			const over = () => {
				if (signal?.aborted) throw off();
				return this.gone;
			};
			// (its listener goes when the load ends, so that what was loaded is not held by the signal)
			let quit: (() => void) | undefined;
			const called = new Promise<never>((_, no) => {
				if (signal?.aborted) no(off());
				else if (signal) signal.addEventListener('abort', (quit = () => no(off())), { once: true });
			});
			try {
				const got = await Promise.race([
					Promise.all([
						loadGrid(this.media(`${plate.file}-c.webp`), signal),
						loadGrid(this.media(`${plate.file}-d.png`), signal),
						def.ways ? fetch(this.media(def.ways), { signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))) : undefined,
						film
					]),
					called
				]);
				const [colour, depth, ways] = got;
				video = got[3];
				if (over()) return;
				const tall = plate.aspect < 1;
				const w = def.windows?.(tall) ?? { wins: [] };
				const zone = def.zone;
				// the grain: as many rows of dots as give a cell of the asked size in the main view, as the pose
				// was made (a narrower view that draws the picture back keeps the same grain, and so does the door);
				// the head of an area's page is its main view where the place sets one there
				const want = this.grain.cell[this.phone ? 1 : 0];
				const pose = (this.head && this.kind !== 'door' && def.head?.[this.kind]) || def.work[this.kind];
				const main = frameOf(def, plate, this.kind, { x: 0, y: 0, w: this.w, h: this.h }, { ...pose, keep: undefined }).photo.h;
				const rows = want > 0 && this.h > 1 ? Math.min(plate.rows, Math.max(120, Math.round(main / want))) : plate.rows;
				const grid = rows < plate.rows ? coarser(colour, Math.round(rows * plate.aspect), rows) : colour;
				const cloud = buildCloud(
					{
						aspect: plate.aspect,
						horizon: plate.horizon,
						density: this.phone ? 0.72 : 1,
						dark: this.grain.dark,
						seed: 7 + plate.file.length * 31,
						windows: w.wins,
						zone: zone ? (u, v) => zone(u, v, tall) : undefined,
						far: def.far,
						// a film moves through the dark too (rain, steam): the dark keeps more dots to carry it
						night: def.night ?? (def.video ? 0.5 : undefined)
					},
					grid,
					depth
				);
				const flow = def.build(cloud, this.kind, w, { k: plate.rows / rows, work: this.grain.work }, this.head);
				const air = ways ? readWays(ways, this.kind, this.glx.maxTex, def.trail ?? TRAIL) : undefined;
				if (over()) return;
				this.loaded.set(id, {
					def,
					plate,
					rows,
					cloud: this.glx.uploadCloud(cloud),
					flow: this.glx.uploadFlow(flow),
					depth: flow.depth,
					air: air && this.glx.uploadPaths(air, def.trail ?? TRAIL),
					film: video ? { video, tex: this.glx.makeFilm(), at: -1, take: false, up: 0, fade: air ? 0 : 1, next: 0, lag: 0.1, asked: 0 } : undefined,
					clock: 0,
					idle: -1
				});
				kept = true;
			} finally {
				if (quit) signal?.removeEventListener('abort', quit);
				if (!kept) {
					if (video) shut(video);
					// the rest failed while the film was still opening: it is let go once it is open
					else film.then((v) => v && shut(v)).catch(() => {});
				}
			}
		})();
		this.pending.set(id, run);
		run.catch(() => this.pending.delete(id));
		return run;
	}

	/** Size of the canvas in CSS px. The backing store stays under about 8 megapixels. */
	resize(w: number, h: number) {
		this.w = w;
		this.h = h;
		let dpr = Math.min(window.devicePixelRatio || 1, 2);
		if (w * h * dpr * dpr > 8.3e6) dpr = Math.sqrt(8.3e6 / (w * h));
		this.glx.setSize(w, h, dpr);
	}

	get lost() {
		return this.glx.gl.isContextLost();
	}

	render(views: View[], dt: number) {
		if (this.gone || this.lost) {
			this.hold();
			return;
		}
		this.time += dt;
		// clocks: a place's dots work while some view asks for them, and start over once none does
		for (const [id, p] of this.loaded) {
			const asked = views.filter((v) => v.id === id && v.work > 0.001 && v.alpha > 0.001);
			if (asked.length) {
				p.idle = -1;
				p.clock += dt;
				// the turn of the cycle first, so that a floor asked on the same frame (a door that has just come into
				// sight, a page that is moving) is not undone by it
				if (p.def.cycle && p.clock >= p.def.cycle) p.clock -= p.def.cycle;
				const start = asked.find((v) => v.start !== undefined)?.start;
				if (start !== undefined) p.clock = start;
				const floor = Math.max(...asked.map((v) => v.floor ?? 0));
				if (floor > p.clock) p.clock = floor;
			} else {
				// the time up to this frame went to the last frame that asked: the count starts here (so it never runs
				// ahead of a stage that times an absence from the first frame a view is gone)
				p.idle = p.idle < 0 ? 0 : p.idle + dt;
				if (p.idle > IDLE) p.clock = 0;
			}
			// a film plays while its place is seen, and its newest frame colours the dots
			const f = p.film;
			if (f) {
				const v = f.video;
				const seen = !document.hidden && views.some((w) => w.id === id && w.alpha > 0.001);
				if (seen && v.paused) v.play().catch(() => {});
				else if (!seen && !v.paused) v.pause();
				// a jump that has ended: how long it took (the next one aims that far ahead). Its frame is taken at once,
				// even when the browser stayed on the frame it had, and the next correction waits a second from here
				if (f.asked && !v.seeking) {
					f.lag = Math.min(1.5, Math.max(0.05, 0.5 * f.lag + 0.5 * ((performance.now() - f.asked) / 1000)));
					f.asked = 0;
					f.take = true;
					f.next = this.time + 1;
				}
				// a film computed with the place's air, while its dots work, is held to their moment: how far a film time
				// is from it, round the air's period
				const air = p.air && p.idle < 0 ? p.air : undefined;
				const missOf = (t: number) => {
					if (!air || t < 0) return Infinity;
					const off = Math.abs((((t - p.clock) % air.period) + air.period) % air.period);
					return Math.min(off, air.period - off);
				};
				// the newest frame goes up before any correction; while a jump is under way the video still shows the
				// old frame, and it is not taken. Held to the dots' moment, a frame more than half a second from it and
				// further from it than the one on the texture is left (a jump that lands far off does not put its frame
				// over one that can still show; the one on the texture ages and goes instead)
				if (v.readyState >= 2 && !v.seeking && (f.take || v.currentTime !== f.at)) {
					const t = v.currentTime;
					if (!air || f.at < 0 || missOf(t) <= 0.5 || missOf(t) <= missOf(f.at)) {
						this.glx.frame(f.tex, v);
						f.at = t;
						f.up = this.time;
						f.take = false;
					}
				}
				// a film computed with the place's air shows the same moment of the gusts as its dots. The dots run on
				// the place's clock, which can start late in the period; when the film is off it by more than a quarter
				// second it is moved to it, aimed ahead by what a jump takes, at most once a second, and only to a time
				// the browser says it can reach
				if (seen && p.air && p.idle < 0 && v.readyState >= 1 && !v.seeking && this.time >= f.next) {
					const per = p.air.period;
					const round = (t: number) => ((t % per) + per) % per;
					const off = Math.abs(v.currentTime - round(p.clock)), miss = Math.min(off, per - off);
					const want = round(p.clock + f.lag);
					if (miss > 0.25 && reaches(v.seekable, want)) {
						v.currentTime = want;
						f.asked = performance.now();
						f.next = this.time + 1;
					}
				}
				// a film computed with the air shows only while its frame is new (taken in the last quarter second) and of
				// the dots' moment (within half a second): not the frame of another moment before a jump, nor a frame left
				// standing by a jump that does not end, even as the dots' clock passes its moment. A frame that has grown
				// old goes in 0.15 s. Past half a second off it may show less and less and none at 0.75 s: a frame that
				// drifts (the next is late) goes with its drift, not from one frame to the next, and a frame far off at
				// once (the dots' clock put on, or no frame yet) goes at once. While its place rests the film waits
				// faded, and comes back only with a new frame of the dots' moment
				let keep = true, cap = 1;
				if (p.air) {
					const miss = missOf(f.at);
					keep = !!air && miss <= 0.5 && this.time - f.up < 0.25;
					cap = air ? Math.min(1, Math.max(0, (0.75 - miss) / 0.25)) : 0;
				}
				f.fade = Math.min(cap, keep ? Math.min(1, f.fade + dt / 0.5) : Math.max(0, f.fade - dt / 0.15));
			}
		}
		this.glx.begin(this.time);
		for (const v of views) {
			const p = this.loaded.get(v.id);
			if (!p || v.alpha <= DRAWN || v.rect.w < 2 || v.rect.h < 2) continue;
			const { lens, cell } = frameOf(p.def, p.plate, v.kind, v.rect, v.pose, p.rows);
			const t = v.text;
			this.glx.view(v.rect, lens, t ? [t.x + t.w / 2, t.y + t.h / 2, t.w / 2, t.h / 2] : [0, 0, 0, 0], t ? (v.textA ?? 1) : 0, v.nav ?? -200);
			const cyc = p.def.cycle;
			const env = cyc ? smooth(0, 0.7, p.clock) * (1 - smooth(cyc - 1.7, cyc - 0.3, p.clock)) : 1;
			const workA = v.work * env;
			const dots = smooth(0.12, 0.7, v.morph);
			const share = v.share ?? 1;
			// a door much smaller than its plate has fewer pixels than the plate has dots; it draws
			// only as many as it can show, or the picture goes white
			const thin = v.kind === 'door' ? Math.min(1, (cell / 0.6) ** 2) : 1;
			const g = this.grain;
			this.glx.drawCloud(p.cloud, {
				dot: Math.max(cell * g.fill, 0.5),
				cell,
				morph: v.morph,
				gain: v.gain ?? g.gain,
				alpha: v.alpha / Math.sqrt(share),
				edge: dots,
				mode: p.def.mode,
				work: p.clock,
				workA,
				zone: [p.def.dim[0] * workA, p.def.dim[1] * workA, p.def.dim[2] * workA],
				cut: p.def.cut ?? [0, 0.001, 1],
				add: dots,
				share: share * thin,
				depth: g.depth,
				rim: g.rim,
				film: p.film && p.film.at >= 0 ? p.film.tex : null,
				filmA: smooth(0.3, 0.9, v.morph) * smooth(0, 0.6, workA) * (p.film?.fade ?? 1)
			});
			this.glx.drawFlow(p.flow, { work: p.clock, alpha: workA * v.alpha, sizeK: Math.min(2.4, Math.max(1, 1590 / lens.f)), rim: g.rim });
			if (p.air && p.def.air)
				this.glx.drawPaths(p.air, {
					work: p.clock,
					alpha: workA * v.alpha,
					// a dot of air is about the size of a dot of the place, and never too small to see
					dot: Math.max(1.7, Math.min(4.2, cell * g.fill * 1.08)),
					rim: g.rim,
					plate: [p.plate.aspect, p.plate.horizon, LENS_K],
					near: p.def.air,
					tone: p.def.tone ?? 0
				});
		}
	}

	dispose() {
		this.gone = true;
		document.removeEventListener('visibilitychange', this.onHide);
		this.canvas.removeEventListener('webglcontextlost', this.onLost);
		for (const p of this.loaded.values()) if (p.film) shut(p.film.video);
		this.loaded.clear();
		this.glx.dispose();
	}
}
