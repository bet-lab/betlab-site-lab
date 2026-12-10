<script lang="ts">
	// 사진 한 장과 그 위의 표식. 표식은 사진이 화면에 들어올 때 선다.
	import type { Photo } from './copy.js';
	import { media } from './media.js';
	import Spot from './Spot.svelte';

	type Props = { photo: Photo; ratio?: string; active?: boolean; eager?: boolean };
	let { photo, ratio = '3 / 2', active = true, eager = false }: Props = $props();

	let el: HTMLElement | undefined = $state();
	let seen = $state(false);

	$effect(() => {
		if (!el) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) seen = true;
			},
			{ threshold: 0.35 }
		);
		observer.observe(el);
		return () => observer.disconnect();
	});
</script>

<div class="shot" bind:this={el} style:aspect-ratio={ratio}>
	<img src={media(photo.src)} alt={photo.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
	{#if photo.spots.length}
		<ul>
			{#each photo.spots as s, i (s.name + s.x)}
				<Spot x={s.x} y={s.y} name={s.name} value={s.value} side={s.side} shown={seen && active} delay={180 + i * 140} />
			{/each}
		</ul>
	{/if}
</div>

<style>
	.shot {
		position: relative;
		overflow: hidden;
		background: var(--paper-2);
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	ul {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
	}
</style>
