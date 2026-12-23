<script lang="ts">
	// The panel taken off the words' line and set on the frame where it covers least of what the frame
	// shows (`?panel=f`), or where it can point at what it reads with a hairline (`?panel=b`). It is placed
	// again whenever the frame, the words or the panel change size; the hairline's far end follows the
	// picture's slow zoom.
	import { onMount } from 'svelte';
	import { underHead } from '../motion.js';
	import Readout from './Readout.svelte';
	import { scenes } from './index.js';
	import { crosses, grow, leaveAt, onFrame, place, spotOf, type Placed, type Rect } from './spots.js';
	import type { Reading, SceneId } from './types.js';

	let {
		scene,
		reading,
		ink,
		how,
		high = false,
		fade = 1,
		timed = false
	}: {
		scene: SceneId;
		reading: Reading;
		ink: string;
		how: 'corner' | 'pointer';
		/** The frame's words stand at its top (the opening), not at its foot. */
		high?: boolean;
		/** How far the panel has come in (the landing's scroll); its hairline is drawn as far. */
		fade?: number;
		/** The hairline is drawn once, as the page opens (a research area's head), not by the scroll. */
		timed?: boolean;
	} = $props();

	let el: HTMLElement;
	let box: HTMLElement;
	let at = $state<Placed | null>(null);
	/** The hairline, in the panel's own coordinates: from its edge to the place it reads. */
	let lead = $state<number[] | null>(null);

	onMount(() => {
		const host = el.closest<HTMLElement>('.scene, .head');
		if (!host) return;
		const pic = host.querySelector<HTMLElement>('.pic');
		let raf = 0;
		/** The words' box (the frame's own coordinates), which the panel keeps clear of, and their lines,
		 *  which the hairline does not cross (it may pass under a short last line). */
		let words: Rect | null = null;
		let lines: Rect[] = [];
		/** The picture's point of interest in a frame of this shape (FilmScene). */
		const focusOf = (w: number, h: number) => scenes[scene].focusIn?.(Math.min(1, w / h / (16 / 9))) ?? scenes[scene].focus;
		const zoomOf = () => (pic ? parseFloat(getComputedStyle(pic).scale) || 1 : 1);
		const linesOf = (root: Element | null, hb: DOMRect): Rect[] => {
			if (!root) return [];
			const out: Rect[] = [];
			const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
			const range = document.createRange();
			for (let n = walk.nextNode(); n; n = walk.nextNode()) {
				if (!n.textContent?.trim()) continue;
				range.selectNodeContents(n);
				for (const r of range.getClientRects())
					if (r.width > 0 && r.height > 0) out.push({ x0: r.left - hb.left, y0: r.top - hb.top, x1: r.right - hb.left, y1: r.bottom - hb.top });
			}
			return out;
		};
		const across = (a: readonly [number, number], b: readonly [number, number]) =>
			lines.length ? lines.some((r) => crosses(grow(r, 10), a, b)) : !!words && crosses(grow(words, 10), a, b);
		const measure = () => {
			raf = 0;
			const hb = host.getBoundingClientRect();
			const w = host.clientWidth;
			const h = host.clientHeight;
			const low = host.querySelector<HTMLElement>('.low');
			const lb = low?.getBoundingClientRect();
			const wordsEl = host.querySelector<HTMLElement>('.words');
			const wb = wordsEl?.getBoundingClientRect();
			const head = parseFloat(getComputedStyle(host).getPropertyValue('--head')) || 64;
			const gut = lb ? lb.left - hb.left : 40;
			const foot = Math.min(60, Math.max(28, 0.062 * h));
			lines = wb && wb.width > 0 ? linesOf(wordsEl ?? null, hb) : [];
			// their box, widened to a line that runs out of its side (a phrase kept whole on a narrow window)
			words =
				wb && wb.width > 0
					? {
							x0: Math.min(wb.left - hb.left, ...lines.map((r) => r.x0)),
							y0: wb.top - hb.top,
							x1: Math.max(wb.right - hb.left, ...lines.map((r) => r.x1)),
							y1: wb.bottom - hb.top
						}
					: null;
			// the panel's own place on the words' line, kept empty for it (.room): where it goes back to when
			// the frame has no place clear of the words (a very short window)
			const room = host.querySelector<HTMLElement>('.low .room')?.getBoundingClientRect();
			const ph = box.offsetHeight;
			const nest =
				room && low
					? { x: room.left - hb.left, y: getComputedStyle(low).alignItems === 'flex-start' ? room.top - hb.top : room.bottom - hb.top - ph }
					: null;
			const placed = place(
				spotOf(scene),
				{
					w,
					h,
					focus: focusOf(w, h),
					// the zoom halfway through the frame's passage: the panel does not move with the scroll
					zoom: 1.0175,
					head,
					gut,
					foot,
					words,
					across,
					lines,
					nest,
					high,
					pw: box.offsetWidth,
					ph
				},
				how
			);
			at = placed;
			follow();
		};
		/** The hairline's far end, where the place it reads is under the picture's zoom now. */
		const follow = () => {
			// (whether the place read is in the frame is asked of the zoom now, not of the one it was placed by)
			if (!at || how !== 'pointer') return void (lead = null);
			const spot = spotOf(scene);
			if (!spot.at) return void (lead = null);
			const w = host.clientWidth;
			const h = host.clientHeight;
			const a = onFrame(focusOf(w, h), w, h, zoomOf())(spot.at[0], spot.at[1]);
			const rel: [number, number] = [a[0] - at.x, a[1] - at.y];
			// none where the place read is out of the frame now, or the panel has had to stand over it
			if (a[0] < 0 || a[0] > w || a[1] < 0 || a[1] > h) return void (lead = null);
			if (rel[0] > -12 && rel[0] < box.offsetWidth + 12 && rel[1] > -12 && rel[1] < box.offsetHeight + 12) return void (lead = null);
			const from = leaveAt(box.offsetWidth, box.offsetHeight, rel);
			// nor through a line of the words
			if (across([at.x + from[0], at.y + from[1]], a)) return void (lead = null);
			lead = [from[0], from[1], rel[0], rel[1]];
		};
		let gone = false;
		const soon = () => {
			if (!gone && !raf) raf = requestAnimationFrame(measure);
		};
		const ro = new ResizeObserver(soon);
		ro.observe(host);
		ro.observe(box);
		const wordsEl = host.querySelector('.words');
		if (wordsEl) ro.observe(wordsEl);
		// The page sets the picture's zoom for a scroll in its next frame: the end follows it a frame after,
		// every frame while the page moves.
		let soonFrame = 0;
		let later = 0;
		const onScroll = () => {
			if (soonFrame) return;
			soonFrame = requestAnimationFrame(() => {
				soonFrame = 0;
				if (!later)
					later = requestAnimationFrame(() => {
						later = 0;
						follow();
					});
			});
		};
		addEventListener('scroll', onScroll, { passive: true });
		// a web font coming in moves the ends of the lines without changing any box's size
		document.fonts?.addEventListener('loadingdone', soon);
		document.fonts?.ready.then(soon);
		measure();
		return () => {
			gone = true;
			ro.disconnect();
			removeEventListener('scroll', onScroll);
			document.fonts?.removeEventListener('loadingdone', soon);
			if (raf) cancelAnimationFrame(raf);
			if (soonFrame) cancelAnimationFrame(soonFrame);
			if (later) cancelAnimationFrame(later);
		};
	});

	const len = $derived(lead ? Math.hypot(lead[2] - lead[0], lead[3] - lead[1]) : 0);
