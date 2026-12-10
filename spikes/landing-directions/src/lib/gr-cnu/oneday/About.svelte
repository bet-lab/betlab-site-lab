<script lang="ts">
	// The morning after: what the programme is, in two short paragraphs and one door to the
	// curriculum, and under it the day once more as a band of its hours — the colour each hour took,
	// its clock and its problem — each a way back up to that hour of the day.
	import Lines from './Lines.svelte';
	import { ABOUT, CLOCK, SCENES, clockText } from './copy.js';
	import { PAINT, colours } from './timeline.js';

	const band = SCENES.map((s, k) => ({
		name: s.name,
		clock: clockText(CLOCK[k][0], CLOCK[k][1]),
		from: colours(PAINT[k]).ground,
		to: colours(PAINT[k + 1]).ground
	}));
</script>

<section class="about" id="about" aria-labelledby="about-title">
	<div class="top">
		<h2 id="about-title"><Lines lines={ABOUT.title} /></h2>
		<div class="body">
			{#each ABOUT.body as p (p)}<p>{p}</p>{/each}
			<a class="door under" href={ABOUT.door.href}>{ABOUT.door.label}</a>
		</div>
	</div>
	<nav class="day" aria-label="다시 보는 하루">
		<h3>다시 보는 하루</h3>
		<ol>
			{#each band as h, k (h.name)}
				<li>
					<a href="#hour-{k + 1}">
						<span class="sw" style="background:linear-gradient(90deg, {h.from}, {h.to})" aria-hidden="true"></span>
						<span class="clock">{h.clock}</span>
						<span class="what">{h.name}</span>
					</a>
				</li>
			{/each}
		</ol>
	</nav>
</section>

<style>
	.about {
		max-width: var(--max);
		margin: 0 auto;
		box-sizing: border-box;
		padding: clamp(88px, 11vw, 160px) var(--pad) clamp(64px, 8vw, 112px);
	}
	.top {
		display: grid;
		grid-template-columns: 7fr 5fr;
		gap: clamp(40px, 6vw, 96px);
		align-items: start;
	}
	h2 {
		font-size: var(--fs-head);
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 16px;
		max-width: 34em;
	}
	.door {
		align-self: flex-start;
		margin-top: 12px;
		font-weight: var(--fw-ui);
		padding: 8px 0;
	}
	.day {
		margin-top: clamp(64px, 8vw, 112px);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--ink-2);
		margin-bottom: 18px;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(6, 1fr);
	}
	li a {
		display: flex;
		flex-direction: column;
		gap: 2px;
		text-decoration: none;
		padding-bottom: 8px;
	}
	.sw {
		display: block;
		height: 28px;
		margin-bottom: 12px;
		transform-origin: bottom;
		transition: transform 200ms ease;
	}
	li a:hover .sw {
		transform: scaleY(1.4);
	}
	li a:hover .what {
		text-decoration: underline;
		text-underline-offset: 0.3em;
		text-decoration-thickness: 1px;
	}
	.clock {
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
		letter-spacing: 0.01em;
	}
	.what {
		font-weight: var(--fw-item);
		font-size: var(--fs-small);
		padding-right: 12px;
	}
	@media (max-width: 860px) {
		.top {
			grid-template-columns: 1fr;
		}
		ol {
			grid-template-columns: repeat(3, 1fr);
			row-gap: 20px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sw {
			transition: none;
		}
		li a:hover .sw {
			transform: none;
		}
	}
	@media (pointer: coarse) {
		li a {
			min-height: 44px;
		}
		.door {
			padding: 12px 0;
		}
	}
</style>
