// Draws places on one canvas. The caller owns the loop and says, each frame, which places to draw
// where and how (a view); this keeps what is loaded, each place's working clock, and the lenses.
import type { TopicId } from '#lib/site/topics.js';
import { buildCloud, LENS_K, loadGrid } from './cloud.js';
import { DotsGL, type CloudGPU, type FlowGPU, type Lens, type Rect } from './gl.js';
import { placeOf, type Kind, type Place, type Plate, type Pose } from './places.js';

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
};

type Loaded = { def: Place; plate: Plate; cloud: CloudGPU; flow: FlowGPU; clock: number; idle: number };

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

/** Where a plate lands in a view, and the lens that puts it there. */
export function frameOf(def: Place, plate: Plate, kind: Kind, rect: Rect, pose: Pose) {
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
	const cell = hp / plate.rows;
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
	readonly kind: Kind;
	w = 1;
	h = 1;

	constructor(
		readonly canvas: HTMLCanvasElement,
		private media: (file: string) => string,
		readonly phone: boolean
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
			const [colour, depth] = await Promise.all([loadGrid(this.media(`${plate.file}-c.webp`), signal), loadGrid(this.media(`${plate.file}-d.png`), signal)]);
			if (this.gone) return;
			const tall = plate.aspect < 1;
			const w = def.windows?.(tall) ?? { wins: [] };
			const zone = def.zone;
			const cloud = buildCloud(
				{ aspect: plate.aspect, horizon: plate.horizon, density: this.phone ? 0.72 : 1, seed: 7 + plate.file.length * 31, windows: w.wins, zone: zone ? (u, v) => zone(u, v, tall) : undefined, far: def.far },
				colour,
				depth
			);
			const flow = def.build(cloud, this.kind, w);
			if (this.gone) return;
			this.loaded.set(id, { def, plate, cloud: this.glx.uploadCloud(cloud), flow: this.glx.uploadFlow(flow), clock: 0, idle: 0 });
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
		if (this.gone || this.lost) return;
		this.time += dt;
		// clocks: a place's dots work while some view asks for them, and start over once none does
		for (const [id, p] of this.loaded) {
			const asked = views.filter((v) => v.id === id && v.work > 0.001 && v.alpha > 0.001);
			if (asked.length) {
				p.idle = 0;
				p.clock += dt;
				const floor = Math.max(...asked.map((v) => v.floor ?? 0));
				if (floor > p.clock) p.clock = floor;
				if (p.def.cycle && p.clock >= p.def.cycle) p.clock -= p.def.cycle;
			} else if ((p.idle += dt) > 0.5) p.clock = 0;
		}
		this.glx.begin(this.time);
		for (const v of views) {
			const p = this.loaded.get(v.id);
			if (!p || v.alpha <= 0.002 || v.rect.w < 2 || v.rect.h < 2) continue;
			const { lens, cell } = frameOf(p.def, p.plate, v.kind, v.rect, v.pose);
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
			this.glx.drawCloud(p.cloud, {
				dot: Math.max(cell * 0.74, 0.5),
				cell,
				morph: v.morph,
				gain: v.gain ?? 1.7,
				alpha: v.alpha / Math.sqrt(share),
				edge: dots,
				mode: p.def.mode,
				work: p.clock,
				workA,
				zone: [p.def.dim[0] * workA, p.def.dim[1] * workA, p.def.dim[2] * workA],
				cut: p.def.cut ?? [0, 0.001, 1],
				add: dots,
				share: share * thin
			});
			this.glx.drawFlow(p.flow, { work: p.clock, alpha: workA * v.alpha, sizeK: Math.min(2.4, Math.max(1, 1590 / lens.f)) });
		}
	}

	dispose() {
		this.gone = true;
		this.loaded.clear();
		this.glx.dispose();
	}
}
