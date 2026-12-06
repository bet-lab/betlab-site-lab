<script lang="ts">
	// Closing: the one dark room of the page. Two doors, each a place on the shelf. Research holds a
	// specimen; Join is the place that is still vacant.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';
	import { specimens, sprite } from './specimens.js';

	/** Reveal on entry, and let the specimens ride the scroll a little. */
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
			root.style.setProperty('--ride', `${(k * 26).toFixed(1)}px`);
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
	<div class="pair">
		<a class="door" id="research" href="#research">
			<span class="top mono"><span>01</span><span class="go" aria-hidden="true"></span></span>
			<span class="shelf" aria-hidden="true">
				<span class="frame">
					<img src={sprite('city-block')} alt="" width="1024" height="1024" loading="lazy" decoding="async" />
				</span>
			</span>
			<span class="words">
				<span class="name">Research</span>
				<span class="sub">What we study, and how we study it.</span>
			</span>
		</a>
		<a class="door" id="join" href="#join">
			<span class="top mono"><span>02</span><span class="go" aria-hidden="true"></span></span>
			<span class="shelf" aria-hidden="true">
				<span class="frame vacant">
					<span class="mono place">{String(specimens.length + 1).padStart(2, '0')} · vacant</span>
				</span>
			</span>
			<span class="words">
				<span class="name">Join</span>
				<span class="sub">There is room for one more.</span>
			</span>
		</a>
	</div>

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
		<address>
			{lab.school}<br />{lab.university}<br />{lab.city}
		</address>
		<p class="fine mono">
			<span>© 2026 <span class="lab-name">betlab</span></span>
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
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.door {
		position: relative;
		display: grid;
		grid-template-rows: auto 1fr auto;
		min-height: min(66vh, 600px);
		padding: 22px 26px 28px;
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
	.door:nth-child(2) {
		transition-delay: 0.09s, 0.09s, 0s, 0s;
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
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		color: rgba(243, 243, 241, 0.62);
	}
	.go {
		position: relative;
		width: 26px;
		height: 10px;
		transition: width 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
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
		width: 7px;
		height: 7px;
		border-top: 1px solid currentColor;
		border-right: 1px solid currentColor;
		transform: translateY(-50%) rotate(45deg);
	}
	.door:hover .go,
	.door:focus-visible .go {
		width: 46px;
		color: #f3f3f1;
	}

	.shelf {
		display: grid;
		place-items: center;
		padding: 8px 0 20px;
		transform: translate3d(0, var(--ride), 0);
	}
	.frame {
		position: relative;
		display: grid;
		place-items: center;
		width: min(58%, 46vh);
		aspect-ratio: 1;
		transition: transform 0.7s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: contain;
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
	/* Measuring frame: four corner marks, drawn with gradients so there is no extra markup. */
	.frame::before {
		content: '';
		position: absolute;
		inset: 4%;
		--c: rgba(243, 243, 241, 0.85);
		background:
			linear-gradient(var(--c), var(--c)) left top / 16px 1px,
			linear-gradient(var(--c), var(--c)) left top / 1px 16px,
			linear-gradient(var(--c), var(--c)) right top / 16px 1px,
			linear-gradient(var(--c), var(--c)) right top / 1px 16px,
			linear-gradient(var(--c), var(--c)) left bottom / 16px 1px,
			linear-gradient(var(--c), var(--c)) left bottom / 1px 16px,
			linear-gradient(var(--c), var(--c)) right bottom / 16px 1px,
			linear-gradient(var(--c), var(--c)) right bottom / 1px 16px;
		background-repeat: no-repeat;
		opacity: 0;
		transform: scale(1.08);
		transition:
			opacity 0.45s,
			transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.frame.vacant::before,
	.door:hover .frame::before,
	.door:focus-visible .frame::before {
		opacity: 1;
		transform: none;
	}
	.door:hover .frame,
	.door:focus-visible .frame {
		transform: scale(1.045);
	}
	.vacant::after {
		content: '';
		position: absolute;
		left: 4%;
		top: 4%;
		width: 7px;
		height: 7px;
		margin: -3px 0 0 -3px;
		border-radius: 50%;
		background: var(--o1-amber);
		animation: o1-blink 1.6s ease-in-out infinite;
	}
	@keyframes o1-blink {
		0%,
		100% {
			opacity: 1;
			transform: scale(1);
		}
		50% {
			opacity: 0.45;
			transform: scale(1.5);
		}
	}
	.place {
		color: rgba(243, 243, 241, 0.62);
	}

	.words {
		display: grid;
		gap: 10px;
	}
	.name {
		font-size: clamp(40px, 4.6vw, 68px);
		font-weight: 300;
		line-height: 1;
		letter-spacing: -0.035em;
	}
	.sub {
		font-size: 15px;
		line-height: 1.4;
		color: rgba(243, 243, 241, 0.7);
	}

	footer {
		display: grid;
		grid-template-columns: 1.3fr 1fr 1fr;
		gap: 28px;
		margin-top: clamp(64px, 10vh, 104px);
		padding: 28px 0 22px;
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
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin: 28px 0 0;
		/* keep clear of the fixed study badge */
		padding-bottom: 26px;
		font-size: 10px;
		color: rgba(243, 243, 241, 0.6);
	}

	@media (max-width: 719px) {
		.pair {
			grid-template-columns: 1fr;
		}
		.door {
			min-height: 0;
			padding: 18px 18px 22px;
		}
		.frame {
			width: min(62%, 240px);
		}
		footer {
			grid-template-columns: 1fr;
			gap: 22px;
		}
		address {
			justify-self: start;
			text-align: left;
		}
		.fine {
			flex-direction: column;
			gap: 4px;
			padding-bottom: 34px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.frame img,
		.vacant::after {
			animation: none;
		}
		.door {
			transition: none;
		}
	}
</style>
