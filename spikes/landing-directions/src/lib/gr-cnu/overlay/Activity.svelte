<script lang="ts">
	// 활동: 운영자가 올린 사진 기록이 가로로 넘어가는 띠. 다음 사진이 걸쳐 보인다.
	import { activity } from './copy.js';
	import Shot from './Shot.svelte';

	let strip: HTMLElement | undefined = $state();
	let atStart = $state(true);
	let atEnd = $state(false);
	let progress = $state(0);

	function read() {
		if (!strip) return;
		const max = strip.scrollWidth - strip.clientWidth;
		atStart = strip.scrollLeft < 8;
		atEnd = strip.scrollLeft > max - 8;
		progress = max > 0 ? strip.scrollLeft / max : 0;
	}

	function step(dir: 1 | -1) {
		if (!strip) return;
		const card = strip.querySelector('li');
		const width = card ? card.getBoundingClientRect().width + 20 : strip.clientWidth * 0.8;
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		strip.scrollBy({ left: dir * width, behavior: calm ? 'auto' : 'smooth' });
	}

	$effect(() => {
		if (!strip) return;
		const el = strip;
		read();
		el.addEventListener('scroll', read, { passive: true });
		const observer = new ResizeObserver(read);
		observer.observe(el);
		return () => {
			el.removeEventListener('scroll', read);
			observer.disconnect();
		};
	});
</script>

<section id="activity" class="activity" aria-labelledby="activity-title">
	<div class="head">
		<div>
			<h2 id="activity-title">{activity.title}</h2>
			<p>{activity.lead}</p>
		</div>
		<div class="controls">
			<button type="button" aria-label={activity.prev} disabled={atStart} onclick={() => step(-1)}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
			</button>
			<button type="button" aria-label={activity.next} disabled={atEnd} onclick={() => step(1)}>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
			</button>
		</div>
	</div>

	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<ul class="strip" bind:this={strip} tabindex="0" aria-label={activity.stripLabel}>
		{#each activity.items as item (item.title)}
			<li>
				<Shot photo={item.photo} />
				<div class="meta">
					<span class="when"><time datetime={item.date.replaceAll('.', '-')}>{item.date}</time><span class="kind">{item.kind}</span></span>
					<h3>{item.title}</h3>
					<p>{item.line}</p>
				</div>
			</li>
		{/each}
	</ul>
	<div class="track" aria-hidden="true"><span style:transform="translateX({progress * 400}%)"></span></div>
</section>

<style>
	.activity {
		background: var(--paper-2);
		padding: clamp(64px, 8vw, 120px) 0 clamp(64px, 8vw, 112px);
		scroll-margin-top: var(--header);
	}
	.head {
		max-width: calc(var(--max) + var(--gutter) * 2);
		margin-inline: auto;
		padding-inline: var(--gutter);
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 3.5vw, 52px);
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: -0.035em;
	}
	.head p {
		margin: 12px 0 0;
		font-size: clamp(15px, 1.15vw, 16.5px);
		line-height: 1.7;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}
	.controls {
		display: flex;
		gap: 8px;
	}
	.controls button {
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
		border: 1px solid var(--ink);
		border-radius: 50%;
		background: none;
		color: var(--ink);
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			color 0.2s ease,
			opacity 0.2s ease;
	}
	.controls button:hover:not(:disabled) {
		background: var(--ink);
		color: #fff;
	}
	.controls button:disabled {
		opacity: 0.28;
		cursor: default;
	}
	.controls svg {
		width: 22px;
		height: 22px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.strip {
		--side: max(var(--gutter), calc((100vw - var(--max)) / 2));
		margin: clamp(28px, 3.4vw, 48px) 0 0;
		padding: 0 var(--side);
		list-style: none;
		display: flex;
		gap: 20px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scroll-padding-inline: var(--side);
		scrollbar-width: none;
		overscroll-behavior-x: contain;
	}
	.strip::-webkit-scrollbar {
		display: none;
	}
	.strip li {
		flex: 0 0 min(78vw, 124svh, 880px);
		scroll-snap-align: start;
	}
	.meta {
		padding-top: 16px;
		max-width: 34em;
	}
	.when {
		display: flex;
		gap: 12px;
		font-size: 14px;
		color: var(--ink-2);
	}
	time {
		font-variant-numeric: tabular-nums;
	}
	.kind {
		font-weight: 600;
		color: var(--ink);
	}
	h3 {
		margin: 6px 0 0;
		font-size: clamp(19px, 1.7vw, 24px);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.35;
	}
	.meta p {
		margin: 4px 0 0;
		font-size: 15px;
		line-height: 1.65;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}
	.track {
		margin: clamp(24px, 3vw, 40px) max(var(--gutter), calc((100vw - var(--max)) / 2)) 0;
		height: 2px;
		background: var(--line);
		overflow: hidden;
	}
	.track span {
		display: block;
		width: 20%;
		height: 100%;
		background: var(--ink);
	}

	@media (max-width: 899px) {
		.controls {
			display: none;
		}
		.strip {
			gap: 12px;
		}
		.strip li {
			flex-basis: 84vw;
		}
		.strip :global(.shot) {
			--spot-size: 12px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.controls button {
			transition: none;
		}
	}
</style>
