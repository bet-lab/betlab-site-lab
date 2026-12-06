<script lang="ts">
	// Closing: the one dark room of the page and its one door. The measuring frame of the stage closes
	// on a last specimen, the city block, and the door leads on to Research.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';
	import { specimens, sprite } from './specimens.js';

	const block = specimens.find((s) => s.id === 'city-block')!;

	/** Reveal on entry, and let the specimen ride the scroll a little inside its frame. */
	const enter: Attachment<HTMLElement> = (root) => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduce) {
			root.classList.add('in');
			return;
		}
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					root.classList.add('in');
					io.disconnect();
				}
			},
			{ threshold: 0.22 }
		);
		io.observe(root);
		let raf = 0;
		const update = () => {
			raf = 0;
			const r = root.getBoundingClientRect();
			const k = Math.min(1, Math.max(-1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
			root.style.setProperty('--ride', `${(k * 18).toFixed(1)}px`);
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			io.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	};
</script>

<section class="doors" id="doors" data-tone="dark" {@attach enter}>
	<a class="door" id="research" href="#research">
		<span class="specimen" aria-hidden="true">
			<span class="frame">
				<img src={sprite('city-block')} alt="" width="1024" height="1024" loading="lazy" decoding="async" />
			</span>
			<span class="label mono">{block.name}<span class="dim">{block.kind}</span></span>
		</span>
		<span class="words">
			<span class="name">Research</span>
			<span class="sub">What we study, and how we study it.</span>
		</span>
	</a>

	<footer>
		<div class="id">
			<span class="mark"><Wordmark size="xs" label="betlab" /></span>
			<span>{lab.fullName}</span>
		</div>
		<nav aria-label="Index">
			{#each nav as item (item.id)}
				<a href={item.id === 'research' ? '#research' : '#top'}>{item.en}</a>
			{/each}
		</nav>
		<address>{lab.school}, {lab.university}, {lab.city}</address>
		<p class="fine mono">
			© 2026 <span class="lab-name">betlab</span>
		</p>
	</footer>
</section>

<style>
	/* The closing room is exactly one screen tall, so at the very end of the page the door and the
	   footer are both whole on screen: the door takes the height the footer leaves, and the specimen
	   frame fits the room left in the door (a size container, see .specimen). */
	.doors {
		--top: calc(64px + clamp(16px, 3vh, 36px));
		--pad: clamp(26px, 3.4vw, 48px);
		position: relative;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		height: 100vh;
		height: 100svh;
		min-height: 320px;
		background: var(--o1-night);
		color: #f3f3f1;
		padding: var(--top) var(--o1-gut) 0;
		--ride: 0px;
	}
	.mono {
		font-family: var(--o1-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-weight: 450;
	}
	/* One door across the room: the words sit low on the left, the last specimen floats on the right
	   inside the measuring frame. */
	.door {
		position: relative;
		flex: 1 1 0;
		min-height: 0;
		container-type: inline-size;
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		grid-template-rows: minmax(0, 1fr);
		align-items: end;
		padding: var(--pad) clamp(26px, 3.4vw, 52px);
		border: 1px solid rgba(243, 243, 241, 0.16);
		color: inherit;
		text-decoration: none;
		overflow: hidden;
		opacity: 0;
		transform: translate3d(0, 28px, 0);
		transition:
			opacity 0.9s cubic-bezier(0.2, 0.7, 0.2, 1),
			transform 0.9s cubic-bezier(0.2, 0.7, 0.2, 1),
			background 0.4s,
			border-color 0.4s;
	}
	.doors:global(.in) .door {
		opacity: 1;
		transform: none;
	}
	.door:hover,
	.door:focus-visible {
		background: #1a1b1e;
		border-color: rgba(243, 243, 241, 0.34);
	}
	.door:focus-visible {
		outline: 2px solid #f3f3f1;
		outline-offset: 3px;
	}

	.specimen {
		grid-column: 2;
		grid-row: 1;
		align-self: stretch;
		container-type: size;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 14px;
	}
	.frame {
		position: relative;
		display: grid;
		place-items: center;
		/* the label under the frame takes 28 px of the container's height */
		width: min(78cqw, calc(100cqh - 28px), 470px);
		aspect-ratio: 1;
		transition: transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	/* The model rides the scroll inside the frame; the frame and its label stay put. */
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		translate: 0 var(--ride);
		animation: o1-hover 7s ease-in-out infinite;
	}
	@keyframes o1-hover {
		0%,
		100% {
			transform: translate3d(0, -5px, 0);
		}
		50% {
			transform: translate3d(0, 6px, 0);
		}
	}
	/* Measuring frame: four corner marks drawn with gradients, and the amber point the stage's reticle
	   carries. It closes on the specimen once the room is in view. */
	.frame::before {
		content: '';
		position: absolute;
		inset: 2%;
		--c: rgba(243, 243, 241, 0.85);
		background:
			linear-gradient(var(--c), var(--c)) left top / 18px 1px,
			linear-gradient(var(--c), var(--c)) left top / 1px 18px,
			linear-gradient(var(--c), var(--c)) right top / 18px 1px,
			linear-gradient(var(--c), var(--c)) right top / 1px 18px,
			linear-gradient(var(--c), var(--c)) left bottom / 18px 1px,
			linear-gradient(var(--c), var(--c)) left bottom / 1px 18px,
			linear-gradient(var(--c), var(--c)) right bottom / 18px 1px,
			linear-gradient(var(--c), var(--c)) right bottom / 1px 18px;
		background-repeat: no-repeat;
		opacity: 0;
		transform: scale(1.14);
		transition:
			opacity 0.5s 0.35s,
			transform 0.9s 0.35s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.frame::after {
		content: '';
		position: absolute;
		left: 2%;
		top: 2%;
		width: 7px;
		height: 7px;
		margin: -3px 0 0 -3px;
		border-radius: 50%;
		background: var(--o1-amber);
		opacity: 0;
		transition: opacity 0.4s 1.05s;
	}
	.doors:global(.in) .frame::before {
		opacity: 1;
		transform: none;
	}
	.doors:global(.in) .frame::after {
		opacity: 1;
	}
	.door:hover .frame,
	.door:focus-visible .frame {
		transform: scale(1.04);
	}
	.label {
		display: flex;
		gap: 10px;
		color: rgba(243, 243, 241, 0.86);
	}
	.dim {
		color: rgba(243, 243, 241, 0.6);
	}

	.words {
		grid-column: 1;
		grid-row: 1;
		display: grid;
		gap: 26px;
	}
	/* The door reads as a link by its own word: a thin rule under it that brightens with the panel. */
	.name {
		justify-self: start;
		/* never wider than its column (5/11 of the door): "Research" is about 3.7em wide */
		font-size: clamp(32px, min(max(48px, 7.4vw), 10.5cqw), 112px);
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.04em;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.14em;
		text-decoration-color: rgba(243, 243, 241, 0.32);
		transition: text-decoration-color 0.4s;
	}
	.door:hover .name,
	.door:focus-visible .name {
		text-decoration-color: rgba(243, 243, 241, 0.9);
	}
	.sub {
		font-size: 16px;
		line-height: 1.4;
		text-wrap: balance;
		color: rgba(243, 243, 241, 0.7);
	}

	/* Low footer: name and index on one row, address and copyright on the next. */
	footer {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: baseline;
		gap: 10px 28px;
		margin-top: clamp(14px, 2.4vh, 24px);
		padding: 20px 0 22px;
		border-top: 1px solid rgba(243, 243, 241, 0.16);
		font-size: 13px;
		line-height: 1.5;
		color: rgba(243, 243, 241, 0.72);
	}
	.id {
		display: flex;
		align-items: baseline;
		gap: 12px;
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.mark {
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 19px;
		padding-bottom: 3px;
		color: #f3f3f1;
	}
	.mark :global(svg) {
		height: var(--wordmark-xs);
	}
	footer nav {
		grid-column: 2 / -1;
		justify-self: end;
		display: flex;
		flex-wrap: wrap;
		gap: 4px 20px;
	}
	footer a {
		color: inherit;
		text-decoration: none;
	}
	footer a:hover,
	footer a:focus-visible {
		color: #f3f3f1;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	footer a:focus-visible {
		outline: 2px solid #f3f3f1;
		outline-offset: 2px;
	}
	address {
		grid-column: 1 / 3;
		font-style: normal;
	}
	/* The lab's name is always written in lower case, also inside an upper-case label.
	   (`.name` is the big door title, so this needs its own class.) */
	.lab-name {
		text-transform: none;
	}
	.fine {
		grid-column: 3;
		margin: 0;
		font-size: 10px;
		color: rgba(243, 243, 241, 0.6);
	}
	/* A phone held sideways (any width): the door keeps words and specimen side by side — stacked, the
	   specimen would have no height left — with less padding, and the footer is one row without the
	   index (the menu has it). */
	@media (max-height: 520px) and (orientation: landscape) {
		.doors {
			--top: 76px;
			--pad: 16px;
		}
		footer {
			grid-template-columns: auto 1fr auto;
			padding: 14px 0 16px;
		}
		footer nav {
			display: none;
		}
		address {
			grid-column: 2;
		}
	}
	/* ...and under 720 px wide the address takes its own line under the name and the copyright. */
	@media (max-height: 520px) and (orientation: landscape) and (max-width: 719px) {
		footer {
			grid-template-columns: 1fr auto;
			gap: 4px 16px;
			padding: 12px 0 14px;
		}
		.fine {
			grid-column: 2;
			grid-row: 1;
		}
		address {
			grid-column: 1 / -1;
		}
	}

	@media (max-width: 719px) and (orientation: portrait) {
		.doors {
			--top: 80px;
		}
		.door {
			grid-template-columns: 1fr;
			grid-template-rows: minmax(0, 1fr) auto;
			align-items: start;
			gap: 30px;
			padding: 30px 20px 26px;
		}
		.specimen {
			grid-column: 1;
			grid-row: 1;
		}
		.words {
			grid-row: 2;
			gap: 20px;
		}
		.name {
			font-size: 48px;
		}
		.frame {
			width: min(84cqw, calc(100cqh - 28px), 320px);
		}
		.sub {
			font-size: 15px;
		}
		/* phone: name and copyright on one row, the address under them; the index is in the menu */
		footer {
			grid-template-columns: 1fr auto;
			gap: 8px 16px;
			padding: 18px 0 20px;
		}
		.id {
			flex-wrap: wrap;
			gap: 4px 10px;
		}
		footer nav {
			display: none;
		}
		.fine {
			grid-column: 2;
			grid-row: 1;
		}
		address {
			grid-column: 1 / -1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.frame img {
			animation: none;
		}
		.door,
		.frame::before,
		.frame::after {
			transition: none;
		}
	}
</style>
