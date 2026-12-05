<script lang="ts">
	// Exergy, shown on the steam itself. The film's frame is drawn again on a WebGL canvas with the
	// steam coloured by its exergy (steamField.ts): a deep red just out of the stack's bore, spent as it
	// rises and mixes, down to the steam's own grey near the top. Optionally particles
	// rise out of the bore riding the measured motion of the steam. The colour rises from the mouth as
	// the scene is scrolled. Without WebGL (or after a lost context) the plain film shows, with the words.
	// The figures are a worked case (see notes/b3-cinematic-v8.md): a saturated exhaust at 60 °C mixing
	// into air at 5 °C. What is left at the top is told by the readout beside the scene (a panel where
	// there is room; where there is not — `compact` — two lines of words at the upper left).
	import type { Attachment } from 'svelte/attachments';
	import { clamp01, reducedQuery, seg, type Frame } from './motion.js';
	import { createParticles, createStage, LOOP, type MapMode, type Particles, type Stage, type Veil } from './steamField.js';
	import { HC, off, width } from './steamTrack.js';
	import { rim } from './steamRim.js';

	let {
		f,
		w,
		h,
		compact = false
	}: {
		f: Frame;
		w: number;
		h: number;
		/** No readout panel on the plume's right: every word stands to its left, a little lower. */
		compact?: boolean;
	} = $props();

	const PLATE = '../b3-cinematic-v8/media/steam-plate.webp';
	const REACH = '../b3-cinematic-v8/media/steam-reach.png';

	// The picture as it was settled: the steam coloured and a few sparks over it, the colour laid on in
	// full, the words in the colour of their stage.
	const mode: MapMode = 'both';
	const veil: Veil = 'a';
	let phone = $state(false);
	$effect(() => {
		const mq = matchMedia('(max-width: 700px)');
		const on = () => (phone = mq.matches);
		on();
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	});

	/** How far the colour has risen out of the mouth (0..1 of the climb). */
	const dGrow = $derived(seg(f.p, 0.04, 0.7));
	/** Its reach from the mouth (clip px): past every pixel of the frame before it completes. */
	const front = $derived(dGrow >= 1 ? Infinity : dGrow * 980);

	// The canvas reads the scroll through this plain object, so its set-up never re-runs on a change.
	const live = { front: 0, tint: 0, dirty: true };
	$effect(() => {
		live.front = front;
		live.tint = clamp01(dGrow * 6);
		live.dirty = true;
	});

	let ready = $state(false);

	const stage = (m: MapMode, isPhone: boolean, laid: Veil): Attachment<HTMLCanvasElement> => (canvas) => {
		const rq = matchMedia(reducedQuery);
		const box = canvas.parentElement!;
		let st: Stage | null = null;
		let parts: Particles | null = null;
		let disposed = false;
		let inView = false;
		let raf = 0;
		let vfcOn: HTMLVideoElement | null = null;
		let vfc = 0;
		let lastK = -1;
		let loops = 0;
		let lastSrc: unknown = null;
		let lastStill = '';
		let shown = false;
		let settle = 0;
		// A paused film moved to another frame: upload again for a few frames, whichever comes first —
		// the frame callback or the new picture.
		const onSeeked = () => (settle = 8);

		/** Frame of a frame's own time stamp (the frame callback's mediaTime). */
		const kOf = (t: number) => ((Math.floor(t * 30 + 0.5) % LOOP) + LOOP) % LOOP;
		/** Frame on screen at a clock time: a frame shows from its time stamp until the next one's, and the last one until the loop turns. */
		const kAt = (t: number) => Math.min(LOOP - 1, Math.max(0, Math.floor(t * 30 + 1e-3)));

		const plate = new Image();
		const reach = new Image();
		plate.decoding = 'async';
		reach.decoding = 'async';
		let loaded = 0;

		const build = () => {
			if (disposed || loaded < 2 || st) return;
			const r = box.getBoundingClientRect();
			const scale = Math.min(1.5, Math.max(1, (r.width * Math.min(2, devicePixelRatio || 1)) / 1280));
			const count = m === 'field' ? 0 : m === 'points' ? (isPhone ? 600 : 900) : isPhone ? 140 : 200;
			parts = count ? createParticles(count, m === 'points' ? 10 : 5) : null;
			// Bring the particles to the first frame now, well before the scene is on screen.
			parts?.to(rq.matches ? kOf(1.5) : 0);
			try {
				st = createStage(canvas, plate, reach, m, scale, parts, laid);
			} catch {
				st = null;
			}
			if (st) start();
		};
		plate.onload = reach.onload = () => {
			loaded++;
			build();
		};
		plate.src = PLATE;
		reach.src = REACH;

		const film = () => {
			const v = box.querySelector('video');
			return v && v.classList.contains('on') && v.readyState >= 2 && !rq.matches ? v : null;
		};
		const still = () => {
			const img = box.querySelector<HTMLImageElement>('img.poster');
			return img && img.complete && img.naturalWidth ? img : null;
		};

		const draw = (src: TexImageSource, k: number, fresh: boolean) => {
			if (!st) return;
			if (lastK >= 0 && k < lastK - LOOP / 2) loops++;
			if (lastK >= 0 && k > lastK + LOOP / 2) loops--;
			lastK = k;
			parts?.to(loops * LOOP + k);
			st.draw({ src, k, front: live.front, tint: live.tint, pts: live.tint }, fresh);
			live.dirty = false;
			if (!shown) ready = shown = true;
		};

		// Frame-exact: draw in the callback of the frame being presented.
		const onFrame = (_now: number, meta: { mediaTime: number }) => {
			const v = vfcOn;
			if (!v) return;
			vfc = v.requestVideoFrameCallback(onFrame);
			if (!inView || film() !== v) return;
			draw(v, kOf(meta.mediaTime), true);
			lastSrc = v;
		};
		const follow = (v: HTMLVideoElement | null) => {
			if (v === vfcOn) return;
			if (vfcOn && vfc) vfcOn.cancelVideoFrameCallback(vfc);
			vfcOn?.removeEventListener('seeked', onSeeked);
			vfcOn = v;
			vfc = 0;
			if (v && 'requestVideoFrameCallback' in v) {
				vfc = v.requestVideoFrameCallback(onFrame);
				v.addEventListener('seeked', onSeeked);
			}
		};

		const loop = () => {
			raf = requestAnimationFrame(loop);
			if (!st) return;
			const v = film();
			follow(v && 'requestVideoFrameCallback' in v ? v : null);
			if (v && vfcOn === v) {
				// The callback draws new frames; here a scroll change on the same frame, or a paused film
				// moved to another frame without a callback.
				// After a paused film is moved, some engines hand the texture the old frame for a moment:
				// upload it again for a few frames so the picture and its colour settle on the new one.
				const k = kAt(v.currentTime);
				if (v.paused && !v.seeking && (k !== lastK || settle > 0)) {
					settle = k !== lastK ? 8 : settle - 1;
					draw(v, k, true);
					lastSrc = v;
				} else if (live.dirty && lastSrc === v) draw(v, lastK, false);
				return;
			}
			if (v) {
				draw(v, kAt(v.currentTime), true);
				lastSrc = v;
				return;
			}
			const img = still();
			if (!img) return;
			// The same <img> is given another picture when the motion setting changes: go by what it shows.
			const fresh = lastSrc !== img || lastStill !== img.currentSrc;
			if (live.dirty || fresh) {
				draw(img, rq.matches ? kOf(1.5) : 0, fresh);
				lastSrc = img;
				lastStill = img.currentSrc;
			}
		};
		// Nothing runs while there is nothing to draw with (the helper pictures not in yet, the context
		// lost) or the canvas is out of view; out of view the film's frame callback is let go as well.
		const start = () => {
			cancelAnimationFrame(raf);
			if (!inView) follow(null);
			raf = inView && st ? requestAnimationFrame(loop) : 0;
		};

		// An edge that only touches the viewport counts as out of view. The second threshold reports the
		// step from touching (ratio 0, already past the first threshold) to overlapping: a scroll that
		// stops exactly on the edge would otherwise never hear that the canvas came into view.
		const io = new IntersectionObserver(
			([e]) => {
				inView = e.isIntersecting && e.intersectionRatio > 0;
				live.dirty = true;
				start();
			},
			{ threshold: [0, 1e-5] }
		);
		io.observe(canvas);
		const onLost = (e: Event) => {
			e.preventDefault();
			cancelAnimationFrame(raf);
			follow(null);
			st = null;
			ready = shown = false;
		};
		const onRestored = () => {
			lastSrc = null;
			lastK = -1;
			build();
		};
		canvas.addEventListener('webglcontextlost', onLost);
		canvas.addEventListener('webglcontextrestored', onRestored);
		return () => {
			disposed = true;
			cancelAnimationFrame(raf);
			follow(null);
			io.disconnect();
			canvas.removeEventListener('webglcontextlost', onLost);
			canvas.removeEventListener('webglcontextrestored', onRestored);
			st?.dispose();
			st = null;
			ready = false;
		};
	};

	// Words. The three ways exergy is spent sit beside the plume's edge at the height where each
	// happens, following the steam (positions taken from the plume track, smoothed in time). Without
	// the readout panel every word stands to the left of the plume (on narrow screens the steam fills
	// the right to the edge), a little lower: the top is left to the two lines that stand in for the panel.
	const at = (k: number, hh: number) => {
		const o = off[k];
		const wd = width[k];
		let i = 0;
		while (i < HC.length - 2 && hh > HC[i + 1]) i++;
		const t = (hh - HC[i]) / (HC[i + 1] - HC[i]);
		return { c: o[i] + (o[i + 1] - o[i]) * t, w: wd[i] + (wd[i + 1] - wd[i]) * t };
	};
	type Spot = {
		label: string;
		value: string;
		/** Height above the rim (clip px): beside the panel, without it, and on phones. */
		hh: number;
		hLow: number;
		hPhone: number;
		/** Side of the plume when the panel is shown (without it, always the left). */
		side: 1 | -1;
		ink: string;
	};
	// The words' own colour: the steam's red at that stage, lightened to read on the dark picture, and
	// spent to grey with it.
	const INK_OUTLET = 'oklch(0.8 0.15 28)';
	const SPOTS: Spot[] = [
		{ label: 'Mixing with air', value: '−22 kJ/kg', hh: 140, hLow: 125, hPhone: 115, side: 1, ink: 'oklch(0.82 0.11 29)' },
		{ label: 'Dilution', value: '−17 kJ/kg', hh: 280, hLow: 240, hPhone: 225, side: -1, ink: 'oklch(0.84 0.065 30)' },
		{ label: 'Cooling to ambient', value: '−13 kJ/kg', hh: 420, hLow: 350, hPhone: 335, side: -1, ink: 'oklch(0.86 0.025 30)' }
	];
	/**
	 * Per spot — beside the panel, on phones, without the panel — the anchor (clip px) per loop frame,
	 * smoothed around the loop (sigma 4).
	 */
	const tables = SPOTS.map((sp) =>
		// Desk: clear of the plume's edge (further on the right, where the steam bulges out low).
		// Phone: closer in (the slice of the clip on screen is narrow).
		([
			[sp.side, sp.hh, 0.52, sp.side > 0 ? 34 : 18],
			[-1, sp.hPhone, 0.42, 14],
			[-1, sp.hLow, 0.52, 18]
		] as const).map(([side, hh, kw, gap]) => {
			const raw = Array.from({ length: LOOP }, (_, k) => {
				const a = at(k, hh);
				return [rim[k][0] + a.c + side * (a.w * kw + gap), rim[k][1] - hh] as const;
			});
			const kern = Array.from({ length: 25 }, (_, i) => Math.exp(-0.5 * ((i - 12) / 4) ** 2));
			const sum = kern.reduce((x, y) => x + y, 0);
			return raw.map((_, k) => {
				let x = 0;
				let y = 0;
				kern.forEach((wk, i) => {
					const q = raw[(k + i - 12 + LOOP) % LOOP];
					x += q[0] * wk;
					y += q[1] * wk;
				});
				return [x / sum, y / sum] as const;
			});
		})
	);

	/** Which arrangement: 0 beside the panel, 1 phones, 2 without the panel on wider screens. */
	const layout = $derived(phone ? 1 : compact ? 2 : 0);
	const kNow = $derived(((Math.floor(f.t * 30 + 0.5) % LOOP) + LOOP) % LOOP);
	/**
	 * A word at clip point (x, y), set to the left of it (side −1) or the right (side 1), centred on
	 * its height. Where the crop would push it past the box's side (narrow phones, the plume leaning
	 * out), it is held 16 px inside: the frame's left edge in the box is (100cqw − fw) · fx.
	 * A window much wider than the film crops its top: a word that would leave by the top is held
	 * under the header instead, each on its own row (`row` counts the words from the top), so the
	 * upper ones stack there in their order rather than being cut off or landing on one another.
	 * Without the panel the rows start lower, under the two lines that stand at the upper left.
	 * The scene raises the film in a short window (`--lift`, see Scene): the words ride up with it,
	 * so the hold counts that in.
	 */
	const HEAD_ROOM = $derived(layout === 0 ? 100 : 156);
	const place = (x: number, y: number, side: 1 | -1, row: number) => {
		const fx = (x / w).toFixed(5);
		const fy = (y / h).toFixed(5);
		const at = `calc((100cqw - var(--fw)) * var(--fx, 0.5) + var(--fw) * ${fx})`;
		const hold = side < 0 ? `max(0px, calc(16px + 100% - ${at}))` : `min(0px, calc(100cqw - 16px - 100% - ${at}))`;
		const atY = `calc((100cqh - var(--fh)) * var(--fy, 0.5) + var(--fh) * ${fy})`;
		const holdY = `max(0px, calc(${HEAD_ROOM + row * 48}px + 50% - ${atY} + var(--lift, 0px)))`;
		return `translate(calc(var(--fw) * ${fx}), calc(var(--fh) * ${fy})) translate(${side < 0 ? '-100%' : '0'}, -50%) translate(${hold}, ${holdY})`;
	};
	const spots = $derived(
		SPOTS.map((sp, i) => {
			const side: 1 | -1 = layout === 0 ? sp.side : -1;
			const p = tables[i][layout][kNow];
			const hh = [sp.hh, sp.hPhone, sp.hLow][layout];
			const shown = front === Infinity ? 1 : clamp01((front - hh * 1.15 - 40) / 80);
			return { ...sp, side, p, shown };
		})
			// Listed from the mouth upwards: the last is the top row.
			.map((sp, i, all) => ({ ...sp, row: all.length - 1 - i }))
	);
	const outlet = $derived<[number, number]>([rim[kNow][0] - 34, rim[kNow][1] - 8]);
	const lines = (name: string) => (name === 'Mixing with air' ? ['Mixing', 'with air'] : name === 'Cooling to ambient' ? ['Cooling to', 'ambient'] : [name]);
