<script lang="ts">
	// One scene, twice in the same frame: the photograph, and over it the line model, shown from the
	// left up to the scan line. Whatever the model adds (a forecast, a schedule) is drawn with it, in
	// the plate's own pixels, and appears as the line passes.
	// The line stands at `s` (a share of the width). To move it, set `--s` on this element or on
	// anything around it; the drawing follows without the component running again.
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { media } from './media.js';
	import type { Plate } from './plates.js';

	let {
		plate,
		view,
		s = 0.5,
		sizes = '100vw',
		eager = false,
		children
	}: {
		plate: Plate;
		/** the part of the plate that shows, [x, y, width, height] in its pixels; all of it by default */
		view?: readonly [number, number, number, number];
		s?: number;
		/** how wide the whole plate is drawn, for the browser to pick a file */
		sizes?: string;
		/** the first thing on the page: load at once */
		eager?: boolean;
		children?: Snippet;
	} = $props();

	const v = $derived(view ?? ([0, 0, plate.w, plate.h] as const));
	const files = (kind: 'photo' | 'model') => plate.widths.map((w) => `${media(`${plate.base}-${kind}-${w}.webp`)} ${w}w`).join(', ');
	const file = (kind: 'photo' | 'model') => media(`${plate.base}-${kind}-${plate.widths[0]}.webp`);
	const pct = (n: number) => `${Math.round(n * 1e5) / 1e3}%`;

	/** `--u` is how many of the plate's pixels make one pixel on screen, so that what is drawn over
	 *  the plate keeps its line weight and its type size at any width. */
	const measure: Attachment<HTMLElement> = (node) => {
		const ro = new ResizeObserver(() => {
			const w = node.clientWidth;
			if (w) node.style.setProperty('--u', String(Math.round((v[2] / w) * 1000) / 1000));
		});
		ro.observe(node);
		return () => ro.disconnect();
	};
</script>

<div class="twin" style:aspect-ratio="{v[2]} / {v[3]}" style:--s0={s} {@attach measure}>
	<div
		class="frame"
		style:left={pct(-v[0] / v[2])}
		style:top={pct(-v[1] / v[3])}
		style:width={pct(plate.w / v[2])}
		style:height={pct(plate.h / v[3])}
	>
		<img
			src={file('photo')}
			srcset={files('photo')}
			{sizes}
			width={plate.w}
			height={plate.h}
			alt={plate.alt}
			loading={eager ? 'eager' : 'lazy'}
			fetchpriority={eager ? 'high' : undefined}
			decoding={eager ? 'sync' : 'async'}
		/>
	</div>
	<div class="model" aria-hidden="true">
		<div
			class="frame"
			style:left={pct(-v[0] / v[2])}
			style:top={pct(-v[1] / v[3])}
			style:width={pct(plate.w / v[2])}
			style:height={pct(plate.h / v[3])}
		>
			<img
				src={file('model')}
				srcset={files('model')}
				{sizes}
				width={plate.w}
				height={plate.h}
				alt=""
				loading={eager ? 'eager' : 'lazy'}
				decoding="async"
			/>
			{#if children}
				<svg viewBox="0 0 {plate.w} {plate.h}" focusable="false">{@render children()}</svg>
			{/if}
		</div>
	</div>
	<i class="scan" aria-hidden="true"></i>
</div>

<style>
	.twin {
		--at: var(--s, var(--s0));
		position: relative;
		width: 100%;
		overflow: hidden;
		/* the paper both plates stand on, before either has loaded */
		background: var(--tw-paper);
	}
	.frame {
		position: absolute;
	}
	img,
	svg {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	.model {
		position: absolute;
		inset: 0;
		clip-path: inset(0 calc((1 - var(--at)) * 100%) 0 0);
		transition: clip-path var(--tw-glide, 0s) cubic-bezier(0.3, 0, 0.15, 1);
	}
	svg {
		overflow: visible;
		fill: none;
		stroke: var(--tw-ink);
		stroke-width: calc(1.5px * var(--u, 2.2));
		stroke-linejoin: round;
	}
	.scan {
		position: absolute;
		top: 0;
		bottom: 0;
		left: calc(var(--at) * 100%);
		width: 1px;
		margin-left: -0.5px;
		background: var(--tw-ink);
		/* gone once it has reached either side */
		opacity: calc(0.72 * clamp(0, min(var(--at), 1 - var(--at)) * 30, 1));
		transition:
			left var(--tw-glide, 0s) cubic-bezier(0.3, 0, 0.15, 1),
			opacity var(--tw-glide, 0s) ease;
	}
</style>
