<script lang="ts">
	// The page standing still, for a visitor who asked for less motion, a browser that runs no script, or when the stage's
	// pictures do not come: after the first screen (Stage.svelte's own) the two sheets as they are drawn, the one they make,
	// and the building after the work. Always in the page and fetched only where it is seen.
	import Phrases from '../gr/Phrases.svelte';
	import { to } from '../site.js';
	import { ALT, CORE, LAST, ROUNDS, TRACKS } from './copy.js';
	import { media } from './pictures.js';

	let { on }: { on: boolean } = $props();
</script>

<div class="still" class:on>
	<ul>
		{#each TRACKS as t (t.id)}
			<li>
				<img src={media(`s/${t.id}`)} alt={t.alt} width="1640" height="1180" loading="lazy" decoding="async" />
				<div class="say">
					<h2><Phrases of={t.name} /></h2>
					<dl>
						<div><dt>{ROUNDS[0]}</dt><dd><Phrases of={t.base} /></dd></div>
						<div><dt>{ROUNDS[1]}</dt><dd><Phrases of={t.deep} /></dd></div>
					</dl>
				</div>
			</li>
		{/each}
	</ul>
	<div class="wide">
		<img src={media('s/one')} alt={ALT.one} width="2160" height="1050" loading="lazy" decoding="async" />
		<div class="say">
			<h2><Phrases of={CORE.name} /></h2>
			<p><Phrases of={CORE.line} /></p>
		</div>
	</div>
	<div class="wide">
		<img src={media('s/new')} alt={ALT.done} width="2160" height="1050" loading="lazy" decoding="async" />
		<div class="say">
			<h2><Phrases of={LAST.name} /></h2>
			<p><Phrases of={LAST.line} /></p>
			<p><a class="under" href={to(LAST.next.path)}>{LAST.next.label}</a></p>
		</div>
	</div>
</div>

<style>
	.still {
		display: none;
		background: var(--paper);
		color: var(--paper-ink);
		padding: clamp(28px, 4vw, 56px) 0 clamp(56px, 7vw, 104px);
	}
	.on {
		display: block;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.still {
			display: block;
		}
	}
	ul,
	.wide {
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
	}
	ul {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: clamp(44px, 5vw, 76px) clamp(20px, 5.6vw, 80px);
		list-style: none;
		margin: 0;
	}
	.wide {
		margin-top: clamp(56px, 7vw, 104px);
	}
	img {
		display: block;
		width: 100%;
		height: auto;
	}
	.say {
		margin-top: 20px;
	}
	h2 {
		font-size: clamp(20px, calc(12px + 0.9vw), 26px);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px clamp(16px, 2vw, 28px);
		margin-top: 12px;
	}
	dt {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
	}
	dd {
		line-height: 1.6;
	}
	p {
		margin-top: 10px;
	}
	.under {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
	}
	@media (max-width: 1000px) {
		dl {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 720px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
		ul,
		.wide {
			padding-inline: 0;
		}
		.say {
			padding-inline: var(--pad);
		}
		.wide img {
			aspect-ratio: 5 / 4;
			object-fit: cover;
		}
	}
</style>
