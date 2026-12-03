// L1 geometry and motion helpers: photo placement (cover with a focus), image <-> pane mapping,
// eased keyframe paths in "screens" of scroll, critically damped springs and one shared rAF loop.

export type Cover = { x: number; y: number; w: number; h: number };

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
	const t = clamp((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};
/** ease in-out (quintic-ish), for paths */
export const ease = (t: number) => {
	t = clamp(t);
	return t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;
};

/** place an image of aspect `ia` over a w×h pane like object-fit: cover, keeping focus (fu, fv) as
 *  central as the crop allows; `zoom` scales around the focus */
export function cover(w: number, h: number, ia: number, fu = 0.5, fv = 0.5, zoom = 1): Cover {
	let cw = Math.max(w, h * ia) * zoom;
	let ch = cw / ia;
	if (ch < h * zoom) {
		ch = h * zoom;
		cw = ch * ia;
	}
	const x = clamp(w / 2 - fu * cw, w - cw, 0);
	const y = clamp(h / 2 - fv * ch, h - ch, 0);
	return { x, y, w: cw, h: ch };
}

/** image-normalised (u, v) -> pane px */
export const at = (c: Cover, u: number, v: number): [number, number] => [c.x + u * c.w, c.y + v * c.h];

export type Key = { t: number; u: number; v: number; r?: number };

/** position along keyframes at scroll time T (screens), eased between keys */
export function along(keys: Key[], T: number): { u: number; v: number; r: number } {
	if (T <= keys[0].t) return { u: keys[0].u, v: keys[0].v, r: keys[0].r ?? 1 };
	for (let i = 1; i < keys.length; i++) {
		const a = keys[i - 1];
		const b = keys[i];
		if (T <= b.t) {
			const e = ease((T - a.t) / (b.t - a.t));
			return { u: lerp(a.u, b.u, e), v: lerp(a.v, b.v, e), r: lerp(a.r ?? 1, b.r ?? 1, e) };
		}
	}
	const z = keys[keys.length - 1];
	return { u: z.u, v: z.v, r: z.r ?? 1 };
}

/** critically damped spring step toward target (frame-rate independent) */
export function spring(s: { x: number; v: number }, target: number, dt: number, omega = 9) {
	const f = 1 + 2 * dt * omega;
	const oo = omega * omega;
	const hoo = dt * oo;
	const hhoo = dt * hoo;
	const det = 1 / (f + hhoo);
	const x = (f * s.x + dt * s.v + hhoo * target) * det;
	const v = (s.v + hoo * (target - s.x)) * det;
	s.x = x;
	s.v = v;
}

type Tick = (t: number, dt: number) => void;
const subs = new Set<Tick>();
let raf = 0;
let last = 0;
function loop(now: number) {
	raf = 0;
	if (document.hidden) {
		last = 0;
		return;
	}
	const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
	last = now;
	for (const f of subs) f(now / 1000, dt);
	if (subs.size) raf = requestAnimationFrame(loop);
}
function onVis() {
	if (!document.hidden && subs.size && !raf) raf = requestAnimationFrame(loop);
}
/** subscribe to the shared animation loop; pauses with a hidden tab */
export function tick(f: Tick): () => void {
	if (!subs.size) document.addEventListener('visibilitychange', onVis);
	subs.add(f);
	if (!raf) raf = requestAnimationFrame(loop);
	return () => {
		subs.delete(f);
		if (!subs.size) {
			cancelAnimationFrame(raf);
			raf = 0;
			last = 0;
			document.removeEventListener('visibilitychange', onVis);
		}
	};
}
