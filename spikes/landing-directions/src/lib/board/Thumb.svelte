<script lang="ts">
	// An element's thumbnail, or a grey placeholder while the image does not exist yet.
	// Thumbnails are media kept out of git, so the image is only added in the browser: the
	// prerender must not follow (and fail on) a thumbnail that is not there in a fresh checkout.
	import { onMount } from 'svelte';
	import { thumbOf } from './studies.js';

	type Props = { study: string; n: number; alt?: string; root?: string };
	let { study, n, alt = '', root = './' }: Props = $props();
	let failedFor = $state('');
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const src = $derived(thumbOf({ study, n }, root));
</script>

<span class="thumb">
	{#if !mounted}
		<!-- placeholder until the browser takes over -->
	{:else if failedFor !== src}
		<img {src} {alt} loading="lazy" decoding="async" onerror={() => (failedFor = src)} />
	{:else}
		<span class="none">썸네일 없음</span>
	{/if}
</span>

<style>
	.thumb {
		display: block;
		aspect-ratio: 16 / 10;
		background: var(--tint);
		overflow: hidden;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.none {
		display: grid;
		place-items: center;
		height: 100%;
		font-size: 12px;
		color: var(--muted);
	}
</style>
