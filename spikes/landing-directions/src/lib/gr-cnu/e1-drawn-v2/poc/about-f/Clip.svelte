<script lang="ts">
	// One shot of the film, filling its frame: the still of its first frame always, and over it the moving
	// picture, fetched as the shot comes near and playing only while it is on screen. When motion is
	// reduced, or the reader asks to save data, the still stands alone. A shot with no moving picture
	// drifts slowly instead, while it is seen.
	import { onMount } from 'svelte';
	import type { Clip } from './media.js';

	let { clip, eager = false }: { clip: Clip; eager?: boolean } = $props();

	let el: HTMLElement;
	let video = $state<HTMLVideoElement>();
	let motion = $state(false);
	let near = $state(false);
	let seen = $state(false);
	let playing = $state(false);

	onMount(() => {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
		motion = !still && !saving;
		if (!motion) return;
		const nearing = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					near = true;
					nearing.disconnect();
				}
			},
			{ rootMargin: '30% 0px 30% 0px' }
		);
		const watching = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.01 });
		nearing.observe(el);
		watching.observe(el);
		return () => {
			nearing.disconnect();
			watching.disconnect();
		};
	});

	// play only while the shot is on screen
	$effect(() => {
		const v = video;
		if (!v || !near) return;
		if (seen) v.play().catch(() => {});
		else v.pause();
	});
</script>

<div class="clip" class:drift={motion && !clip.video} class:seen bind:this={el} style:--pos={clip.pos} style:--pos-p={clip.posP}>
	<img
		src={clip.still}
		alt={clip.alt}
		loading={eager ? 'eager' : 'lazy'}
		fetchpriority={eager ? 'high' : 'auto'}
		decoding="async"
	/>
	{#if motion && clip.video}
		<video
			bind:this={video}
			src={near ? clip.video : undefined}
			class:playing
			muted
			autoplay
			loop
			playsinline
			preload="none"
			aria-hidden="true"
			tabindex="-1"
			onplaying={() => (playing = true)}
		></video>
	{/if}
</div>

<style>
	.clip {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--ground);
	}
	img,
	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--pos);
	}
	video {
		opacity: 0;
		transition: opacity 700ms ease;
	}
	video.playing {
		opacity: 1;
	}
	/* a still with no moving picture drifts closer while it is seen */
	.drift img {
		animation: drift 22s ease-in-out infinite alternate;
		animation-play-state: paused;
		transform-origin: 46% 54%;
	}
	.drift.seen img {
		animation-play-state: running;
	}
	@keyframes drift {
		from {
			transform: scale(1);
		}
		to {
			transform: scale(1.09) translate(-1.2%, 0.6%);
		}
	}
	@media (max-width: 720px) {
		img,
		video {
			object-position: var(--pos-p);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.drift img {
			animation: none;
		}
	}
</style>
