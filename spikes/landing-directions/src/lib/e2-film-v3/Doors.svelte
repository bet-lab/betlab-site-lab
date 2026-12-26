<script lang="ts">
	// The research areas as doors: one frame for each area, side by side. On a wide window all of them
	// stand in the row and the one under the pointer opens wider; on a small one the strip runs off
	// the right edge and slides sideways. The frames take the height the last window leaves them
	// (`.last` in e2.css). A door shows its area's frame composed upright, so the subject fills it, or
	// the part of the wide one the frame names (Scene.door).
	// When the row comes into view the doors light one after another: the area's line rises over the
	// bare photograph and the colour comes in behind it, as it does on the film. Lit, a door keeps
	// drifting slowly, so the row is never a set of stills.
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';
	import type { Topic } from '#lib/site/topics.js';
	import { getSite, media } from './context.js';
	import { doorFootOf, doorOf, GLOW, inkOf, photo, still } from './film/index.js';
	import Held from './Held.svelte';
	import { nameParts } from './lines.js';
	import { carry, thinned } from './motion.js';
	import { look } from './tone.svelte.js';

	let { items }: { items: Topic[] } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	let lit = $state(false);

	// Reached from the keyboard, a door that stands partly off the strip's edge slides whole into view.
	const show = (e: FocusEvent & { currentTarget: HTMLAnchorElement }) => {
		const door = e.currentTarget;
		const strip = door.closest('ul');
		if (!strip || !door.matches(':focus-visible')) return;
		const gut = parseFloat(getComputedStyle(strip).paddingLeft) || 0;
		const at = door.getBoundingClientRect();
		const box = strip.getBoundingClientRect();
		if (at.left < box.left + gut) strip.scrollBy({ left: at.left - box.left - gut });
		else if (at.right > box.right - gut) strip.scrollBy({ left: at.right - box.right + gut });
	};

	/** What a door shows is asked for again when its area may stand in another version (TRIALS): once the browser has read the
	 *  query, which the page is written out without, and where motion is turned off or on (prob-roof.ts). */
	const again = () => [site.search, prefersReducedMotion.current];
	/** A door's picture, bare or with its reading. */
	const shot = (id: Topic['id'], bare = false) => {
		again();
		const wide = !!doorOf(id);
		return media(bare ? photo(id, !wide) : still(id, wide ? 'l' : 'p'));
	};
	const part = (id: Topic['id']) => {
		again();
		const foot = doorFootOf(id);
		return (foot ? [0.5, foot.at] : doorOf(id))?.map((v) => `${v * 100}%`).join(' ');
	};
	const high = (id: Topic['id']) => {
		again();
		return doorFootOf(id)?.high;
	};

	/** The row lights once, the first time most of it is in view (or at once, without motion). */
	const light: Attachment<HTMLElement> = (el) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
			lit = true;
			return;
		}
		const io = new IntersectionObserver(
			(seen) => {
				if (seen.some((e) => e.isIntersecting)) {
					lit = true;
					io.disconnect();
				}
			},
			{ threshold: 0.45 }
		);
		io.observe(el);
		return () => io.disconnect();
	};
</script>