</script>

<div
	class="panel placed"
	class:timed
	bind:this={el}
	style:left={at ? `${at.x}px` : null}
	style:top={at ? `${at.y}px` : null}
	style:visibility={at ? null : 'hidden'}
	style:opacity={fade.toFixed(3)}
	style:--w={timed ? null : fade.toFixed(3)}
>
	<!-- (the hairline thins with the panel as they near the head line) -->
	<div {@attach underHead}>
		<div bind:this={box}><Readout {reading} {ink} /></div>
		{#if lead && len > 6}
			<svg class="lead" aria-hidden="true" width="1" height="1">
				<path class="halo" d="M{lead[0].toFixed(1)} {lead[1].toFixed(1)}L{lead[2].toFixed(1)} {lead[3].toFixed(1)}" pathLength="1" />
				<path class="line" d="M{lead[0].toFixed(1)} {lead[1].toFixed(1)}L{lead[2].toFixed(1)} {lead[3].toFixed(1)}" pathLength="1" />
				<circle class="end" cx={lead[2].toFixed(1)} cy={lead[3].toFixed(1)} r="3.2" />
			</svg>
		{/if}
	</div>
</div>

<style>
	/* (no z-index: it stands over its own frame by coming after it, and under the frames that come after) */
	.placed {
		position: absolute;
	}
	/* The hairline: straight, thin, white over a faint dark edge so it reads on a pale sky as on a dark wall.
	   It is drawn out from the panel as the panel comes in, and its end comes last. */
	.lead {
		position: absolute;
		left: 0;
		top: 0;
		overflow: visible;
		pointer-events: none;
	}
	.lead path {
		fill: none;
		stroke-linecap: round;
		stroke-dasharray: 1;
		stroke-dashoffset: calc(1 - var(--w, 1));
	}
	.lead .halo {
		stroke: rgb(8 11 14 / 0.42);
		stroke-width: 3;
	}
	.lead .line {
		stroke: rgb(255 255 255 / 0.86);
		stroke-width: 1;
	}
	.lead .end {
		fill: #fff;
		stroke: rgb(8 11 14 / 0.55);
		stroke-width: 1.2;
		opacity: clamp(0, calc((var(--w, 1) - 0.82) * 6), 1);
	}
	/* A research area's head: drawn once as the page opens. */
	.timed .lead path {
		animation: draw 0.9s 0.35s var(--ease) both;
	}
	.timed .lead .end {
		animation: land 0.3s 1.1s var(--ease) both;
	}
	@keyframes draw {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}
	@keyframes land {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.timed .lead path,
		.timed .lead .end {
			animation: none;
		}
		.lead path {
			stroke-dashoffset: 0;
		}
		.lead .end {
			opacity: 1;
		}
	}
</style>
