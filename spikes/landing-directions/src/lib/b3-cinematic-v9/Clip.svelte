<script lang="ts">
	// A cover-fit footage box with the clip's own aspect ratio, so overlays drawn in clip pixels
	// (SVG viewBox = clip size) and labels placed in fractions land on the same objects at every
	// viewport size. `fx`/`fy` choose which part of the frame survives the crop.
	//
	// Media states: the poster <img> is always rendered (prerender-safe; under reduced motion it is
	// the representative still). The <video> mounts on the client only when motion is allowed and the
	// box is within a screen of the viewport, plays only while visible and the tab is shown.
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { reducedQuery } from './motion.js';
	import type { Clip } from './media.js';

	let {
		clip,
		fx,
		fy,
		eager = false,
		video = $bindable(),
		playing = $bindable(false),
		children
	}: {
		clip: Clip;
		fx?: number;
		fy?: number;
		eager?: boolean;
		video?: HTMLVideoElement;
		/** True once the film has started and fades in over the start still. */
		playing?: boolean;
		children?: Snippet;
	} = $props();

	let reduced = $state(false);
	let near = $state(false);
	let failed = $state(false);

	let visible = $state(false);
	let tabShown = $state(true);

	const watch: Attachment<HTMLElement> = (node) => {
		const rq = matchMedia(reducedQuery);
		reduced = rq.matches;
		const onReduced = () => (reduced = rq.matches);
		const onTab = () => (tabShown = document.visibilityState === 'visible');
		const nearIo = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) near = true;
			},
			{ rootMargin: '100% 0px 100% 0px' }
		);
		const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
		nearIo.observe(node);
		io.observe(node);
		rq.addEventListener('change', onReduced);
		document.addEventListener('visibilitychange', onTab);
		return () => {
			nearIo.disconnect();
			io.disconnect();
			rq.removeEventListener('change', onReduced);
			document.removeEventListener('visibilitychange', onTab);
		};
	};

	// Play only while on screen, the tab is shown and motion is allowed.
	$effect(() => {
		const v = video;
		if (!v) return;
		v.muted = true;
		if (visible && tabShown && !reduced) v.play().catch(() => {});
		else v.pause();
	});

	const showVideo = $derived((near || eager) && !reduced && !failed);

	// When the film is taken away (motion reduced, or it failed) the start still is what shows again:
	// a film mounted later fades in on its own first frame, not on the earlier one's.
	$effect(() => {
		if (!showVideo) playing = false;
	});
</script>

<div class="box" {@attach watch} style:--ar={clip.w / clip.h} style:--fx={fx} style:--fy={fy}>
	<div class="frame">
		<img class="poster" src={reduced ? clip.poster : clip.start} alt="" decoding="async" />
		{#if showVideo}
			<video
				bind:this={video}
				class:on={playing}
				muted
				loop
				playsinline
				preload={eager ? 'auto' : 'metadata'}
				disablepictureinpicture
				aria-hidden="true"
				tabindex="-1"
				onplaying={() => (playing = true)}
				onerror={() => (failed = true)}
			>
				<source src={clip.webm} type="video/webm" />
				<source src={clip.mp4} type="video/mp4" />
			</video>
		{/if}
		{@render children?.()}
	</div>
</div>

<style>
	.box {
		position: absolute;
		inset: 0;
		overflow: hidden;
		container-type: size;
	}
	.frame {
		--fw: max(100cqw, calc(100cqh * var(--ar)));
		--fh: max(100cqh, calc(100cqw / var(--ar)));
		position: absolute;
		width: var(--fw);
		height: var(--fh);
		left: calc((100cqw - var(--fw)) * var(--fx, 0.5));
		top: calc((100cqh - var(--fh)) * var(--fy, 0.5));
	}
	.poster,
	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	video {
		opacity: 0;
		transition: opacity 0.6s ease;
	}
	video.on {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		video {
			display: none;
		}
	}
</style>
