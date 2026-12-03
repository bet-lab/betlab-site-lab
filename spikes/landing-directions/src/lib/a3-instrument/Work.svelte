<script lang="ts">
	// Projects and software as an instrument rack: a ruler draws across, then four software
	// channels (each with a live trace) and three project slots that read "no signal" until the
	// lab's projects are published.
	import { software } from '#lib/content.js';
	import Glyph, { type GlyphKind } from './Glyph.svelte';
	import { inview } from './inview.js';

	let { reduced }: { reduced: boolean } = $props();
	let seen = $state(false);
	const on = $derived(seen || reduced);
	const kinds: GlyphKind[] = ['loop', 'wave', 'band', 'ladder'];
	const ticks = Array.from({ length: 61 }, (_, i) => i);
</script>

<section class="work" class:on aria-labelledby="work-title" {@attach inview(() => (seen = true))}>
	<div class="inner">
		<div class="ruler" aria-hidden="true">
			{#each ticks as t (t)}
				<span class="tick" class:major={t % 10 === 0} style:--t={t}></span>
			{/each}
		</div>
		<header class="head">
			<p class="eyebrow"><span class="num">05</span> Projects · Software</p>
			<h2 id="work-title">The same models, run on real systems and shared as open tools.</h2>
		</header>

		<div id="software" class="rack">
			<p class="rack-label"><span>Software</span><span class="m">4 channels · open source</span></p>
			<ul class="channels">
				{#each software as name, i (name)}
					<li class="ch" style:--i={i}>
						<a href="https://bet-lab.github.io/{name}/">
							<span class="ch-top"><span class="ch-n">CH {String(i + 1).padStart(2, '0')}</span><span class="ch-live">Docs ↗</span></span>
							<span class="ch-glyph"><Glyph kind={kinds[i]} {on} /></span>
							<span class="ch-name">{name}</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>

		<div id="projects" class="rack">
			<p class="rack-label"><span>Projects</span><span class="m">Placeholder · to be published</span></p>
			<ul class="slots">
				{#each [1, 2, 3] as n (n)}
					<li class="slot">
						<span class="ch-top"><span class="ch-n">Slot {String(n).padStart(2, '0')}</span><span class="ph">placeholder</span></span>
						<span class="ch-glyph flat"><Glyph kind="flat" {on} /></span>
						<span class="no">No signal — project not yet listed</span>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<style>
	.work {
		position: relative;
		z-index: 2;
		background: var(--a-canvas);
		border-top: 1px solid var(--a-rule);
	}
	.inner {
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px 120px;
	}
	.ruler {
		position: relative;
		height: 28px;
		margin-bottom: 72px;
	}
	.tick {
		position: absolute;
		top: 0;
		left: calc(var(--t) / 60 * 100%);
		width: 1px;
		height: 8px;
		background: rgba(169, 196, 255, 0.35);
		transform: scaleY(0);
		transform-origin: top;
		transition: transform 0.5s cubic-bezier(0.22, 0.61, 0.36, 1);
		transition-delay: calc(var(--t) * 12ms);
	}
	.tick.major {
		height: 16px;
		background: rgba(169, 196, 255, 0.7);
	}
	.on .tick {
		transform: scaleY(1);
	}
	.eyebrow {
		margin: 0 0 16px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	.num {
		color: var(--a-heat);
		margin-right: 8px;
	}
	h2 {
		max-width: 640px;
		margin: 0;
		font: 400 36px/42px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
	}
	.head {
		margin-bottom: 64px;
	}
	.rack {
		margin-top: 40px;
		scroll-margin-top: 96px;
	}
	.rack-label {
		display: flex;
		justify-content: space-between;
		margin: 0 0 12px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-text);
	}
	.rack-label .m {
		color: var(--a-muted);
	}
	ul {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--a-rule);
		border-left: 1px solid var(--a-rule);
	}
	.channels {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.slots {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.ch,
	.slot {
		border-right: 1px solid var(--a-rule);
		border-bottom: 1px solid var(--a-rule);
	}
	.ch a,
	.slot {
		display: grid;
		gap: 14px;
		padding: 18px 20px 22px;
		text-decoration: none;
		color: inherit;
	}
	.ch a {
		background: rgba(255, 255, 255, 0);
		transition: background 0.2s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.ch a:hover {
		background: rgba(255, 255, 255, 0.03);
	}
	.ch-top {
		display: flex;
		justify-content: space-between;
		font: 400 11px/16px var(--a-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	.ch-live {
		color: var(--a-secondary);
	}
	.ch a:hover .ch-live {
		color: var(--a-heat);
	}
	.ch-glyph {
		display: block;
		padding: 8px 0;
		border-top: 1px dashed rgba(255, 255, 255, 0.07);
		border-bottom: 1px dashed rgba(255, 255, 255, 0.07);
	}
	.ch-glyph.flat {
		height: 36px;
		overflow: hidden;
		display: flex;
		align-items: center;
		opacity: 0.8;
	}
	.ch-name {
		font: 400 20px/28px var(--a-sans);
		color: var(--a-text);
	}
	.ph {
		color: var(--a-heat);
	}
	.no {
		font: 400 14px/20px var(--a-sans);
		color: var(--a-muted);
	}
	@media (max-width: 1079px) {
		.channels {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 719px) {
		.inner {
			padding: 0 16px 88px;
		}
		.ruler {
			margin-bottom: 48px;
		}
		h2 {
			font-size: 26px;
			line-height: 32px;
		}
		.head {
			margin-bottom: 40px;
		}
		.slots {
			grid-template-columns: 1fr;
		}
		.ch a,
		.slot {
			padding: 14px 14px 16px;
			gap: 10px;
		}
		.ch-name {
			font-size: 16px;
			line-height: 22px;
			overflow-wrap: anywhere;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tick {
			transition: none;
		}
	}
</style>
