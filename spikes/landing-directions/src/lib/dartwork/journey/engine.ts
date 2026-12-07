// The walk. Scroll says how far into the building the camera is; this draws that view from a row
// of frames on a 2D canvas, blending the two nearest frames so the camera glides between them.
// It also keeps the camera alive when the page is still (a slow sway of half a frame and a small
// shift with the pointer) and tells the page which hall the words belong to.
import { FRAMES, PER_WALK, frame } from './media.js';
import { LENGTH, LIGHT_FROM, LIGHT_TO, WORDS, clamp, isNight, smooth, walkAt } from './timeline.js';

export type Report = {
	/** The hall the camera stands in (the still shown until its frames arrive). */
	hall: number;
	/** The picture is bright: type on it is dark. */
	day: boolean;
	/** The stage has given way to the light page below it. */
	past: boolean;
};

/** Page scroll that puts the stage `screens` into its walk. */
export function scrollTopFor(track: HTMLElement, screens: number): number {
	const stage = track.querySelector<HTMLElement>('[data-stage]');
	const h = stage?.offsetHeight || innerHeight;
	return track.getBoundingClientRect().top + scrollY + clamp(screens, 0, LENGTH) * h;
}

const LOAD_AT_ONCE = 6;
const STRIDES = [12, 4, 2, 1];
const INTRO_MS = 2400;
const INTRO_WALK = 0.045; // how far the camera steps in on arrival, in halls
const FADE = 56; // px over which type thins out under the bar