</script>

{#key phone}
	<canvas class="gl" class:on={ready} aria-hidden="true" {@attach stage(mode, phone, veil)}></canvas>
{/key}

<p class="sr-only">
	Exergy along the plume, per kilogram of dry exhaust air: 60 kJ at the outlet; mixing with air takes
	22 kJ, dilution 17 kJ and cooling to ambient 13 kJ; 8 kJ is left at the top, where the plume is lost
	in the air.
</p>

<span
	class="loss left"
	aria-hidden="true"
	style:color={INK_OUTLET}
	style:transform={place(outlet[0], outlet[1], -1, spots.length)}
	style:opacity={clamp01(dGrow * 6)}
>
	<span>Outlet</span><b>60 kJ/kg</b>
</span>
{#each spots as s (s.label)}
	<span
		class="loss"
		class:left={s.side < 0}
		aria-hidden="true"
		style:color={s.ink}
		style:transform={place(s.p[0], s.p[1], s.side, s.row)}
		style:opacity={s.shown}
	>
		<span>
			{#each lines(s.label) as ln, i (i)}<span class="ln" class:sp={i > 0}>{ln}</span>{/each}
		</span><b>{s.value}</b>
	</span>
{/each}

<style>
	.gl {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		opacity: 0;
	}
	.gl.on {
		opacity: 1;
	}
	.loss {
		position: absolute;
		left: 0;
		top: 0;
		/* Above the dark that closes the foot of a raised film (Clip's .foot), which fades up into the picture. */
		z-index: 1;
		color: #fff;
		font: 400 10.5px/1.2 var(--b-mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		white-space: nowrap;
		pointer-events: none;
		will-change: transform;
		text-shadow:
			0 0 1px rgba(0, 0, 0, 0.9),
			0 0 4px rgba(0, 0, 0, 0.55),
			0 0 10px rgba(0, 0, 0, 0.45),
			0 1px 20px rgba(0, 0, 0, 0.4);
	}
	.loss {
		display: grid;
		gap: 3px;
	}
	.loss::before {
		content: '';
		position: absolute;
		inset: -26px -40px;
		z-index: -1;
		background: radial-gradient(
			closest-side,
			rgba(8, 11, 11, 0.4) 0%,
			rgba(8, 11, 11, 0.34) 28%,
			rgba(8, 11, 11, 0.2) 52%,
			rgba(8, 11, 11, 0.08) 74%,
			rgba(8, 11, 11, 0.02) 90%,
			rgba(8, 11, 11, 0) 100%
		);
	}
	.loss.left {
		text-align: right;
	}
	.loss b {
		font-weight: 400;
		font-size: 13px;
		/* A unit keeps its own letters (kJ/kg). */
		text-transform: none;
	}
	.sp::before {
		content: ' ';
		white-space: pre;
	}
	@media (max-width: 700px) {
		.loss {
			font-size: 10px;
			gap: 2px;
		}
		.ln {
			display: block;
		}
		.sp::before {
			content: none;
		}
		.loss b {
			font-size: 12px;
		}
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
