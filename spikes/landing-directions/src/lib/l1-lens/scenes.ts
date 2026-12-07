// L1 scene definitions: photo, reading and the scripted lens path of every section. Paths are
// keyed in "screens" of scroll T (0 = the section's top at the viewport top). Image positions are
// normalised (u, v) on the photo, read off the photos at a 10% grid.
import { along, smooth, type Key } from './geom.js';
import type { LensPlan, PlanCtx, SceneConfig } from './types.js';

const S1 = '/sites/betlab/s1-reality/media';
const L1 = '/sites/betlab/l1-lens/media';

export const photos = {
	city: { src: `${S1}/city-2400.webp`, small: `${S1}/city-1400.webp`, aspect: 2400 / 1598, alt: 'A harbour city at dusk, lit windows and a footbridge' },
	pipes: { src: `${S1}/pipes-2000.webp`, small: `${S1}/pipes-1200.webp`, aspect: 1.5, alt: 'Service pipes and a meter on a brick wall' },
	facade: { src: `${S1}/facade-2000.webp`, small: `${S1}/facade-1200.webp`, aspect: 1.5, alt: 'An office facade, some windows lit' },
	towers: { src: `${L1}/towers-2000.webp`, small: `${L1}/towers-1200.webp`, aspect: 2000 / 1418, alt: 'Four office towers against a dusk sky' },
	heat: { src: `${S1}/heat-2000.webp`, small: `${S1}/heat-1200.webp`, aspect: 1.5, alt: 'Two cooling towers releasing steam behind a switchyard' },
	panel: { src: `${S1}/panel-2000.webp`, small: `${S1}/panel-1200.webp`, aspect: 1.5, alt: 'A plant control desk with lit buttons' }
} as const;

/** a little life when the lens rests: slow, small, never a jump */
const drift = (ctx: PlanCtx, amp = 0.006, seed = 0) => ({
	du: Math.sin(ctx.time * 0.53 + seed) * amp,
	dv: Math.cos(ctx.time * 0.41 + seed * 1.7) * amp
});

/** open 0..1 for a section: opens while entering, closes while leaving */
const life = (T: number, a = -0.85, b = -0.35, c = 1.05, d = 1.45) => smooth(a, b, T) * (1 - smooth(c, d, T));

function follow(keys: Key[], T: number, ctx: PlanCtx, r: number, open: number, seed = 0): LensPlan {
	const p = along(keys, T);
	const { du, dv } = drift(ctx, 0.005, seed);
	return { u: p.u + du, v: p.v + dv, r: r * p.r, open, follow: true };
}

// ---------- opening: the harbour city, read as heat ----------
export const opening: SceneConfig = {
	photo: photos.city,
	mode: 'thermal',
	focus: { u: 0.5, v: 0.55 },
	focusMobile: { u: 0.36, v: 0.6 },
	still: 0,
	plan: (T, ctx) => {
		const keys: Key[] = ctx.mobile
			? [
					{ t: 0, u: 0.3, v: 0.62 },
					{ t: 0.25, u: 0.37, v: 0.52 },
					{ t: 0.5, u: 0.43, v: 0.42, r: 1.15 },
					{ t: 1, u: 0.43, v: 0.42, r: 1.15 }
				]
			: [
					{ t: 0, u: 0.27, v: 0.62 },
					{ t: 0.25, u: 0.47, v: 0.57 },
					{ t: 0.5, u: 0.73, v: 0.42, r: 1.2 },
					{ t: 1, u: 0.75, v: 0.42, r: 1.2 }
				];
		const open = smooth(0.15, 1.3, ctx.age) * (1 - smooth(0.7, 1.1, T));
		return [follow(keys, T, ctx, ctx.mobile ? 104 : 178, open)];
	}
};

// ---------- network: pipes, read as an x-ray with flow ----------
export const network: SceneConfig = {
	photo: photos.pipes,
	mode: 'xray',
	focus: { u: 0.66, v: 0.55 },
	focusMobile: { u: 0.8, v: 0.45 },
	still: 0.3,
	plan: (T, ctx) => {
		const keys: Key[] = ctx.mobile
			? [
					{ t: -0.6, u: 0.7, v: 0.4 },
					{ t: 0, u: 0.74, v: 0.42 },
					{ t: 0.3, u: 0.85, v: 0.46 },
					{ t: 0.6, u: 0.9, v: 0.36, r: 1.1 },
					{ t: 1, u: 0.9, v: 0.36, r: 1.1 }
				]
			: [
					{ t: -0.6, u: 0.5, v: 0.48 },
					{ t: 0, u: 0.58, v: 0.5 },
					{ t: 0.3, u: 0.79, v: 0.56 },
					{ t: 0.6, u: 0.79, v: 0.66, r: 1.06 },
					{ t: 1, u: 0.79, v: 0.68, r: 1.06 }
				];
		return [follow(keys, T, ctx, ctx.mobile ? 112 : 196, life(T), 1)];
	}
};

