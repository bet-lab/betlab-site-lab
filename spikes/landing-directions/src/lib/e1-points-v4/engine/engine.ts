// Draws places on one canvas. The caller owns the loop and says, each frame, which places to draw
// where and how (a view); this keeps what is loaded, each place's working clock, and the lenses.
import type { TopicId } from '#lib/site/topics.js';
import { airAt, closer, readWays, SHARE } from './air.js';
import { buildCloud, coarser, LENS_K, loadGrid, loadPicture } from './cloud.js';
import { DotsGL, type CloudDraw, type CloudGPU, type FlowGPU, type Lens, type MindGPU, type AirGPU, type Rect, type BuildingGPU, type SkiesGPU, type EarthGPU, type FireGPU } from './gl.js';
import type { Grain } from './grain.js';
import { placeOf, type Kind, type Place, type Plate, type Pose } from './places.js';
import { none } from './work.js';
import { buildBuilding } from './building.js';
import { copiesAt, endAt, photoAt, streetOf, walk, type Copies } from './avenue.js';
import { buildEarth, earthAt } from './earth.js';
import { buildPlume, fireAt } from './plume.js';
import { buildMind, leftOf, mindAt } from './mind.js';
import { buildSkies, nearer, shotAt, slatsAt, TURNS } from './skies.js';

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
	/** the wind between this place and the next: how far it has come (0…1), whether it takes the dots off (1) or brings
	 *  them (-1), and which one it is */
	gust?: [number, number, number];
	/** height of the head line over the view */
	nav?: number;
	/** the least the place's clock may read, and the most (the landing ties it to the scroll; it runs back to the most) */
	floor?: number;
	ceil?: number;
	/** what the place's clock is set to on this frame, once (a door that has just come into sight starts on its moment) */
	start?: number;
};

/** A film that colours a place's dots; at: the film time of the frame on the texture (-1 none yet). */
type Film = { video: HTMLVideoElement; tex: WebGLTexture; at: number };
/** rows: how many rows of dots the place was built with (the grain decides; never more than the plate has);
 * idle: how long no view has asked for it, counted from the first frame that does not (-1 while one does, and
 * before the first unasked frame has been drawn) */