export function start(track: HTMLElement, report: (r: Report) => void): () => void {
	const stage = track.querySelector<HTMLElement>('[data-stage]')!;
	const canvas = track.querySelector<HTMLCanvasElement>('[data-canvas]')!;
	const words = [...track.querySelectorAll<HTMLElement>('[data-words]')];
	const shade = track.querySelector<HTMLElement>('[data-shade]');
	const veil = track.querySelector<HTMLElement>('[data-veil]');
	const rail = track.querySelector<HTMLElement>('[data-rail]');
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return () => {};

	const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

	let dead = false;
	let raf = 0;
	let onScreen = true;
	let last = 0;
	let born = 0;
	let walk = -1; // eased walk, in halls
	let drawn = -1; // frame position last painted
	let drawnShift = '';
	let painted = false;
	let set: 'wide' | 'tall' = 'wide';
	let stageH = 1;
	let barH = 72;
	let masked = false;
	let px = 0;
	let py = 0;
	let tx = 0;
	let ty = 0;
	const state: Report = { hall: 0, day: false, past: false };

	// --- frames -------------------------------------------------------------------------------
	// Loaded nearest-first around the camera, coarse to fine, so a fast scroll always has a frame
	// near where it lands and the gaps fill in behind it.
	let imgs: (HTMLImageElement | null)[] = new Array(FRAMES).fill(null);
	let ready = new Uint8Array(FRAMES);
	let pending = 0;
	let generation = 0;

	function pick(at: number): number {
		for (const stride of STRIDES) {
			let best = -1;
			let bestD = Infinity;
			for (let i = 0; i < FRAMES; i += stride) {
				if (imgs[i]) continue;
				const d = Math.abs(i - at);
				if (d < bestD) {
					bestD = d;
					best = i;
				}
			}
			if (best >= 0) return best;
		}
		return -1;
	}
	function pump() {
		if (dead) return;
		const at = Math.max(0, drawn);
		while (pending < LOAD_AT_ONCE) {
			const i = pick(at);
			if (i < 0) return;
			const img = new Image();
			const mine = generation;
			img.decoding = 'async';
			imgs[i] = img;
			pending++;
			const done = (ok: boolean) => {
				if (mine !== generation) return;
				pending--;
				if (ok) {
					ready[i] = 1;
					drawn = -1; // a nearer frame may have arrived: paint again
				}
				pump();
				wake();
			};
			img.onload = () => done(true);
			img.onerror = () => done(false);
			img.src = frame(set, i);
		}
	}
	function resetFrames() {
		generation++;
		for (const img of imgs) if (img) img.src = '';
		imgs = new Array(FRAMES).fill(null);
		ready = new Uint8Array(FRAMES);
		pending = 0;
		drawn = -1;
		pump();
	}

	// --- canvas -------------------------------------------------------------------------------
	// The upright cut of the frames is for an upright window (a phone); anything wider gets the
	// wide cut.
	function fit() {
		const r = canvas.getBoundingClientRect();
		const next = r.width < r.height * 1.02 ? 'tall' : 'wide';
		if (next !== set) {
			set = next;
			resetFrames();
		}
		stageH = stage.offsetHeight || innerHeight;
		barH = parseFloat(getComputedStyle(stage).getPropertyValue('--jr-bar')) || 72;
		const dpr = Math.min(devicePixelRatio || 1, 2);
		const cap = set === 'tall' ? 1296 : 1920;
		const w = Math.max(1, Math.min(Math.round(r.width * dpr), cap));
		const h = Math.max(1, Math.round((w * r.height) / Math.max(1, r.width)));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		drawn = -1;
	}

	function paint(f: number) {
		let lo = Math.floor(f);
		while (lo >= 0 && !ready[lo]) lo--;
		let hi = Math.ceil(f);
		while (hi < FRAMES && !ready[hi]) hi++;
		if (lo < 0 && hi >= FRAMES) return;
		if (lo < 0) lo = hi;
		if (hi >= FRAMES) hi = lo;
		const a = imgs[lo]!;
		const b = imgs[hi]!;
		const mix = hi === lo ? 0 : (f - lo) / (hi - lo);
		const cw = canvas.width;
		const ch = canvas.height;
		const zoom = finePointer.matches ? 1.03 : 1;
		const s = Math.max(cw / a.naturalWidth, ch / a.naturalHeight) * zoom;
		const w = a.naturalWidth * s;
		const h = a.naturalHeight * s;
		const x = (cw - w) / 2 - px * cw * 0.011;
		const y = (ch - h) / 2 - py * ch * 0.008;
		ctx!.globalAlpha = 1;
		ctx!.drawImage(a, x, y, w, h);
		if (mix > 0.02) {
			ctx!.globalAlpha = mix;
			ctx!.drawImage(b, x, y, w, h);
			ctx!.globalAlpha = 1;
		}
		if (!painted) {
			painted = true;
			canvas.style.opacity = '1';
		}
	}

	// --- one frame ----------------------------------------------------------------------------
	function tick(now: number) {
		raf = 0;
		if (dead) return;
		if (!born) born = now;
		const dt = Math.min(64, now - (last || now));
		last = now;

		const box = track.getBoundingClientRect();
		const p = clamp(-box.top / stageH, -1, LENGTH + 1);
		const scroll = clamp(p, 0, LENGTH);
		const target = walkAt(scroll);
		if (walk < 0) walk = target;
		walk += (target - walk) * (1 - Math.exp(-dt / 120));

		// Arriving: the camera takes one step into the hall, then keeps a slow sway.
		const arrived = clamp((now - born) / INTRO_MS, 0, 1);
		const step = (1 - (1 - arrived) ** 3) * INTRO_WALK - INTRO_WALK;
		const sway = Math.sin(now / 2300) * 0.006 * arrived;
		const f = clamp((walk + step + sway) * PER_WALK, 0, FRAMES - 1);

		px += (tx - px) * (1 - Math.exp(-dt / 260));
		py += (ty - py) * (1 - Math.exp(-dt / 260));
		const shift = `${px.toFixed(3)},${py.toFixed(3)}`;

		if (Math.abs(f - drawn) > 0.004 || shift !== drawnShift) {
			paint(f);
			drawn = f;
			drawnShift = shift;
		}

		// Words: on while the camera is in their hall, gone while it walks.
		let lit = 0;
		words.forEach((el, i) => {
			const [a, b, c, d] = WORDS[i];
			const o = Math.min(a < 0 ? 1 : smooth(scroll, a, b), 1 - smooth(scroll, c, d));
			lit = Math.max(lit, o);
			el.style.opacity = o.toFixed(3);
			el.style.transform = `translate3d(0, ${((1 - o) * 14).toFixed(1)}px, 0)`;
			el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
		});
		// Leaving the building the stage rides up with the page: its words thin out before they
		// reach the bar instead of sliding under it.
		const leaving = p > LENGTH;
		if (leaving || masked) {
			masked = false;
			for (const el of words) {
				const edge = leaving && el.style.visibility !== 'hidden' ? barH + 6 - el.getBoundingClientRect().top : -99;
				const mask = edge > -FADE ? `linear-gradient(180deg, transparent ${edge.toFixed(1)}px, #000 ${(edge + FADE).toFixed(1)}px)` : '';
				if (mask) masked = true;
				el.style.setProperty('-webkit-mask-image', mask);
				el.style.setProperty('mask-image', mask);
			}
		}
		if (shade) shade.style.opacity = lit.toFixed(3);
		const light = smooth(scroll, LIGHT_FROM, LIGHT_TO);
		if (veil) veil.style.opacity = light.toFixed(3);
		if (rail) {
			rail.style.opacity = (1 - light).toFixed(3);
			rail.style.visibility = light > 0.99 ? 'hidden' : 'visible';
		}
		stage.style.setProperty('--walk', (clamp(walk, 0, 3) / 3).toFixed(4));

		const hall = clamp(Math.round(walk), 0, 3);
		const day = !isNight(walk);
		const past = box.bottom <= barH + FADE;
		if (hall !== state.hall || day !== state.day || past !== state.past) {
			state.hall = hall;
			state.day = day;
			state.past = past;
			report({ ...state });
		}

		wake();
	}
	function wake() {
		if (!raf && !dead && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
	}

	// --- listeners ----------------------------------------------------------------------------
	const onResize = () => {
		fit();
		wake();
	};
	const onPointer = (e: PointerEvent) => {
		if (!finePointer.matches) return;
		tx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
		ty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
	};
	const onVisible = () => {
		last = 0;
		wake();
	};
	const watcher = new IntersectionObserver(
		(entries) => {
			onScreen = entries.some((e) => e.isIntersecting);
			last = 0;
			wake();
		},
		{ rootMargin: '10% 0px' }
	);
	watcher.observe(track);
	const sizer = new ResizeObserver(onResize);
	sizer.observe(canvas);
	addEventListener('resize', onResize);
	addEventListener('pointermove', onPointer, { passive: true });
	document.addEventListener('visibilitychange', onVisible);

	fit();
	pump();
	report({ ...state });
	wake();

	return () => {
		dead = true;
		cancelAnimationFrame(raf);
		watcher.disconnect();
		sizer.disconnect();
		removeEventListener('resize', onResize);
		removeEventListener('pointermove', onPointer);
		document.removeEventListener('visibilitychange', onVisible);
		generation++;
		for (const img of imgs) if (img) img.src = '';
		imgs = [];
		canvas.width = 1;
		canvas.height = 1;
	};
}
