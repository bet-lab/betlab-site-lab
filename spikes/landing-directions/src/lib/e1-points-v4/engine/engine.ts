// Draws places on one canvas. The caller owns the loop and says, each frame, which places to draw
// where and how (a view); this keeps what is loaded, each place's working clock, and the lenses.
import type { TopicId } from '#lib/site/topics.js';
import { airAt, closer, readReadings, readWays, SHARE, type AirTold, type Readings } from './air.js';
import { buildCloud, coarser, LENS_K, loadGrid, loadPicture } from './cloud.js';
import { DotsGL, type CloudDraw, type CloudGPU, type Lens, type MindGPU, type AirGPU, type Rect, type BuildingGPU, type MorningsGPU, type SkiesGPU, type SkylineGPU, type SunsGPU, type CityGPU, type EarthGPU, type FallsGPU, type LayersGPU } from './gl.js';
import type { Grain } from './grain.js';
import { placeOf, type Kind, type Place, type Plate, type Pose } from './places.js';
import { buildBuilding } from './building.js';
import { copiesAt, endAt, photoAt, streetOf, walk, type Copies } from './avenue.js';
import { taughtAt } from './city.js';
import { buildEarth, earthAt } from './earth.js';
import { fallsAt, layOf as fallsLayOf, plateAt as roofAt } from './falls.js';
import { layersAt, layOf as layersLayOf, plateAt as skyAt, readStir } from './layers.js';
import { buildMind, leftOf, mindAt } from './mind.js';
import { buildSkies, nearer, shotAt, slatsAt, TURNS } from './skies.js';
import { layOf, morningsAt, piecesAt, plateAt } from './mornings.js';
import type { Hush } from './water.js';
import { cityOf, netOf, leftAt, skylineAt, towersAt } from './skyline.js';
import { layOf as sunsLayOf, leftAt as sunsLeftAt, netOf as sunsNetOf, sunsAt, townAt } from './suns.js';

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
	/** what is written into the place's picture itself */
	tell?: Hush[];
	/** the wind between this place and the next: how far it has come (0…1), whether it takes the dots off (1) or brings
	 *  them (-1), and which one it is */
	gust?: [number, number, number];
	/** height of the head line over the view */
	nav?: number;
	/** what the place's clock reads: the landing tells a place's story by the scroll, to and fro. What only moves about it
	 *  has a time of its own (`run`), which goes on all the while. Without it the clock goes by time as well */
	story?: number;
	/** the least a clock that goes by time may read */
	floor?: number;
	/** what the place's clock is set to on this frame, once (a door that has just come into sight starts on its moment) */
	start?: number;
};

/** rows: how many rows of dots the place was built with (the grain decides; never more than the plate has);
 * idle: how long no view has asked for it, counted from the first frame that does not (-1 while one does, and
 * before the first unasked frame has been drawn) */
type Loaded = { def: Place; plate: Plate; rows: number; cloud: CloudGPU; air?: AirGPU & { read?: Readings; told?: AirTold }; fine?: CloudGPU & { rows: number }; house?: BuildingGPU; mornings?: MorningsGPU; skyline?: SkylineGPU; suns?: SunsGPU; city?: CityGPU; skies?: SkiesGPU; mind?: MindGPU; earth?: EarthGPU; falls?: FallsGPU; layers?: LayersGPU; clock: number; run: number; idle: number };

