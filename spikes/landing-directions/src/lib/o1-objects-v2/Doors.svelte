<script lang="ts">
	// Closing: the one dark room of the page and its one door. The measuring frame of the stage closes
	// on a last specimen, the city block, and the door leads on to Research.
	import type { Attachment } from 'svelte/attachments';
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
			<span class="name">Research<span class="go" aria-hidden="true"></span></span>
			<span class="sub">What we study, and how we study it.</span>
		</span>
	</a>

	<footer>
		<div class="id">
			<span class="mark">betlab</span>
			<span>{lab.fullName}</span>
		</div>
		<nav aria-label="Index">
			{#each nav as item (item.id)}
				<a href={item.id === 'research' ? '#research' : '#top'}>{item.en}</a>
			{/each}
		</nav>
		<address>
			{lab.school}<br />{lab.university}<br />{lab.city}
		</address>
		<p class="fine mono">
			© 2026 <span class="lab-name">betlab</span>
		</p>
	</footer>
</section>

<style>
	.doors {
		position: relative;
		background: var(--o1-night);
		color: #f3f3f1;
		padding: clamp(84px, 13vh, 132px) var(--o1-gut) 0;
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
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		align-items: end;
		min-height: min(74vh, 660px);
		padding: clamp(26px, 3.4vw, 48px) clamp(26px, 3.4vw, 52px);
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
		align-self: center;
		display: grid;
		justify-items: center;
		gap: 14px;
	}
	.frame {
		position: relative;
		display: grid;
		place-items: center;
		width: min(78%, 54vh, 470px);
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
		gap: 16px;
	}
	.name {
		display: flex;
		align-items: center;
		gap: 0.32em;
		font-size: clamp(48px, 7.4vw, 112px);
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.04em;
	}
	.sub {
		font-size: 16px;
		line-height: 1.4;
		color: rgba(243, 243, 241, 0.7);
	}
	.go {
		position: relative;
		flex: none;
		width: 0.42em;
		height: 0.2em;
		margin-top: 0.08em;
		color: rgba(243, 243, 241, 0.62);
		transition:
			width 0.4s cubic-bezier(0.2, 0.7, 0.2, 1),
			color 0.4s;
	}
	.go::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 50%;
		height: 1px;
		background: currentColor;
	}
	.go::after {
		content: '';
		position: absolute;
		right: 0;
		top: 50%;
		width: 0.1em;
		height: 0.1em;
		border-top: 1px solid currentColor;
		border-right: 1px solid currentColor;
		transform: translateY(-50%) rotate(45deg);
	}
	.door:hover .go,
	.door:focus-visible .go {
		width: 0.62em;
		color: #f3f3f1;
	}

	footer {
		display: grid;
		grid-template-columns: 1.3fr 1fr 1fr;
		gap: 28px;
		margin-top: clamp(64px, 10vh, 104px);
		padding: 28px 0 36px;
		border-top: 1px solid rgba(243, 243, 241, 0.16);
		font-size: 13.5px;
		line-height: 1.55;
		color: rgba(243, 243, 241, 0.72);
	}
	.id {
		display: grid;
		gap: 6px;
		align-content: start;
	}
	.mark {
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.03em;
		color: #f3f3f1;
		line-height: 1;
	}
	footer nav {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 3px 20px;
		align-content: start;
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
		font-style: normal;
		justify-self: end;
		text-align: right;
	}
	/* The lab's name is always written in lower case, also inside an upper-case label.
	   (`.name` is the big door title, so this needs its own class.) */
	.lab-name {
		text-transform: none;
	}
	.fine {
		grid-column: 1 / -1;
		margin: 28px 0 0;
		font-size: 10px;
		color: rgba(243, 243, 241, 0.6);
	}

	@media (max-width: 719px) {
		.door {
			grid-template-columns: 1fr;
			align-items: start;
			gap: 44px;
			min-height: 0;
			padding: 30px 20px 26px;
		}
		.specimen {
			grid-column: 1;
			grid-row: 1;
		}
		.words {
			grid-row: 2;
			gap: 12px;
		}
		.frame {
			width: min(84%, 320px);
		}
		.sub {
			font-size: 15px;
		}
		footer {
			grid-template-columns: 1fr;
			gap: 22px;
		}
		address {
			justify-self: start;
			text-align: left;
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
