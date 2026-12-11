<script lang="ts">
	// One half of a place: its still, and over it the film made from that still once the scene is near.
	// The still is there from the first moment; the film shows only once it has a frame, and never if
	// it fails. If the still fails too, the half keeps its plain tone and the words still read.
	import { clip, still, type Side } from './media.js';

	let {
		key,
		side,
		alt,
		film = false,
		run = false,
		eager = false,
		flow = false,
		el = $bindable()
	}: {
		key: string;
		side: Side;
		alt: string;
		/** load the film */
		film?: boolean;
		/** the scene is on screen: the film runs */
		run?: boolean;
		/** the first screen's pictures: fetched first */
		eager?: boolean;
		/** in the page's flow (less motion) instead of placed on a stage; its shape comes from `--ar` */
		flow?: boolean;
		el?: HTMLDivElement;
	} = $props();

	let shown = $state(true);
	let ready = $state(false);
	let broke = $state(false);
	let video = $state<HTMLVideoElement>();

	$effect(() => {
		const v = video;
		if (!v) return;
		v.muted = true;
		if (run) v.play().catch(() => {});
		else v.pause();
	});
</script>

<div class="half {side}" class:flow bind:this={el}>
	{#if shown}
		<img
			src={still(key, side)}
			{alt}
			width="1600"
			height="900"
			loading={eager ? 'eager' : 'lazy'}
			fetchpriority={eager ? 'high' : 'auto'}
			decoding="async"
			onerror={() => (shown = false)}
		/>
	{/if}
	{#if film && !broke}
		<video
			bind:this={video}
			class:ready
			src={clip(key, side)}
			muted
			loop
			playsinline
			preload="auto"
			aria-hidden="true"
			tabindex="-1"
			onloadeddata={() => (ready = true)}
			onerror={() => (broke = true)}
		></video>
	{/if}
</div>

<style>
	.half {
		position: absolute;
		overflow: hidden;
		background: var(--hole);
	}
	.flow {
		position: relative;
		aspect-ratio: var(--ar, 16 / 9);
	}
	img,
	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.l img,
	.l video {
		object-position: right center;
	}
	.r img,
	.r video {
		object-position: left center;
	}
	video {
		visibility: hidden;
	}
	video.ready {
		visibility: visible;
	}
</style>
