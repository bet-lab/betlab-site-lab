<script lang="ts">
	// The betlab wordmark, drawn from the brand repository's outlines (wordmark.ts) in the colour of
	// the text around it.
	//
	// `size` names the standard height it is set at (standard.svelte.ts): `<Wordmark size="s" />`
	// is 16px tall and needs nothing else. Where the size changes with the width of the window,
	// name them all — `size={['l', 'm']}` — and the wordmark is drawn once for each, the first one
	// showing; the place picks another by its place in the list:
	//
	//   @media (max-width: 1099px) {
	//     .mark { --wordmark-pick: 1; }
	//   }
	//
	// Each drawing has the stroke weight and the letter gaps of its own height, so the prerendered
	// page is right at every width before any script runs. The ones not picked close up to nothing
	// but stay on the page (keep the holder free of `gap`). A number (px) or no size at all leaves
	// the height to the place's CSS (`height: …` on the svg; 1em otherwise), and the wordmark
	// follows the height it finds itself at once it is on screen.
	//
	// `weight` (S) pins the stroke weight instead of following the size. `label` names the
	// wordmark for assistive technology where nothing around it does (a link's own label, a line
	// of text); without it the wordmark is hidden from them. With several sizes there is no one
	// drawing to carry the name, so it goes on what holds them:
	// `<span role="img" aria-label="betlab"><Wordmark size={['s', 'xs']} /></span>`.
	import type { Size } from './standard.svelte.js';
	import Drawing from './WordmarkDrawing.svelte';

	let {
		size,
		weight,
		label
	}:
		| { size?: Size | number; weight?: number; label?: string }
		| { size: readonly Size[]; weight?: number; label?: never } = $props();

	const each = $derived(typeof size === 'object' ? [...size] : [size]);
</script>

{#each each as one, i (i)}<Drawing size={one} {weight} {label} index={i} />{/each}