<ul class="doors" class:lit {@attach thinned} {@attach light}>
	{#each items as topic, i (topic.id)}
		<li style:--ink={inkOf(topic.id)} style:--at="{i * 0.16}s">
			<a
				href={site.to(`research/${topic.slug}/`)}
				onfocus={show}
				onclick={(e) => carry(e, e.currentTarget.querySelector<HTMLElement>('.shot'))}
			>
				<span class="shot">
					<span class="pan" style:--part={part(topic.id)} style:--high={high(topic.id)}>
						<img class="bare" src={shot(topic.id, true)} alt="" loading="lazy" decoding="async" />
						<img class="read" src={shot(topic.id)} alt="" loading="lazy" decoding="async" />
						{#if look.tone === 'b' && GLOW[topic.id] > 0}
							<!-- look b: the coloured thing's light, spilled round it (e2.css) -->
							<span class="read glow" aria-hidden="true">
								<img src={shot(topic.id, true)} alt="" loading="lazy" decoding="async" />
								<img src={shot(topic.id)} alt="" loading="lazy" decoding="async" />
								<img src={shot(topic.id)} alt="" loading="lazy" decoding="async" />
							</span>
						{/if}
					</span>
					<span class="sweep" aria-hidden="true"></span>
				</span>
				<span class="words">
					<strong lang="en"><Held parts={nameParts(topic)} /></strong>
					<span><Held text={topic.about[lang]} /></span>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.doors {
		flex: 1 0 auto;
		display: flex;
		gap: 10px;
	}
	li {
		flex: 1 1 0;
		min-width: 0;
		transition: flex-grow 0.5s var(--ease);
	}
	a {
		display: grid;
		gap: 12px;
	}
	.shot {
		position: relative;
		display: block;
		height: var(--door, 240px);
		overflow: hidden;
		border-radius: 4px;
		background: var(--film-2);
	}
	/* The frame keeps its size while the door opens: more of it comes into view on both sides. */
	.pan {
		position: absolute;
		inset: 0;
	}
	.pan img {
		position: absolute;
		inset: auto 0 0;
		width: 100%;
		height: calc(100% * var(--high, 1));
		object-fit: cover;
		object-position: var(--part, 50% 50%);
	}
	/* The colour waits under the bare photograph until the area's line has passed over it. */
	.read {
		clip-path: inset(100% 0 0 0);
	}
	.sweep {
		position: absolute;
		inset: 0;
		border-top: 1.5px solid var(--ink);
		box-shadow: 0 -10px 24px -14px var(--ink);
		translate: 0 100%;
		opacity: 0;
		pointer-events: none;
		transition:
			translate 1.5s var(--ease) var(--at),
			opacity 0.5s linear calc(var(--at) + 1.15s);
	}
	.lit .read {
		clip-path: inset(0 0 0 0);
	}
	/* (a picture higher than its door is uncovered by the height of the door, so that its edge keeps to the line) */
	.lit .pan > img.read {
		clip-path: inset(calc(100% - 100% / var(--high, 1)) 0 0 0);
	}
	.lit .sweep {
		translate: 0 0;
		opacity: 0;
		animation: brink 1.5s var(--ease) var(--at) both;
	}
	@keyframes brink {
		0% {
			opacity: 0;
		}
		12%,
		70% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	/* Lit, the frame drifts: a slow push and settle, each door on its own beat. */
	.lit .pan {
		animation: drift 16s ease-in-out calc(var(--at) + 1.5s) infinite alternate;
	}
	@keyframes drift {
		from {
			transform: scale(1) translate3d(0, 0, 0);
		}
		to {
			transform: scale(1.045) translate3d(0, -1.2%, 0);
		}
	}
	a:hover .read,
	a:focus-visible .read {
		filter: var(--tone-f,) saturate(1.18) brightness(1.04);
	}
	.doors .read {
		transition:
			clip-path 1.5s var(--ease) var(--at),
			filter 0.3s var(--ease);
	}
	@media (prefers-reduced-motion: reduce) {
		.doors .read,
		.sweep {
			transition: none;
		}
		.lit .sweep {
			animation: none;
		}
		.lit .pan {
			animation: none;
		}
	}
	.words {
		display: grid;
		gap: 3px;
		align-content: start;
	}
	strong {
		font-size: 17px;
		line-height: 1.25;
		font-weight: 480;
		letter-spacing: -0.006em;
		text-decoration: underline transparent;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		transition: text-decoration-color 0.18s var(--ease);
	}
	.words span {
		font-size: 14px;
		line-height: 1.42;
		opacity: 0.74;
	}
	a:hover strong,
	a:focus-visible strong {
		text-decoration-color: currentColor;
	}
	@media (hover: hover) and (min-width: 901px) {
		li:has(a:hover),
		li:has(a:focus-visible) {
			flex-grow: 1.9;
		}
	}
	/* Five doors in a tighter row: the name alone, so the words keep to the room left for them. */
	@media (min-width: 901px) and (max-width: 1180px) {
		.words span {
			display: none;
		}
	}

	/* Too tight for the doors to stand side by side: the strip slides. Its two rows, the frames and
	   their words, are shared by every door, so the frames end on one line whatever the words run to;
	   the frames' row takes the height the window has left. A door is as wide as that height asks,
	   never so wide that the next one does not show. */
	@media (max-width: 900px) {
		.doors {
			display: grid;
			grid-auto-flow: column;
			grid-auto-columns: clamp(30%, calc((100svh - 570px) * 0.56), 46%);
			grid-template-rows: minmax(100px, 1fr) auto;
			margin: -6px calc(-1 * var(--gut));
			padding: 6px var(--gut);
			overflow-x: auto;
			overscroll-behavior-x: contain;
			scroll-snap-type: x proximity;
			scroll-padding-inline: var(--gut);
			scrollbar-width: thin;
			scrollbar-color: color-mix(in oklch, currentColor 32%, transparent) transparent;
		}
		li,
		a {
			grid-row: span 2;
			display: grid;
			grid-template-rows: subgrid;
			gap: 10px;
		}
		li {
			scroll-snap-align: start;
		}
		.shot {
			height: auto;
		}
	}
	/* Under a finger the strip is moved by hand and needs no bar; a mouse keeps a thin one. */
	@media (max-width: 900px) and (pointer: coarse) {
		.doors {
			scrollbar-width: none;
		}
		.doors::-webkit-scrollbar {
			display: none;
		}
	}
	@media (max-width: 599px) {
		.doors {
			grid-auto-columns: clamp(41%, calc((100svh - 505px) * 0.64), 78%);
		}
		strong {
			font-size: 16px;
		}
		.words span {
			display: none;
		}
	}
</style>
