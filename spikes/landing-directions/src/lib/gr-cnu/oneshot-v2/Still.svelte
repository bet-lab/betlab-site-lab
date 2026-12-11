<script lang="ts">
	// The walk standing still: for a visitor who asked for less motion, or when its pictures do not
	// come. The places the camera stops stand one under another, each with its words: the opening,
	// the five problems, the neighbourhood at dusk as it is and as it is renovated, and last, on the
	// ground, who the programme trains. A picture that does not arrive leaves its words on the ground.
	import Lines from './Lines.svelte';
	import { FUTURE, OPENING, REVEAL, SCENES, SITE, WHOLE } from './copy.js';
	import { onMount } from 'svelte';
	import { TALL, WIDE, ending, still } from './media.js';

	/**
	 * The still each place shows: the opening lane, the five problems, the neighbourhood at dusk, the
	 * same neighbourhood renovated.
	 */
	const AT = [0, 1, 4, 5, 6, 7, 8, 9];
	let lost = $state<Record<number, boolean>>({});
	/** The renovated neighbourhood the walk ends on, known only in the browser (see `ending`). */
	let whole = $state(false);
	onMount(() => (whole = ending.whole));
</script>

{#snippet picture(k: number, alt: string)}
	<!-- one picture for each shape of screen; the one the screen does not show is never fetched -->
	{#if !lost[k]}
		<img
			class="pic d"
			src={still(WIDE, AT[k], whole)}
			{alt}
			loading="lazy"
			decoding="async"
			onerror={() => (lost[k] = true)}
		/>
		<img class="pic p" src={still(TALL, AT[k], whole)} {alt} loading="lazy" decoding="async" onerror={() => (lost[k] = true)} />
	{/if}
{/snippet}

<section class="still" aria-label="골목에서 동네까지">
	<div class="place first">
		{@render picture(0, OPENING.alt)}
		<div class="shade"></div>
		<div class="words">
			<h1 class="hero"><Lines lines={OPENING.title} /></h1>
			<p class="line">{OPENING.lead}</p>
		</div>
	</div>
	<ol class="list">
		{#each SCENES as s, i (s.name)}
			<li class="row" id="walk-{i + 1}">
				<div class="frame">{@render picture(i + 1, s.alt)}</div>
				<div class="text">
					<h2><Lines lines={s.title} /></h2>
					<p class="line">{s.line}</p>
				</div>
			</li>
		{/each}
	</ol>
	<div class="place">
		{@render picture(6, WHOLE.alt)}
		<div class="shade"></div>
		<div class="words">
			<h2><Lines lines={WHOLE.title} /></h2>
			<p class="line">{WHOLE.line}</p>
		</div>
	</div>
	<div class="place">
		{@render picture(7, FUTURE.alt)}
		<div class="shade"></div>
		<div class="words">
			<h2><Lines lines={FUTURE.title} /></h2>
			<p class="line">{FUTURE.line}</p>
		</div>
	</div>
	<div class="last">
		<h2 class="big"><Lines lines={REVEAL.title} /></h2>
		<p class="mark">
			<span class="name">{SITE.name}</span>
			<span class="motto">{SITE.motto}</span>
			<span class="house">{SITE.house}</span>
		</p>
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
		background: #1c2733;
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
		background:
			linear-gradient(to bottom, rgb(7 12 19 / 0.55), rgb(7 12 19 / 0) 30%),
			radial-gradient(75% 85% at 4% 22%, rgb(7 12 19 / 0.62), rgb(7 12 19 / 0) 66%);
	}
	.words {
		position: absolute;
		left: var(--pad);
		top: calc(var(--head-h) + 10svh);
		width: min(44vw, 600px);
		text-shadow: 0 1px 18px rgb(5 9 14 / 0.45);
	}
	.hero {
		font-size: var(--fs-hero);
	}
	.big {
		font-size: var(--fs-reveal);
	}
	h2 {
		font-size: var(--fs-scene);
	}
	.line {
		margin-top: 16px;
		max-width: 30em;
		color: rgb(238 240 242 / 0.88);
	}
	.mark {
		margin-top: 26px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		font-size: 18px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.motto {
		margin-top: 6px;
		color: rgb(238 240 242 / 0.88);
	}
	.house {
		margin-top: 6px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	/* the reveal on the ground, after the renovated neighbourhood */
	.last {
		padding: clamp(72px, 10vw, 144px) var(--pad) clamp(56px, 8vw, 112px);
		max-width: var(--max);
		margin: 0 auto;
	}
	.list {
		list-style: none;
		padding: clamp(56px, 8vw, 112px) var(--pad);
		display: grid;
		gap: clamp(48px, 7vw, 96px);
		max-width: var(--max);
		margin: 0 auto;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: clamp(20px, 4vw, 56px);
		align-items: end;
	}
	.frame {
		aspect-ratio: 16 / 9;
		background: #1c2733;
		overflow: hidden;
	}
	@media (max-aspect-ratio: 1/1) {
		.pic.d {
			display: none;
		}
		.pic.p {
			display: block;
		}
		.words {
			width: auto;
			right: var(--pad);
		}
		.row {
			grid-template-columns: minmax(0, 1fr);
			align-items: start;
		}
		.frame {
			aspect-ratio: 4 / 5;
		}
	}
</style>