type Loaded = { def: Place; plate: Plate; rows: number; cloud: CloudGPU; flow: FlowGPU; depth?: number; air?: AirGPU; fine?: CloudGPU & { rows: number }; house?: BuildingGPU; skies?: SkiesGPU; mind?: MindGPU; earth?: EarthGPU; fire?: FireGPU; film?: Film; clock: number; idle: number };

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
	private copies: Copies = { data: new Float32Array(0), near: new Float32Array(0), aside: new Float32Array(0), count: 0 };
	// a hidden tab draws nothing, so nothing would stop its films: they stop here
	private onHide = () => {
		if (document.hidden) this.hold();
	};
	// nor does a canvas whose drawing surface the browser has taken away
	private onLost = () => this.hold();
	/** how strongly the lights glow */
	bloom = 0.3;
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
			// the file of the air's ways: called off with the load, and when the rest fails before it has come
			const ways = new AbortController();
			const called = new Promise<never>((_, no) => {
				if (signal?.aborted) {
					ways.abort();
					no(off());
				} else if (signal)
					signal.addEventListener(
						'abort',
						(quit = () => {
							ways.abort();
							no(off());
						}),
						{ once: true }
					);
			});
			try {
				const got = await Promise.race([
					Promise.all([
						loadGrid(this.media(`${plate.file}-c.webp`), signal),
						loadGrid(this.media(`${plate.file}-d.png`), signal),
						def.face && !def.skies ? loadGrid(this.media(`${def.face}.webp`), signal) : undefined,
						def.air ? fetch(this.media(def.air.ways), { signal: ways.signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))) : undefined,
						film,
						!this.head && def.skies ? loadPicture(this.media(`${def.skies(plate.aspect < 1).file}.webp`), signal) : undefined,
						!this.head && def.air ? loadGrid(this.media(`${def.air.first.file}.webp`), signal) : undefined
					]),
					called
				]);
				const [colour, depth, face, paths] = got;
				video = got[4];
				const picture = got[5], close = got[6];
				if (over()) return;
				const tall = plate.aspect < 1;
				const w = def.windows?.(tall) ?? { wins: [] };
				// (the head of the area's page has a drawing of its own)
				const mind = this.head ? undefined : def.mind;
				const [m0, m1, m2, m3] = mind?.wall ?? [0, 0, 0, 0];
				const zone = mind ? (u: number, v: number) => (u > m0 && u < m1 && v > m2 - 0.03 && v < m3 ? 2 : 1) : def.zone;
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
						windows: mind ? [] : w.wins,
						zone: zone ? (u, v) => zone(u, v, tall) : undefined,
						far: def.far,
						level: def.level,
						// a film moves through the dark too (rain, steam): the dark keeps more dots to carry it
						night: def.video ? 0.5 : undefined
					},
					grid,
					depth
				);
				const under = this.head ? undefined : def.earth;
				const fire = this.head ? undefined : def.fire;
				const flow = mind || under || fire ? none() : def.build(cloud, this.kind, w, { k: plate.rows / rows, work: this.grain.work }, this.head);
				// (the head of the area's page has a drawing of its own)
				const street = this.head ? undefined : def.avenue?.(tall);
				const house = street && face ? this.glx.uploadBuilding(buildBuilding(face, street.size, this.phone ? 220 : 280, 29), street.many * 2 + 2) : undefined;
				const sky = picture && def.skies?.(tall);
				const skies = sky ? this.glx.uploadSkies(sky, buildSkies(sky, plate, grid, depth, 61), picture, plate.horizon) : undefined;
				picture?.close();
				const air = paths && def.air ? readWays(paths, this.kind, this.glx.maxTex, def.air, colour) : undefined;
				// where a place opens close to a part of its picture, that part is cut finer: the same grain, seen from there
				let fine: (CloudGPU & { rows: number }) | undefined;
				if (close && def.air) {
					const { first: { part, within }, seat } = def.air, [u0, u1, v0, v1] = part;
					const n = Math.min(close.h, Math.round(rows * closer(def.air, this.kind) * (v1 - v0))), full = n / (v1 - v0);
					const cut = coarser(close, Math.round(full * plate.aspect * (u1 - u0)), n);
					const near = buildCloud({ aspect: plate.aspect, horizon: plate.horizon, density: 1, dark: this.grain.dark, seed: 23, zone: zone ? (u, v) => zone(u, v, tall) : undefined, part, within, level: def.level, first: (u, v) => ((u - seat[0]) / seat[2]) ** 2 + ((v - seat[1]) / seat[3]) ** 2 < 1.4 }, cut, depth);
					fine = { ...this.glx.uploadCloud(near), rows: full };
				}
				if (over()) return;
				this.loaded.set(id, {
					def,
					plate,
					rows,
					cloud: this.glx.uploadCloud(cloud),
					flow: this.glx.uploadFlow(flow),
					depth: flow.depth,
					house,
					skies,
					mind: mind && this.glx.uploadMind(buildMind(mind, plate, colour, this.phone ? 150 : 190, 83)),
					earth: under && this.glx.uploadEarth(buildEarth(under, plate, depth, this.phone ? 26000 : 52000, 97)),
					fire: fire && this.glx.uploadFire(buildPlume(fire, plate, this.phone ? 46000 : 132000, 41)),
					air: air && this.glx.uploadAir(air),
					fine,
					film: video ? { video, tex: this.glx.makeFilm(), at: -1 } : undefined,
					clock: 0,
					idle: -1
				});
				kept = true;
			} finally {
				if (quit) signal?.removeEventListener('abort', quit);
				if (!kept) {
					ways.abort();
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
				const ceil = asked.find((v) => v.ceil !== undefined)?.ceil;
				if (ceil !== undefined && p.clock > ceil) p.clock = Math.max(ceil, ceil + (p.clock - ceil) * Math.exp(-dt * 7) - dt);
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
				if (v.readyState >= 2 && v.currentTime !== f.at) {
					this.glx.frame(f.tex, v);
					f.at = v.currentTime;
				}
			}
		}
		this.glx.begin(this.time);
		for (const v of views) {
			const p = this.loaded.get(v.id);
			if (!p || v.alpha <= DRAWN || v.rect.w < 2 || v.rect.h < 2) continue;
			const own = p.house && p.def.avenue?.(p.plate.aspect < 1), street = own && streetOf(own, v.kind);
			const pose = street ? walk(street, v.pose, p.clock, v.kind, p.plate.horizon) : p.skies ? nearer(v.pose, p.clock, v.kind) : v.pose;
			const { lens, cell } = frameOf(p.def, p.plate, v.kind, v.rect, pose, p.rows);
			const mind = p.mind && (p.mind.state = mindAt(p.mind.data, p.clock, v.kind, v.rect.w, v.rect.h, p.def.work[v.kind].cam, p.mind.state)), left = mind && leftOf(p.clock);
			if (mind) {
				// from the photograph's frame to the one that shows the whole
				const go = (a: number, b: number) => a + (b - a) * mind.loose;
				lens.f = go(lens.f, mind.f);
				lens.shift = [go(lens.shift[0], mind.shift[0]), go(lens.shift[1], mind.shift[1])];
			}
			const earth = p.earth && earthAt(p.clock, v.kind, v.rect.w, v.rect.h, lens.cam);
			if (earth) {
				const go = (a: number, b: number) => a + (b - a) * earth.down;
				lens.cam = earth.cam;
				lens.f = go(lens.f, earth.f);
				lens.shift = [go(lens.shift[0], earth.shift[0]), go(lens.shift[1], earth.shift[1])];
			}
			const fire = p.fire && fireAt(p.clock, v.kind);
			if (fire) {
				lens.cam = [lens.cam[0] + fire.cam[0], lens.cam[1] + fire.cam[1], lens.cam[2] + fire.cam[2]];
				lens.focus -= fire.cam[2];
			}
			const air = p.air && p.def.air && airAt(p.clock, v.kind, !!p.fine && v.kind !== 'door', p.def.air, p.plate, lens, v.rect.w, v.rect.h);
			if (air) {
				lens.cam = [lens.cam[0] + air.cam[0], lens.cam[1] + air.cam[1], lens.cam[2] + air.cam[2]];
				lens.shift = [lens.shift[0] + air.shift[0], lens.shift[1] + air.shift[1]];
				lens.focus -= air.cam[2];
				// (what lies between that near an eye and the glass would come out as large pale discs)
				lens.aperture *= 1 - air.near;
			}
			const t = v.text;
			this.glx.view(v.rect, lens, t ? [t.x + t.w / 2, t.y + t.h / 2, t.w / 2, t.h / 2] : [0, 0, 0, 0], t ? (v.textA ?? 1) : 0, v.nav ?? -200, v.gust);
			const cyc = p.def.cycle;
			const env = cyc ? smooth(0, 0.7, p.clock) * (1 - smooth(cyc - 1.7, cyc - 0.3, p.clock)) : 1;
			const workA = v.work * env;
			const dots = smooth(0.12, 0.7, v.morph);
			const share = v.share ?? 1;
			// a door much smaller than its plate has fewer pixels than the plate has dots; it draws
			// only as many as it can show, or the picture goes white
			const thin = v.kind === 'door' ? Math.min(1, (cell / 0.6) ** 2) : 1;
			const g = this.grain;
			const stands = street && photoAt(p.clock), shot = p.skies && shotAt(p.clock);
			// (the finer cut stays where the person is; the door has none)
			const first = p.fine && air && v.kind !== 'door' && p.def.air ? p.def.air.first : undefined, seat = p.def.air?.seat ?? [0, 0, 0, 0], hide = air && air.near > 0 && p.def.air ? p.def.air.hides : undefined;
			const draw: CloudDraw = {
				dot: Math.max(cell * g.fill, 0.5),
				cell,
				morph: v.morph,
				gain: v.gain ?? g.gain,
				alpha: v.alpha / Math.sqrt(share),
				edge: dots,
				mode: mind ? 0 : p.def.mode,
				spin: mind,
				hearth: earth && [...earth.hearth, earth.down * 0.9],
				glow: earth?.glow,
				lamp: p.fire && fire ? [...p.fire.data.lamp, 1.5 * fire.light * workA] : undefined,
				work: p.clock,
				workA,
				zone: left ? [1 - left.around, 1 - left.building, 0] : shot !== undefined ? [1 - shot, 1 - shot, 1 - shot] : stands ? [1 - stands.building, 1 - stands.around, 1 - stands.sky] : earth ? [earth.open, 0, 0] : air ? [p.def.dim[0] * workA * (1 - 0.3 * air.near), p.def.dim[1] * workA * air.loose, 0] : [p.def.dim[0] * workA, p.def.dim[1] * workA, p.def.dim[2] * workA],
				cut: p.def.cut ?? [0, 0.001, 1],
				add: dots,
				share: share * thin,
				depth: g.depth,
				rim: g.rim,
				film: p.film && p.film.at >= 0 ? p.film.tex : null,
				filmA: smooth(0.3, 0.9, v.morph) * smooth(0, 0.6, workA),
				part: first && air ? { at: first.part, k: [1, air.fine, first.within], seat } : undefined,
				close: air?.near,
				hide
			};
			this.glx.drawCloud(p.cloud, draw);
			if (p.fine && first && air) {
				const c = (cell * p.rows) / p.fine.rows;
				this.glx.drawCloud(p.fine, { ...draw, dot: c * g.fill, cell: c, part: { at: first.part, k: [-1, air.fine, first.within], seat }, lead: air.fine <= 0 });
			}
			if (p.house && street) {
				this.copies = copiesAt(street, p.clock, lens.cam, this.copies);
				const grain = Math.max(0.6, v.kind === 'door' ? 2.4 : g.cell[this.phone ? 1 : 0]);
				this.glx.drawBuildings(p.house, this.copies, { dot: grain * g.fill, cell: grain, f: lens.f, gain: v.gain ?? g.gain, alpha: v.alpha, rim: g.rim, fog: [4, 0.04], pond: street.pond, air: 0.26, half: v.rect.w / 2, shift: lens.shift[0], end: endAt(street, p.clock, lens.cam) });
			}
			if (p.skies) {
				const { sky } = p.skies, { aspect, horizon } = p.plate;
				/** where a point of the plate, `off` away, stands on the view */
				const at = (u: number, s: number, off: number): [number, number] => {
					const z = Math.max(0.02, off - lens.cam[2]), k = (LENS_K * off * lens.f) / z;
					return [v.rect.w / 2 + lens.shift[0] + (u - 0.5) * aspect * k - (lens.cam[0] * lens.f) / z, v.rect.h / 2 + lens.shift[1] + (s - horizon) * k + (lens.cam[1] * lens.f) / z];
				};
				/** a box of the building there: x from, x to, y from, y to */
				const boxOf = ([u0, u1, v0]: [number, number, number]): [number, number, number, number] => {
					const a = at(u0, v0, sky.z), b = at(u1, sky.mirror, sky.z);
					return [a[0], b[0], a[1], b[1]];
				};
				const { quay, off } = sky.pond;
				this.glx.drawSkies(
					p.skies,
					slatsAt(p.clock, v.rect.w, v.kind === 'door'),
					{ body: boxOf(sky.body), pent: boxOf(sky.pent), quay: [...at(0, quay[0], off[0]), ...at(1, quay[1], off[1])], dot: Math.max(cell * g.fill, 0.5), rim: g.rim, depth: g.depth, gain: v.gain ?? g.gain, alpha: v.alpha, work: p.clock, horizon: v.rect.h / 2 + lens.shift[1], spark: TURNS.spark, spread: TURNS.spread },
					v.rect.w,
					v.rect.h
				);
			}
			if (p.mind && mind && left) {
				const grain = Math.max(0.6, v.kind === 'door' ? 2.4 : g.cell[this.phone ? 1 : 0]);
				this.glx.drawMind(p.mind, mind, { dot: grain * g.fill, cell: grain, f: lens.f, gain: v.gain ?? g.gain, alpha: v.alpha * (1 - left.building), rim: g.rim, thread: this.phone || v.kind === 'door' ? 0.75 : 1 });
			}
			if (p.earth && earth) {
				const grain = Math.max(0.6, v.kind === 'door' ? 2.4 : g.cell[this.phone ? 1 : 0]);
				this.glx.drawEarth(p.earth, earth, { dot: grain * g.fill, k: Math.min(1.2, Math.max(0.6, lens.f / 1590)), gain: v.gain ?? g.gain, alpha: v.alpha, rim: g.rim, thread: this.phone || v.kind === 'door' ? 0.8 : 1.15, share: v.kind === 'door' ? 0.4 : 1 });
			}
			if (p.fire && p.def.fire) {
				const grain = Math.max(0.6, v.kind === 'door' ? 2.4 : g.cell[this.phone ? 1 : 0]);
				this.glx.drawFire(p.fire, { work: p.clock, dot: grain * g.fill, gain: 1.1, alpha: workA * v.alpha, rim: g.rim, share: v.kind === 'door' ? 0.35 : 1, wind: p.def.fire.wind[v.kind] });
			}
			this.glx.drawFlow(p.flow, { work: p.clock, alpha: workA * v.alpha, sizeK: Math.min(2.4, Math.max(1, 1590 / lens.f)), rim: g.rim });
			if (p.air && p.def.air && air)
				this.glx.drawAir(p.air, {
					work: p.clock,
					alpha: workA * v.alpha,
					// a dot of air is about the size of a dot of the place, and never too small to see
					dot: Math.max(1.7, Math.min(4.2, cell * g.fill * 1.08)),
					gain: 1,
					rim: g.rim,
					front: air.front,
					loose: air.loose,
					plate: [p.plate.aspect, p.plate.horizon, LENS_K],
					near: p.def.air.near,
					room: p.def.air.room,
					seat: p.def.air.seat,
					// the door shows a thinner crowd than the view the ways were read for: its share of the file's rows,
					// never more than were read
					ways: v.kind === 'door' ? Math.round(p.air.all * SHARE.door) : Infinity,
					hide: hide ?? [0, 0, 0, 0]
				});
		}
		this.glx.end(this.bloom);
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
