<script lang="ts">
	// The betlab wordmark, drawn from the brand repository's outlines (wordmark.ts) in the colour of
	// the text around it. Its height is set in CSS — one of the standard heights,
	// `height: var(--wordmark-l)` — and the width follows. The wordmark reads the height it is shown
	// at and follows it, whatever set that height: the stroke weight that goes with the size
	// (standard.svelte.ts), and at 24px and below the brand's small cut, which moves the letters
	// apart so the gaps between them stay open.
	//
	// `size` is the height to draw for before it can look — on the prerendered page: a standard
	// size or px. `weight` (S) pins the stroke weight instead of following the size. `label` names
	// the wordmark for assistive technology where nothing around it does (a link's own label, a
	// line of text); without it the wordmark is hidden from them.
	import { gapAt, sizes, weightAt, type Size } from './standard.svelte.js';
	import { wordmark as w } from './wordmark.js';

	let { size, weight, label }: { size?: Size | number; weight?: number; label?: string } = $props();

	let svg: SVGSVGElement | undefined = $state();
	/** The height it is laid out at, once it is on screen. */
	let shown: number | undefined = $state();

	$effect(() => {
		if (!svg) return;
		let frame = 0;
		// The height is read here and taken up on the next frame. Taking it up at once redraws the
		// letters — a new weight, a new width — while the browser is still handing sizes out, and it
		// reports that as a resize loop.
		const watch = new ResizeObserver(([entry]) => {
			const h = entry.contentRect.height;
			if (!(h > 0)) return;
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => (shown = h));
		});
		watch.observe(svg);
		return () => {
			cancelAnimationFrame(frame);
			watch.disconnect();
		};
	});

	const height = $derived(shown ?? (typeof size === 'string' ? sizes[size] : size));
	const stroke = $derived(weight ?? (height === undefined ? w.weight : weightAt(height)));
	/** What every gap between letters gains at this height, in the units of the outlines. */
	const gain = $derived(height === undefined ? 0 : gapAt(height));

	/** Numbers each path command takes. */
	const takes: Record<string, number> = { M: 2, L: 2, C: 6, Z: 0 };

	/** The letters at this weight, each with the place it starts at, and the width of the word. */
	const drawn = $derived.by(() => {
		const marks = w.weights;
		const S = Math.min(marks[marks.length - 1], Math.max(marks[0], stroke));
		let hi = 1;
		while (hi < marks.length - 1 && marks[hi] < S) hi++;
		const t = (S - marks[hi - 1]) / (marks[hi] - marks[hi - 1]);
		let x = 0;
		const letters = w.word.map((g, i) => {
			const { ops, at } = w.glyphs[g];
			const [from, to] = [at[hi - 1], at[hi]];
			const n = (k: number) => +(from[k] + (to[k] - from[k]) * t).toFixed(2);
			let d = '';
			let k = 1;
			for (const op of ops) {
				d += op;
				for (let j = 0; j < takes[op]; j++) d += (j ? ' ' : '') + n(k++);
			}
			const letter = { d, x: +(x + gain * 0.5).toFixed(2) };
			x += n(0) + gain;
			return letter;
		});
		return { letters, width: +x.toFixed(2) };
	});

	/** The standard heights, where the place that sets this wordmark's height can read them. */
	const heights = Object.entries(sizes)
		.map(([name, px]) => `--wordmark-${name}:${px}px`)
		.join(';');
</script>

<!-- Each letter sits in a group that carries its place, so a place may move the letter itself. -->
<svg
	bind:this={svg}
	viewBox="0 0 {drawn.width} {w.height}"
	style={heights}
	style:aspect-ratio="{drawn.width} / {w.height}"
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
	focusable="false"
>
	{#each drawn.letters as letter, i (i)}
		<g transform="translate({letter.x})"><path d={letter.d} style:--i={i} /></g>
	{/each}
</svg>

<style>
	svg {
		display: block;
		flex: none;
		height: 1em;
		width: auto;
		fill: currentColor;
	}
</style>