const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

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
	const sx = pose.shift[0] * hp, sy = cy - rect.h / 2 + pose.shift[1] * hp;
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
	/** how strongly the lights glow */
	bloom = 0.3;
	readonly kind: 'wide' | 'phone';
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
			let kept = false;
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
						def.face && def.avenue ? loadGrid(this.media(`${def.face}.webp`), signal) : undefined,
						def.air ? fetch(this.media(def.air.ways), { signal: ways.signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))) : undefined,
						def.skies ? loadPicture(this.media(`${def.skies(plate.aspect < 1).file}.webp`), signal) : (def.mornings || def.skyline || def.suns || def.city || def.falls || def.layers) && def.face ? loadPicture(this.media(`${def.face}.webp`), signal) : undefined,
						!this.head && def.air ? loadGrid(this.media(`${def.air.first.file}.webp`), signal) : undefined,
						!this.head && def.air ? fetch(this.media(def.air.read), { signal: ways.signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))) : undefined,
						def.layers ? fetch(this.media(def.layers), { signal: ways.signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))) : undefined
					]),
					called
				]);
				const [colour, depth, face, paths, picture, close, cells, stir] = got;
				if (over()) return;
				const tall = plate.aspect < 1;
				const mind = def.mind;
				const [m0, m1, m2, m3] = mind?.wall ?? [0, 0, 0, 0];
				const zone = mind ? (u: number, v: number) => (u > m0 && u < m1 && v > m2 - 0.03 && v < m3 ? 2 : 1) : def.zone;
				// the grain: as many rows of dots as give a cell of the asked size in the main view (the door keeps the
				// same grain); the head of an area's page is its main view where the place sets one there
				const want = this.grain.cell[this.phone ? 1 : 0];
				const pose = (this.head && def.head?.[this.kind]) || def.work[this.kind];
				const main = frameOf(def, plate, this.kind, { x: 0, y: 0, w: this.w, h: this.h }, pose).photo.h;
				const rows = want > 0 && this.h > 1 ? Math.min(plate.rows, Math.max(120, Math.round(main / want))) : plate.rows;
				const grid = rows < plate.rows ? coarser(colour, Math.round(rows * plate.aspect), rows) : colour;
				const cloud = buildCloud(
					{
						aspect: plate.aspect,
						horizon: plate.horizon,
						density: this.phone ? 0.72 : 1,
						dark: this.grain.dark,
						seed: 7 + plate.file.length * 31,
						windows: def.windows?.(tall),
						zone: zone ? (u, v) => zone(u, v, tall) : undefined,
						far: def.far,
						level: def.level,
						foot: def.foot?.[this.kind]
					},
					grid,
					depth
				);
				const under = def.earth;
				const street = def.avenue?.(tall);
				const house = street && face ? this.glx.uploadBuilding(buildBuilding(face, street.size, this.phone ? 220 : 280, 29), street.many * 2 + 2) : undefined;
				const sky = picture && def.skies?.(tall);
				const skies = sky ? this.glx.uploadSkies(sky, buildSkies(sky, plate, grid, depth, 61), picture, plate.horizon) : undefined;
				const mornings = picture && def.mornings ? this.glx.uploadMornings(picture) : undefined;
				const skyline = picture && def.skyline ? this.glx.uploadSkyline(picture) : undefined;
				const suns = picture && def.suns ? this.glx.uploadSuns(picture, this.phone ? 420 : 640) : undefined;
				const city = picture && def.city ? this.glx.uploadCity(picture) : undefined;
				const falls = picture && def.falls ? this.glx.uploadFalls(picture) : undefined;
				const layers = picture && stir ? this.glx.uploadLayers(picture, readStir(stir)) : undefined;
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
					house,
					skies,
					mornings,
					skyline,
					suns,
					city,
					mind: mind && this.glx.uploadMind(buildMind(mind, plate, colour, this.phone ? 150 : 190, 83)),
					earth: under && this.glx.uploadEarth(buildEarth(under, plate, colour, depth, this.phone ? 26000 : 52000, this.phone ? 0.0034 : 0.0021, this.phone ? 58 : 30, 97)),
					falls,
					layers,
					air: air && Object.assign(this.glx.uploadAir(air), { read: cells && readReadings(cells) }),
					fine,
					clock: 0,
					run: 0,
					idle: -1
				});
				kept = true;
			} finally {
				if (quit) signal?.removeEventListener('abort', quit);
				if (!kept) ways.abort();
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

	/** what the places have come to whose pictures are written into (once they are in): the nights of the first, the day of
	 *  the second, the falls of the third, the year of the fourth, the air of the fifth */
	get told() {
		const of = (id: TopicId) => this.loaded.get(id);
		return { nights: of('probabilistic')?.mornings?.state, day: of('ai')?.skyline?.state, suns: of('ai')?.suns?.state, city: of('ai')?.city?.state, falls: of('exergy')?.falls?.state, layers: of('exergy')?.layers?.state, year: of('renewable')?.earth?.state, air: of('environment')?.air?.told };
	}

	get lost() {
		return this.glx.gl.isContextLost();
	}

	render(views: View[], dt: number) {
		if (this.gone || this.lost) return;
		this.time += dt;
		// clocks: a place's dots work while some view shows them, and start over once none does
		for (const [id, p] of this.loaded) {
			const asked = views.filter((v) => v.id === id && v.alpha > 0.001);
			if (asked.length) {
				p.idle = -1;
				p.run += dt;
				const story = asked.find((v) => v.story !== undefined)?.story;
				if (story !== undefined) p.clock = story;
				else {
					p.clock += dt;
					const start = asked.find((v) => v.start !== undefined)?.start;
					if (start !== undefined) p.clock = start;
					p.clock = Math.max(p.clock, ...asked.map((v) => v.floor ?? 0));
					// (what moves about it goes on from the still that it takes over from)
					p.run = p.clock;
				}
			} else {
				// the time up to this frame went to the last frame that asked: the count starts here (so it never runs
				// ahead of a stage that times an absence from the first frame a view is gone)
				p.idle = p.idle < 0 ? 0 : p.idle + dt;
				if (p.idle > IDLE) p.clock = p.run = 0;
			}
		}
		this.glx.begin(this.time);
		for (const v of views) {
			const p = this.loaded.get(v.id);
			if (!p || v.alpha <= DRAWN || v.rect.w < 2 || v.rect.h < 2) continue;
			const own = p.house && p.def.avenue?.(p.plate.aspect < 1), street = own && streetOf(own, v.kind);
			const pose = street ? walk(street, v.pose, p.clock, v.kind, p.plate.horizon) : p.skies ? nearer(v.pose, p.clock, v.kind) : v.pose;
			const { lens, cell, photo } = frameOf(p.def, p.plate, v.kind, v.rect, pose, p.rows);
			const mind = p.mind && (p.mind.state = mindAt(p.mind.data, p.clock, v.kind, v.rect.w, v.rect.h, p.def.work[v.kind].cam, p.mind.state)), left = mind && leftOf(p.clock);
			if (mind) {
				// from the photograph's frame to the one that shows the whole
				const go = (a: number, b: number) => a + (b - a) * mind.loose;
				lens.f = go(lens.f, mind.f);
				lens.shift = [go(lens.shift[0], mind.shift[0]), go(lens.shift[1], mind.shift[1])];
			}
			const earth = p.earth && (p.earth.state = earthAt(p.earth.state, p.clock, p.run, this.head, v.kind, v.rect.w, v.rect.h, lens.cam));
			if (earth) {
				const go = (a: number, b: number) => a + (b - a) * earth.down;
				lens.cam = earth.cam;
				lens.f = go(lens.f, earth.lay.f);
				lens.shift = [go(lens.shift[0], earth.lay.shift[0]), go(lens.shift[1], earth.lay.shift[1])];
			}
			const taught = p.city && (p.city.state = taughtAt(p.city.state, p.clock, p.run, v.kind, v.rect.w, v.rect.h, lens, this.head, Math.max(0.6, v.kind === 'door' ? 2 : this.grain.cell[this.phone ? 1 : 0]) * 0.8));
			if (taught) {
				lens.cam = taught.cam;
				lens.f = taught.f;
				lens.shift = taught.shift;
				lens.focus = taught.focus;
				lens.aperture = taught.aperture;
			}
			const falls = p.falls && (p.falls.state = fallsAt(p.falls.state, p.clock, p.run)), roof = falls ? roofAt(p.clock) : p.layers && skyAt(p.clock);
			const layers = p.layers && (p.layers.state = layersAt(p.layers.state, p.layers.stir, p.clock, p.run, this.head || v.kind === 'door', p.def.moment));
			const air = p.air && p.def.air && airAt(p.clock, p.run, v.kind, !!p.fine && v.kind !== 'door', p.def.air, p.plate, lens, v.rect.w, v.rect.h);
			if (air) {
				lens.cam = [lens.cam[0] + air.cam[0], lens.cam[1] + air.cam[1], lens.cam[2] + air.cam[2]];
				lens.shift = [lens.shift[0] + air.shift[0], lens.shift[1] + air.shift[1]];
				lens.focus -= air.cam[2];
				// (what lies between that near an eye and the glass would come out as large pale discs)
				lens.aperture *= 1 - air.near;
				if (p.air?.read && p.def.air && v.kind !== 'door') p.air.told = { clock: p.clock, run: p.run, read: p.air.read, lens, w: v.rect.w, h: v.rect.h, plate: p.plate, near: p.def.air.near };
			}
			const t = v.text;
			this.glx.view(v.rect, lens, t ? [t.x + t.w / 2, t.y + t.h / 2, t.w / 2, t.h / 2] : [0, 0, 0, 0], t ? (v.textA ?? 1) : 0, v.nav ?? -200, v.gust);
			const workA = v.work;
			const dots = smooth(0.12, 0.7, v.morph);
			const share = v.share ?? 1;
			// a door much smaller than its plate has fewer pixels than the plate has dots; it draws
			// only as many as it can show, or the picture goes white
			const thin = v.kind === 'door' ? Math.min(1, (cell / 0.6) ** 2) : 1;
			const g = this.grain;
			const stands = street ? photoAt(p.clock) : p.mornings && (v.kind === 'door' ? { building: 0, around: 0, sky: 0 } : plateAt(p.clock)), shot = p.skies && shotAt(p.clock), gone = (p.skyline || p.suns) && (v.kind === 'door' ? [2, 0.1] : p.suns ? sunsLeftAt(p.clock) : leftAt(p.clock));
			// (the finer cut stays where the person is; the door has none)
			const first = p.fine && air && v.kind !== 'door' && p.def.air ? p.def.air.first : undefined, seat = p.def.air?.seat ?? [0, 0, 0, 0], hide = air && air.near > 0 && p.def.air ? p.def.air.hides : undefined;
			const draw: CloudDraw = {
				dot: Math.max(cell * g.fill, 0.5),
				cell,
				morph: v.morph,
				gain: v.gain ?? g.gain,
				alpha: v.alpha / Math.sqrt(share),
				edge: dots,
				foot: p.def.foot?.[this.kind],
				spin: mind,
				hearth: roof ? [roof.lamps, roof.lamps, 0, 0] : earth && [...earth.hearth, earth.down * 0.9],
				zone: roof ? [1 - roof.roof, 1 - roof.city, 1 - roof.behind] : left ? [1 - left.around, 1 - left.building, 0] : shot !== undefined ? [1 - shot, 1 - shot, 1 - shot] : stands ? [1 - stands.building, 1 - stands.around, 1 - stands.sky] : earth ? [earth.open, 0.88 * earth.open, 0.6 * earth.open] : air ? [p.def.dim[0] * workA * (1 - 0.3 * air.near), p.def.dim[1] * workA * air.loose, 0.96 * workA * air.loose] : [p.def.dim[0] * workA, p.def.dim[1] * workA, p.def.dim[2] * workA],
				fade: stands && 'left' in stands ? [...(p.plate.aspect < 1 ? [0, 0.06, 0.24] : [0.17, 0.283, 0.385]), stands.left] as [number, number, number, number] : undefined,
				leave: gone && [(gone[0] * v.rect.w - photo.x) / photo.w, (gone[1] * v.rect.w) / photo.w],
				add: dots,
				share: share * thin,
				depth: g.depth,
				rim: g.rim,
				part: first && air ? { at: first.part, k: [1, air.fine, first.within], seat } : undefined,
				close: air?.near,
				hide,
				tell: (air || taught) && v.tell,
				taught
			};
			// (a photograph that has given way to what is drawn over it is not gone through dot by dot)
			const over = draw.zone.every((z) => z >= 1) || (!!gone && gone[0] > 0.999 + 0.5 * gone[1]);
			const grown = Math.max(0.6, v.kind === 'door' ? 2 : g.cell[this.phone ? 1 : 0]), lesson = { dot: grown * g.fill, alpha: v.alpha, rim: g.rim, work: p.clock, tell: v.tell };
			if (p.city && taught) this.glx.drawTown(p.city, taught, lesson);
			if (!over) this.glx.drawCloud(p.cloud, draw);
			if (p.city && taught) this.glx.drawLesson(p.city, taught, lesson);
			if (p.fine && first && air) {
				const c = (cell * p.rows) / p.fine.rows;
				const cut: CloudDraw = { ...draw, dot: c * g.fill, cell: c, part: { at: first.part, k: [-1, air.fine, first.within], seat }, lead: air.fine <= 0 };
				this.glx.drawCloud(p.fine, cut);
				// what the wet paving mirrors of it: fewer dots, each a little larger (the paving's own mirror nothing and stay out)
				if (air.fine > 0 && p.def.air) this.glx.drawCloud(p.fine, { ...cut, dot: cut.dot * 1.25, share: cut.share * 0.6, zone: [1, cut.zone[1], cut.zone[2]], wet: [p.def.air.wet[0], p.def.air.wet[1][this.kind] * air.fine] });
			}
			if (p.house && street) {
				this.copies = copiesAt(street, p.clock, lens.cam, this.copies);
				const grain = Math.max(0.6, v.kind === 'door' ? 2.4 : g.cell[this.phone ? 1 : 0]);
				this.glx.drawBuildings(p.house, this.copies, { dot: grain * g.fill, cell: grain, f: lens.f, gain: v.gain ?? g.gain, alpha: v.alpha, rim: g.rim, fog: [4, 0.04], pond: street.pond, air: 0.26, half: v.rect.w / 2, shift: lens.shift[0], end: endAt(street, p.clock, lens.cam) });
			}
			if (p.mornings && p.def.mornings) {
				const { lattice, z } = p.def.mornings(p.plate.aspect < 1), { aspect, horizon } = p.plate, door = v.kind === 'door';
				const k = (LENS_K * z * lens.f) / Math.max(0.02, z - lens.cam[2]);
				const lay = layOf(v.rect.w, v.rect.h, v.kind), s = morningsAt(p.mornings.state, p.clock, p.run, lay.cols), grain = Math.max(0.6, door ? 2 : g.cell[this.phone ? 1 : 0]);
				const many = piecesAt(s, lay, lattice, (a, b) => [v.rect.w / 2 + lens.shift[0] + (a - 0.5) * aspect * k - (lens.cam[0] * lens.f) / (z - lens.cam[2]), v.rect.h / 2 + lens.shift[1] + (b - horizon) * k + (lens.cam[1] * lens.f) / (z - lens.cam[2])], p.clock, door, grain);
				this.glx.drawMornings(p.mornings, lay, many, { dot: grain * g.fill, cell: grain, gain: v.gain ?? g.gain, alpha: v.alpha, rim: g.rim, work: p.clock, door, thread: this.phone || door ? 0.8 : 1.1, dark: g.dark, tell: v.tell });
			}
			if (p.skyline) {
				const door = v.kind === 'door', grain = Math.max(0.6, door ? 2 : g.cell[this.phone ? 1 : 0]), city = cityOf(v.rect.w, v.rect.h, v.kind), s = skylineAt(p.skyline.state, p.clock, p.run);
				const net = netOf(city, (a, b) => [photo.x + a * photo.w, photo.y + b * photo.h], p.clock, s.table);
				// (houses this far off are drawn finer than the photograph)
				this.glx.drawSkyline(p.skyline, city, net, towersAt(s, city, p.clock, grain * 0.72), { fine: 0.72, dot: grain * g.fill, cell: grain, gain: v.gain ?? g.gain, alpha: v.alpha, rim: g.rim, work: p.clock, dark: g.dark, tell: v.tell });
			}
			if (p.suns) {
				const door = v.kind === 'door', grain = Math.max(0.6, door ? 2 : g.cell[this.phone ? 1 : 0]), lay = sunsLayOf(v.rect.w, v.rect.h, v.kind, this.head), s = sunsAt(p.suns.state, p.clock, p.run);
				this.glx.drawSuns(p.suns, lay, sunsNetOf(lay, p.run, s.table), townAt(s, lay, p.clock, grain * 0.72), { fine: 0.72, dot: grain * g.fill, cell: grain, gain: v.gain ?? g.gain, alpha: v.alpha, rim: g.rim, work: p.clock, dark: g.dark, tell: v.tell, share: door ? 0.2 : this.phone ? 0.5 : 1 });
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
				// (the words of its own page stand right under the light in the ground)
				const t = this.head && v.text, under: Hush | undefined = t ? { at: [t.x + t.w / 2, t.y + t.h / 2, t.w / 2, t.h / 2], a: 0.64, soft: this.phone ? 48 : 170 } : undefined;
				// (the houses as dense on a narrow door as on a wide view: fewer dots where they would lie on one another)
				const grain = Math.max(0.6, v.kind === 'door' ? Math.min(2.4, Math.max(1.7, 0.16 * earth.lay.px)) : g.cell[this.phone ? 1 : 0]), apart = earth.lay.f * LENS_K * (this.phone ? 0.0034 : 0.0021) * 0.92, fine = Math.max(0.95, apart);
				this.glx.drawEarth(p.earth, earth, { dot: grain * g.fill, fine, walls: Math.min(1, 1.5 * (apart / fine) ** 2), gain: v.gain ?? g.gain, alpha: v.alpha, rim: g.rim, thread: this.phone || v.kind === 'door' ? 0.7 : 0.9, share: v.kind === 'door' ? 0.5 : 1, tell: under ? [under] : v.tell });
			}
			if (p.falls && falls) {
				const door = v.kind === 'door', grain = Math.max(0.6, door ? 2 : g.cell[this.phone ? 1 : 0]);
				this.glx.drawFalls(p.falls, fallsLayOf(v.rect.w, v.rect.h, v.kind, this.head), falls, { dot: grain * g.fill, cell: grain, alpha: v.alpha, rim: g.rim, share: door ? 0.5 : 1, dark: g.dark, tell: v.tell });
			}
			if (p.layers && layers) {
				const door = v.kind === 'door', grain = Math.max(0.6, door ? 2 : g.cell[this.phone ? 1 : 0]);
				this.glx.drawLayers(p.layers, layersLayOf(v.rect.w, v.rect.h, v.kind), layers, { dot: grain * g.fill, cell: grain, alpha: v.alpha, rim: g.rim, share: door ? 0.6 : 1, dark: g.dark, tell: v.tell });
			}
			if (p.air && p.def.air && air)
				this.glx.drawAir(p.air, {
					work: p.run,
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
					hide: hide ?? [0, 0, 0, 0],
					tell: v.tell
				});
		}
		this.glx.end(this.bloom);
	}

	dispose() {
		this.gone = true;
		this.loaded.clear();
		this.glx.dispose();
	}
}
