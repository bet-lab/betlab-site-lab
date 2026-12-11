<script lang="ts">
	// One of the five scenes again, small: the photograph, and the same frame in heat drawn over it by a
	// scan line — once when it comes into view, and back to the photograph while a pointer rests on it.
	import { media } from './media.js';

	let {
		photo,
		heat,
		alt = '',
		focus = '50% 50%',
		delay = 0
	}: { photo: string; heat: string; alt?: string; focus?: string; delay?: number } = $props();

	let el = $state<HTMLElement>();
	let on = $state(false);

	$effect(() => {
		if (!el) return;
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					on = true;
					io.disconnect();
				}
			},
			{ threshold: 0.35 }
		);
		io.observe(el);
		return () => io.disconnect();
	});
</script>

<div class="pair" class:on bind:this={el} style:--focus={focus} style:--delay="{delay}ms">
	<img src={media(photo)} {alt} loading="lazy" decoding="async" width="1600" height="900" />
	<img class="heat" src={media(heat)} alt="" loading="lazy" decoding="async" width="1600" height="900" />
	<span class="line" aria-hidden="true"></span>
</div>

<style>
	.pair {
		position: relative;
		overflow: hidden;
		background: var(--ground-2);
		width: 100%;
		height: 100%;
		container-type: inline-size;
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--focus);
		display: block;
	}
	.heat {
		clip-path: inset(0 100% 0 0);
		transition: clip-path 1500ms cubic-bezier(0.65, 0, 0.35, 1) var(--delay);
	}
	.line {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		width: 1px;
		background: var(--h5);
		box-shadow: 0 0 10px var(--h4);
		opacity: 0;
	}
	.on .heat {
		clip-path: inset(0 0 0 0);
	}
	.on .line {
		animation: pass 1500ms cubic-bezier(0.65, 0, 0.35, 1) var(--delay) both;
	}
	@keyframes pass {
		0% {
			transform: translateX(0);
			opacity: 0;
		}
		8% {
			opacity: 1;
		}
		92% {
			opacity: 1;
		}
		100% {
			transform: translateX(100cqw);
			opacity: 0;
		}
	}
	.on:hover .heat {
		clip-path: inset(0 0 0 100%);
		transition-delay: 0ms;
		transition-duration: 900ms;
	}
	@media (prefers-reduced-motion: reduce) {
		.heat,
		.line {
			transition: none;
			animation: none;
		}
		.line {
			display: none;
		}
	}
</style>
