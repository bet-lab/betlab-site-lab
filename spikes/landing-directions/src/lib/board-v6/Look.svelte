<script lang="ts">
	// A study's picture, to look through: moving across it goes through twelve moments of its page, top to
	// bottom. One picture holds the twelve (made from the recording), so nothing is decoded on the way.
	import { onMount } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { ROOT } from '../board-v2/model.js';
	import { FRAMES, frameStyle } from './strip.js';

	type Props = {
		slug: string;
		/** The panel's: larger pictures. */
		wide?: boolean;
		/** The moment shown, 0–11; -1 for the first scene as it opens. */
		frame?: number;
		class?: string;
	};
	let { slug, wide = false, frame = $bindable(-1), class: className }: Props = $props();

	// Pictures are media kept out of git: only the browser asks for them.
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const strip = $derived(`${ROOT}k/media/${slug}.strip${wide ? '-wide' : ''}.jpg`);
	let have = $state('');
	/** Pictures that could not be read: the small one gives way to the large one, and with neither there is no recording. */
	let missing = $state<string[]>([]);
	const still = $derived((wide ? ['.jpg'] : ['.thumb.jpg', '.jpg']).map((x) => `${ROOT}k/media/${slug}${x}`).find((url) => !missing.includes(url)));
	function need() {
		if (have === strip) return;
		const url = strip;
		const img = new Image();
		img.onload = () => {
			if (url === strip) have = url;
		};
		img.src = url;
	}
	$effect(() => {
		if (frame >= 0) need();
	});
	function look(e: PointerEvent & { currentTarget: HTMLElement }) {
		if (e.pointerType === 'touch') return;
		const r = e.currentTarget.getBoundingClientRect();
		frame = Math.min(FRAMES - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * FRAMES)));
	}
</script>

<span
	class={cn('relative block aspect-video overflow-hidden rounded-md bg-muted', className)}
	role="presentation"
	onpointerenter={look}
	onpointermove={look}
	onpointerleave={() => (frame = -1)}
>
	{#if mounted && still}
		<!-- (what holds it takes the press: one on a picture that then turns out to be missing would be lost in Safari) -->
		<img src={still} alt="" loading="lazy" decoding="async" draggable="false" class="pointer-events-none block size-full object-cover" onerror={() => (missing = [...missing, still])} />
	{:else if mounted}
		<span class="grid size-full place-items-center text-xs text-muted-foreground">녹화 없음</span>
	{/if}
	{#if frame >= 0 && have === strip}
		<span class="absolute inset-0" style={frameStyle(strip, frame)}></span>
		<span class="absolute bottom-0 left-0 h-0.5 bg-white mix-blend-difference" style="width: {100 / FRAMES}%; transform: translateX({frame * 100}%)"></span>
	{/if}
</span>
