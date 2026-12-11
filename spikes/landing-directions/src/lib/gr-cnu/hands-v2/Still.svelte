<script lang="ts">
	// The film standing still: for a visitor who asked for less motion, or when its pictures do not
	// come. The neighbourhood first, then the five places one under another, each a row of its three
	// pictures with the plate's words under them; then the same neighbourhood renovated, from the same
	// roof, and last its dusk sky with who will make that future and the programme's name. A picture
	// that does not arrive leaves its words on the ground.
	import Lines from './Lines.svelte';
	import { FIELDS, FUTURE, OPENING, REVEAL, SITE } from './copy.js';
	import { TALL, WIDE, still } from './media.js';
	import { FIELD_AT } from './timeline.js';

	/** the renovated health centre (pulled back), the renovated neighbourhood, and the sky the camera rose into */
	const CENTRE = 17;
	const AHEAD = 18;
	const END = 19;
	/** The cuts that did not come, by shape: `d3` is the wide cut of still 3, `p3` its upright one. */
	let failed = $state<Record<string, boolean>>({});
	const two = (n: number) => String(n + 1).padStart(2, '0');
</script>

{#snippet picture(at: number, alt: string)}
	<!-- one picture for each shape of screen; the one the screen does not show is never fetched -->
	{#if !failed[`d${at}`]}
		<img class="pic d" src={still(WIDE, at)} {alt} loading="lazy" decoding="async" onerror={() => (failed[`d${at}`] = true)} />
	{/if}
	{#if !failed[`p${at}`]}
		<img class="pic p" src={still(TALL, at)} {alt} loading="lazy" decoding="async" onerror={() => (failed[`p${at}`] = true)} />
	{/if}
{/snippet}

<section class="still" aria-label="다섯 자리의 문제와 바뀌는 모습">
	<div class="place first">
		{@render picture(0, OPENING.alt)}
		<div class="shade low"></div>
		<div class="words low">
			<h1 class="hero"><Lines lines={OPENING.title} /></h1>
			<p class="lead">{OPENING.lead}</p>
		</div>
	</div>
	<ol class="list">
		{#each FIELDS as f, k (f.name)}
			<li class="field" id="field-{k}">
				<h2 class="head">
					<span class="no">{two(k)}</span>
					<span class="name">{f.name}</span>
					<span class="where">{f.place}</span>
				</h2>
				<ol class="cuts">
					{#each f.alts as alt, c (c)}
						<li class:gone-d={failed[`d${FIELD_AT[k] + c}`]} class:gone-p={failed[`p${FIELD_AT[k] + c}`]}>
							<div class="frame">
								{@render picture(FIELD_AT[k] + c, alt)}
							</div>
						</li>
					{/each}
				</ol>
				<div class="says">
					<p class="line was">{f.lines[0]}</p>
					<p class="line">{f.lines[1]}</p>
				</div>
			</li>
		{/each}
	</ol>
	<div class="place centre" class:gone-d={failed[`d${CENTRE}`]} class:gone-p={failed[`p${CENTRE}`]}>
		{@render picture(CENTRE, FUTURE.alts[1])}
	</div>
	<div class="place ahead">
		{@render picture(AHEAD, FUTURE.alts[2])}
		<div class="shade top"></div>
		<div class="words top">
			<h2 class="hero"><Lines lines={FUTURE.title} /></h2>
			<p class="lead"><Lines lines={FUTURE.lead} /></p>
		</div>
	</div>
	<div class="place last">
		{@render picture(END, FUTURE.alts[3])}
		<div class="shade sky"></div>
		<div class="words sky">
			<h2 class="close"><Lines lines={REVEAL.title} /></h2>
			<p class="motto">{SITE.motto}</p>
			<p class="mark">
				<span class="name">{SITE.name}</span>
				<span class="house">{SITE.house}</span>
			</p>
		</div>
	</div>
</section>

<style>
	.still {
		background: var(--ground);
	}
	.place {
		position: relative;
		height: 100svh;
		min-height: 520px;
		overflow: hidden;
		background: #2b3036;
	}
	.pic {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.place .pic {
		position: absolute;
		inset: 0;
	}
	.pic.p {
		display: none;
	}
	.shade {
		position: absolute;
		inset: 0;
	}
	.shade.low {
		background:
			linear-gradient(to bottom, rgb(9 11 13 / 0.5), rgb(9 11 13 / 0) 28%),
			radial-gradient(85% 90% at 2% 96%, rgb(9 11 13 / 0.78), rgb(9 11 13 / 0.5) 38%, rgb(9 11 13 / 0) 72%);
	}
	.shade.top {
		background:
			linear-gradient(to bottom, rgb(9 11 13 / 0.45), rgb(9 11 13 / 0) 26%),
			radial-gradient(80% 75% at 0% 12%, rgb(9 13 20 / 0.62), rgb(9 13 20 / 0.36) 40%, rgb(9 13 20 / 0) 72%);
	}
	.shade.sky {
		background:
			linear-gradient(to bottom, rgb(9 11 13 / 0.45), rgb(9 11 13 / 0) 26%),
			radial-gradient(70% 60% at 50% 26%, rgb(14 24 40 / 0.46), rgb(14 24 40 / 0) 70%);
	}
	.words {
		position: absolute;
		text-shadow: 0 1px 2px rgb(5 7 9 / 0.35), 0 1px 18px rgb(5 7 9 / 0.5);
	}
	.words.low {
		left: var(--pad);
		bottom: 11svh;
		width: min(46vw, 640px);
	}
	.words.top {
		left: var(--pad);
		top: calc(var(--head-h) + 6svh);
		width: min(46vw, 640px);
	}
	.words.sky {
		left: 50%;
		top: calc(var(--head-h) + 10svh);
		width: min(80vw, 760px);
		transform: translateX(-50%);
		text-align: center;
	}
	.hero {
		font-size: var(--fs-hero);
	}
	.hero :global(.ln),
	.close :global(.ln) {
		white-space: nowrap;
	}
	.lead {
		margin-top: 18px;
		max-width: 30em;
		color: rgb(238 240 241 / 0.9);
	}
	.close {
		font-size: var(--fs-reveal);
	}
	.motto {
		margin-top: 14px;
		color: rgb(238 240 241 / 0.88);
	}
	.mark {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		margin-top: 30px;
	}
	.mark .name {
		font-size: 20px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.mark .house {
		font-size: var(--fs-small);
		color: rgb(238 240 241 / 0.82);
	}

	.list {
		list-style: none;
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(56px, 8vw, 112px) var(--pad);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: clamp(56px, 7vw, 104px);
	}
	.field {
		min-width: 0;
	}
	.head {
		display: flex;
		align-items: baseline;
		gap: 12px;
		font-size: var(--fs-head);
		padding-bottom: 14px;
		border-bottom: 1px solid var(--rule);
	}
	.no {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--glow);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}
	.where {
		margin-left: auto;
		font-size: var(--fs-small);
		font-weight: var(--fw-body);
		color: var(--ink-3);
		letter-spacing: 0;
	}
	.cuts {
		list-style: none;
		padding: 0;
		margin-top: 24px;
		display: grid;
		/* one column per cut that came, so a missing cut leaves no empty place */
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		gap: clamp(14px, 1.8vw, 28px);
	}
	.frame {
		aspect-ratio: 16 / 10;
		overflow: hidden;
		background: var(--ground-2);
	}
	/* a picture that did not come for this shape of screen folds its cut away (and a place that is
	   not a cut, its frame); the words under the cuts stay */
	.gone-d {
		display: none;
	}
	/* under the three pictures, the problem and then how the place changes */
	.says {
		margin-top: 16px;
		max-width: 46em;
	}
	.line {
		font-size: var(--fs-small);
		line-height: 1.65;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.line.was {
		color: var(--ink-3);
	}
	.line + .line {
		margin-top: 4px;
	}
	@media (max-aspect-ratio: 1/1) {
		.pic.d {
			display: none;
		}
		.pic.p {
			display: block;
		}
		.words.low,
		.words.top,
		.words.sky {
			left: var(--pad);
			right: var(--pad);
			width: auto;
			transform: none;
			text-align: left;
		}
		.mark {
			align-items: flex-start;
		}
		.close {
			font-size: 22px;
		}
		.motto {
			font-size: 14px;
		}
		.head {
			flex-wrap: wrap;
			row-gap: 2px;
		}
		.where {
			margin-left: 0;
			flex-basis: 100%;
		}
		/* the three cuts of a place side by side, swiped */
		.cuts {
			grid-auto-columns: minmax(78vw, 1fr);
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			margin: 24px calc(-1 * var(--pad)) 0;
			padding: 0 var(--pad) 8px;
			scroll-padding: 0 var(--pad);
		}
		.cuts li {
			scroll-snap-align: start;
		}
		.frame {
			aspect-ratio: 4 / 5;
		}
		.gone-d {
			display: block;
		}
		.gone-p {
			display: none;
		}
	}
	@media (max-width: 720px) {
		.head {
			font-size: 22px;
		}
	}
</style>
