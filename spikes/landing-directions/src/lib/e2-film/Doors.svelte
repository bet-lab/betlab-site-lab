<script lang="ts">
	// The research areas as doors: one strip of each area's frame, side by side. On a wide window all
	// of them stand in the row and the one under the pointer opens wider; on a small one the strip
	// runs off the right edge and slides sideways. The frames take the height the last window leaves
	// them (`.last` in e2.css). A door's frame is the same frame its page opens with.
	import type { Topic } from '#lib/site/topics.js';
	import { getSite, media } from './context.js';
	import { scenes, still } from './film/index.js';
	import { carry, thinned } from './motion.js';

	let { items }: { items: Topic[] } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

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
</script>

<ul class="doors" {@attach thinned}>
	{#each items as topic (topic.id)}
		{@const f = scenes[topic.id]}
		<li>
			<a
				href={site.to(`research/${topic.slug}/`)}
				onfocus={show}
				onclick={(e) => carry(e, e.currentTarget.querySelector<HTMLElement>('.shot'))}
			>
				<span class="shot">
					<img
						src={media(still(topic.id, 'l'))}
						alt=""
						loading="lazy"
						decoding="async"
						style:--fx="{f.focusTall[0] * 100}%"
						style:--fy="{f.focusTall[1] * 100}%"
					/>
				</span>
				<span class="words">
					<strong lang="en">{topic.name}</strong>
					<span>{topic.about[lang]}</span>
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
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--fx) var(--fy);
		transition: scale 0.7s var(--ease);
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
	a:hover img,
	a:focus-visible img {
		scale: 1.03;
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