// ---------- probabilistic: the facade, read as forecast bands ----------
export const probabilistic: SceneConfig = {
	photo: photos.facade,
	mode: 'bands',
	focus: { u: 0.4, v: 0.5 },
	focusMobile: { u: 0.34, v: 0.62 },
	still: 0.55,
	plan: (T, ctx) => {
		const keys: Key[] = ctx.mobile
			? [
					{ t: -0.6, u: 0.2, v: 0.33 },
					{ t: 0, u: 0.25, v: 0.332 },
					{ t: 0.3, u: 0.33, v: 0.337 },
					{ t: 0.6, u: 0.42, v: 0.343, r: 1.1 },
					{ t: 1, u: 0.44, v: 0.345, r: 1.1 }
				]
			: [
					{ t: -0.6, u: 0.12, v: 0.65 },
					{ t: 0, u: 0.2, v: 0.66 },
					{ t: 0.3, u: 0.33, v: 0.675 },
					{ t: 0.6, u: 0.46, v: 0.69, r: 1.12 },
					{ t: 1, u: 0.49, v: 0.695, r: 1.12 }
				];
		return [follow(keys, T, ctx, ctx.mobile ? 108 : 190, life(T), 2)];
	}
};

// ---------- ml: four towers, transfer between them ----------
/** anchors on the photo: three source buildings (two towers and the low block in front) and
 *  the new building (the glass tower). Read off the photo at a 10% grid. */
export const towers = {
	a: { u: 0.187, v: 0.6 },
	b: { u: 0.543, v: 0.6 },
	p: { u: 0.72, v: 0.8 },
	c: { u: 0.678, v: 0.36 }
};

export const ml: SceneConfig = {
	photo: photos.towers,
	mode: 'structure',
	focus: { u: 0.56, v: 0.5 },
	focusMobile: { u: 0.62, v: 0.4 },
	still: 0.7,
	plan: (T, ctx) => {
		const m = ctx.mobile;
		const sr = m ? 46 : 74;
		const close = 1 - smooth(1.0, 1.4, T);
		// the new building's lens arrives last and stays largest; a moving mouse steers it
		const keys: Key[] = m
			? [
					{ t: -0.4, u: 0.6, v: 0.2, r: 0.6 },
					{ t: 0.3, u: 0.64, v: 0.26, r: 0.75 },
					{ t: 0.55, u: 0.678, v: 0.3 },
					{ t: 1, u: 0.678, v: 0.3 }
				]
			: [
					{ t: -0.4, u: 0.5, v: 0.26, r: 0.55 },
					{ t: 0.3, u: 0.6, v: 0.3, r: 0.7 },
					{ t: 0.55, u: towers.c.u, v: towers.c.v },
					{ t: 1, u: towers.c.u, v: towers.c.v }
				];
		const target = follow(keys, T, ctx, m ? 92 : 150, smooth(0.25, 0.55, T) * close, 3);
		const src = (s: { u: number; v: number }, t0: number, seed: number): LensPlan => {
			const { du, dv } = drift(ctx, 0.002, seed);
			return { u: s.u + du, v: s.v + dv, r: sr, open: smooth(t0, t0 + 0.22, T) * close };
		};
		// on a phone only the middle towers are in frame: the other sources arrive from the edges
		if (m) return [target, { ...src({ u: towers.b.u, v: 0.5 }, -0.3, 5), r: 40 }];
		return [target, src(towers.a, -0.55, 4), src(towers.b, -0.35, 5), src(towers.p, -0.15, 6)];
	}
};

// ---------- exergy: cooling towers, read as heat quality ----------
export const exergy: SceneConfig = {
	photo: photos.heat,
	mode: 'quality',
	focus: { u: 0.36, v: 0.4 },
	focusMobile: { u: 0.3, v: 0.32 },
	still: 0.6,
	plan: (T, ctx) => {
		const keys: Key[] = ctx.mobile
			? [
					{ t: -0.6, u: 0.15, v: 0.45 },
					{ t: 0, u: 0.15, v: 0.36 },
					{ t: 0.3, u: 0.22, v: 0.2 },
					{ t: 0.6, u: 0.42, v: 0.16, r: 1.1 },
					{ t: 1, u: 0.44, v: 0.16, r: 1.1 }
				]
			: [
					{ t: -0.6, u: 0.14, v: 0.5 },
					{ t: 0, u: 0.15, v: 0.36 },
					{ t: 0.3, u: 0.27, v: 0.24 },
					{ t: 0.6, u: 0.5, v: 0.27, r: 1.06 },
					{ t: 1, u: 0.55, v: 0.27, r: 1.06 }
				];
		return [follow(keys, T, ctx, ctx.mobile ? 96 : 158, life(T), 7)];
	}
};

// ---------- closing: the city again, read as structure ----------
export const closing: SceneConfig = {
	photo: photos.city,
	mode: 'structure',
	focus: { u: 0.5, v: 0.42 },
	focusMobile: { u: 0.45, v: 0.42 },
	still: -0.3,
	plan: (T, ctx) => {
		const sweep = 0.5 + 0.34 * Math.sin(ctx.time * 0.16 + T * 0.9);
		const { dv } = drift(ctx, 0.04, 9);
		return [
			{
				u: sweep,
				v: 0.45 + dv,
				r: ctx.mobile ? 82 : 150,
				open: smooth(-1, -0.6, T),
				follow: true
			}
		];
	}
};
