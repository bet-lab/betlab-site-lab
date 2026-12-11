<script lang="ts">
	// The ground of the People pages: a printer's screen of fine dots, laid on the page like a halftone,
	// that stands as a band behind one name at a time. Its dots take the colours of that person's
	// research areas, mixed along the band in the areas' order the way a screen mixes inks; a person
	// without publications takes the neutral light. Every band has the same size and the same dots:
	// nothing about it grows with what a person has written.
	//
	// When the band goes to another person it slides to their name, and a change of colour spreads
	// from where the reader pointed, each dot shrinking away and coming back in the new ink. The band
	// blooms the same way from nothing. With reduced motion it simply stands where it belongs.
	//
	// The dots belong to the page (they scroll with it); only the rows of dots the band covers and the
	// window shows are drawn, and only while something changes.
	import type { Band } from './state.svelte.js';

	let { band }: { band: Band } = $props();

	let field: HTMLDivElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();

	/** a hue, or the neutral light */
	const NEUTRAL = -1;
	const ink = (tone: number) => (tone === NEUTRAL ? 'hsl(36 40% 82%)' : `hsl(${tone} 66% 62%)`);
	const inkAlpha = (tone: number) => (tone === NEUTRAL ? 0.5 : 0.78);

	$effect(() => {
		if (!field || !canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const cv = canvas;
		const host = field;

		const still = matchMedia('(prefers-reduced-motion: reduce)');
		let W = 0;
		let H = 0;
		let dpr = 1;
		/** the screen: distance between dots and the largest dot (CSS px) */
		let pitch = 9;
		let rmax = 3.6;

		// The band as drawn and as aimed at, in page coordinates (the field's own box).
		const cur = { cy: 0, hh: 0, end: 0, a: 0 };
		const tgt = { cy: 0, hh: 0, end: 0, a: 0 };
		let tones: number[] = [NEUTRAL];
		let key = '';
		// a change of colour in progress: the old inks, when it began, and where from
		let was: number[] | null = null;
		let turnAt = 0;
		// the band coming up from nothing
		let bloomAt = -1e9;
		let from = { x: 0, y: 0 };
		const SPEED = 2100; // px per second, how fast a change spreads

		let raf = 0;
		let last = 0;
		const kick = () => {
			if (raf) return;
			if (!last) last = performance.now();
			raf = requestAnimationFrame(frame);
		};

		const size = () => {
			const r = cv.getBoundingClientRect();
			dpr = Math.min(2, devicePixelRatio || 1);
			W = r.width;
			H = r.height;
			cv.width = Math.round(W * dpr);
			cv.height = Math.round(H * dpr);
			pitch = W < 700 ? 7.4 : 9;
			rmax = pitch * 0.4;
		};

		/** where the aimed-at element stands in the field's coordinates */
		const measure = () => {
			const aim = band.aim;
			if (!aim || !aim.el.isConnected) {
				tgt.a = 0;
				return;
			}
			const f = host.getBoundingClientRect();
			const r = aim.el.getBoundingClientRect();
			tgt.cy = r.top + r.height / 2 - f.top;
			tgt.hh = (r.height / 2) * aim.reach * 2;
			tgt.end = aim.end?.isConnected ? aim.end.getBoundingClientRect().left - f.left - 28 : W + 200;
			tgt.a = 1;
		};

		// A change of aim: a new person blooms from nothing, slides from the last one, or (if their inks
		// differ) changes colour from where the reader is.
		const retarget = () => {
			const aim = band.aim;
			const now = performance.now();
			measure();
			if (!aim) return kick();
			const next = aim.tones.length ? aim.tones : [NEUTRAL];
			const f = host.getBoundingClientRect();
			// `from` is given in the window's coordinates; without one, the left edge of the window
			const origin = aim.from ? { x: aim.from.x - f.left, y: aim.from.y - f.top } : { x: -f.left, y: tgt.cy };
			if (cur.a < 0.05) {
				cur.cy = tgt.cy;
				cur.hh = tgt.hh;
				cur.end = tgt.end;
				tones = next;
				was = null;
				bloomAt = now;
				from = origin;
			} else if (aim.key !== key && next.join() !== tones.join()) {
				was = tones;
				tones = next;
				turnAt = now;
				from = origin;
			} else tones = next;
			key = aim.key;
			if (still.matches) settle();
			kick();
		};

		/** stand where it belongs at once: no slide, no bloom, no change of colour under way */
		const settle = () => {
			Object.assign(cur, tgt);
			was = null;
			bloomAt = -1e9;
		};
		// reduced motion asked for while the band moves: it stops where it was going
		const onStill = () => {
			if (still.matches) {
				measure();
				settle();
			}
			kick();
		};

		const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
		// a fixed scatter for each dot of the screen (which ink it takes, when it turns)
		const hash = (i: number, j: number, k: number) => {
			let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177);
			h = Math.imul(h ^ (h >>> 13), 1274126177);
			return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
		};

		const frame = (now: number) => {
			raf = 0;
			// frames are not drawn while a page change holds the picture: the motion starts when they resume
			const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
			last = now;
			measure();
			const k = still.matches ? 1 : 1 - Math.exp(-dt / 0.11);
			const ka = still.matches ? 1 : 1 - Math.exp(-dt / (tgt.a > cur.a ? 0.16 : 0.22));
			if (tgt.a > 0) {
				cur.cy += (tgt.cy - cur.cy) * k;
				cur.hh += (tgt.hh - cur.hh) * k;
				cur.end += (tgt.end - cur.end) * k;
			}
			cur.a += (tgt.a - cur.a) * ka;

			const spread = Math.hypot(W, H) / SPEED + 0.5;
			const blooming = (now - bloomAt) / 1000 < spread;
			const turning = was !== null && (now - turnAt) / 1000 < spread;
			if (!turning) was = null;

			draw(now, blooming, turning);

			// with nothing aimed at, the band only fades where it stands: its place no longer counts
			const moving =
				Math.abs(tgt.a - cur.a) > 0.004 ||
				(tgt.a > 0 &&
					(Math.abs(tgt.cy - cur.cy) > 0.3 || Math.abs(tgt.hh - cur.hh) > 0.3 || Math.abs(tgt.end - cur.end) > 0.5));
			if (moving || blooming || turning) raf = requestAnimationFrame(frame);
			else {
				if (tgt.a === 0) cur.a = 0;
				last = 0;
			}
		};

		const draw = (now: number, blooming: boolean, turning: boolean) => {
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, W, H);
			if (cur.a < 0.004 || cur.hh < 1) return;
			const f = host.getBoundingClientRect();
			const c = cv.getBoundingClientRect();
			// the window's part of the page that the canvas shows
			const top = c.top - f.top;
			const step = pitch * 0.866;
			const j0 = Math.max(Math.ceil((cur.cy - cur.hh) / step), Math.ceil((top - 4) / step));
			const j1 = Math.min(Math.floor((cur.cy + cur.hh) / step), Math.floor((top + H + 4) / step));
			if (j1 < j0) return;
			const left = c.left - f.left;
			const fade = 90;
			const inks = [...tones, ...(was ?? [])];
			const paths = inks.map(() => new Path2D());
			const nNew = tones.length;
			const tAge = (now - turnAt) / 1000;
			const bAge = (now - bloomAt) / 1000;
			const i0 = Math.floor(left / pitch) - 1;
			const i1 = Math.ceil((left + W) / pitch) + 1;
			for (let j = j0; j <= j1; j++) {
				const y = j * step;
				const dy = (y - cur.cy) / cur.hh;
				if (dy <= -1 || dy >= 1) continue;
				const g0 = 1 - dy * dy;
				const g = g0 * g0;
				const off = j & 1 ? pitch / 2 : 0;
				for (let i = i0; i <= i1; i++) {
					const x = i * pitch + off;
					// the band ends before the column of words on its right, softly
					const tail = x > cur.end ? 0 : x > cur.end - fade ? (cur.end - x) / fade : 1;
					if (tail <= 0) continue;
					let a = cur.a * tail;
					const s1 = hash(i, j, 1);
					const s2 = hash(i, j, 2);
					let old = false;
					if (blooming || turning) {
						const d = Math.hypot(x - from.x, y - from.y) / SPEED;
						if (blooming) a *= ease((bAge - d - s2 * 0.08) / 0.34);
						if (turning) {
							const dt = tAge - d - s2 * 0.1;
							old = dt < 0;
							a *= ease(Math.abs(dt) / 0.14);
						}
					}
					const r = rmax * g * a;
					if (r < 0.3) continue;
					const list = old ? was! : tones;
					const n = list.length;
					// the inks are mixed along the band like a screen: a dot takes one of the two nearest
					const s = ((x - left) / Math.max(1, W)) * (n - 1);
					const lo = Math.max(0, Math.min(n - 1, Math.floor(s)));
					const pick = n === 1 ? 0 : s1 < s - lo ? Math.min(n - 1, lo + 1) : lo;
					const p = paths[(old ? nNew : 0) + pick];
					const cx = x - left;
					const cy = y - top;
					p.moveTo(cx + r, cy);
					p.arc(cx, cy, r, 0, Math.PI * 2);
				}
			}
			inks.forEach((tone, n) => {
				ctx.globalAlpha = inkAlpha(tone);
				ctx.fillStyle = ink(tone);
				ctx.fill(paths[n]);
			});
			ctx.globalAlpha = 1;
		};

		const onResize = () => {
			size();
			kick();
		};
		const ro = new ResizeObserver(onResize);
		ro.observe(cv);
		size();
		const onScroll = () => {
			if (cur.a > 0.004) kick();
		};
		addEventListener('scroll', onScroll, { passive: true });
		still.addEventListener('change', onStill);

		// follow the aim
		$effect(() => {
			void band.aim;
			retarget();
		});

		return () => {
			ro.disconnect();
			removeEventListener('scroll', onScroll);
			still.removeEventListener('change', onStill);
			if (raf) cancelAnimationFrame(raf);
		};
	});
</script>

<div class="field" bind:this={field} aria-hidden="true">
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	.field {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		/* the canvas keeps to the window while the pages pass, and never over the foot */
		overflow: clip;
	}
	canvas {
		position: sticky;
		top: 0;
		display: block;
		width: 100%;
		height: 100vh;
		height: 100lvh;
	}
</style>
