<script lang="ts">
	// Research intro: who we are in one sentence, then the four themes as four small scenes, each
	// already read by its own small lens. The tiles rise in turn as the section arrives.
	import Stage from './Stage.svelte';
	import Overlay from './Overlay.svelte';
	import { smooth } from './geom.js';
	import type { SceneConfig } from './types.js';
	import { lab, topics, type TopicId } from '#lib/content.js';

	let {
		scenes,
		readings,
		reduced = false
	}: {
		scenes: Record<TopicId, SceneConfig>;
		readings: Record<TopicId, string>;
		reduced?: boolean;
	} = $props();

	let T = $state(-1);

	const tile = (id: TopicId, i: number): SceneConfig => {
		const s = scenes[id];
		return {
			...s,
			still: 0,
			plan: (t, ctx) => {
				const ph = i * 1.7;
				return [
					{
						u: s.focus.u + Math.sin(t * 2.1 + ph) * 0.16 + Math.sin(ctx.time * 0.3 + ph) * 0.02,
						v: s.focus.v + Math.cos(t * 1.6 + ph) * 0.12,
						r: ctx.w * 0.27,
						open: smooth(-0.3 + i * 0.07, 0.15 + i * 0.07, t),
						follow: true
					}
				];
			}
		};
	};
	const tiles = $derived(topics.map((t, i) => ({ t, cfg: tile(t.id, i) })));
</script>

<section id="research" class="intro" class:reduced aria-labelledby="l1-research">
	<div class="head">
		<p class="eyebrow"><span>01</span> Research</p>
		<h2 id="l1-research">Four themes, each a way of reading what a building does with energy.</h2>
		<p class="lede">
			{lab.name} is the {lab.fullName} in the {lab.school} at {lab.university}, {lab.city}.
		</p>
	</div>
	<ol class="tiles">
		{#each tiles as { t, cfg }, i (t.id)}
			{@const rise = reduced ? 1 : smooth(-0.5 + i * 0.07, -0.05 + i * 0.07, T)}
			<li style:opacity={rise} style:translate="0 {(1 - rise) * 40}px">
				<a href="#{t.id}" class="tile">
					<div class="frame">
						{#if i === 0}
							<Stage config={cfg} {reduced} label={cfg.photo.alt} bind:t={T}>
								{#snippet overlay(v)}<Overlay view={v} reticle={-1} />{/snippet}
							</Stage>
						{:else}
							<Stage config={cfg} {reduced} label={cfg.photo.alt}>
								{#snippet overlay(v)}<Overlay view={v} reticle={-1} />{/snippet}
							</Stage>
						{/if}
					</div>
					<span class="n">{String(i + 2).padStart(2, '0')}</span>
					<span class="name">{t.en}</span>
					<span class="how">{readings[t.id]}</span>
				</a>
			</li>
		{/each}
	</ol>
</section>

<style>
	.intro {
		position: relative;
		background: var(--stage);
		color: var(--text);
		padding: 152px var(--gutter) 120px;
	}
	.head {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		column-gap: 16px;
		align-items: end;
	}
	.eyebrow {
		grid-column: 1 / -1;
		margin: 0 0 22px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.eyebrow span {
		color: var(--text);
		margin-right: 10px;
	}
	h2 {
		grid-column: 1 / span 7;
		margin: 0;
		font: 300 40px/1.15 var(--sans);
		letter-spacing: -0.032em;
		text-wrap: balance;
	}
	.lede {
		grid-column: 9 / span 4;
		margin: 0;
		font: 300 18px/1.5 var(--sans);
		color: var(--text-2);
	}
	.tiles {
		list-style: none;
		margin: 72px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 16px;
	}
	.tile {
		display: grid;
		grid-template-columns: 34px 1fr;
		row-gap: 6px;
		color: var(--text);
		text-decoration: none;
	}
	.frame {
		grid-column: 1 / -1;
		position: relative;
		aspect-ratio: 4 / 5;
		margin-bottom: 16px;
		overflow: hidden;
		background: #141516;
	}
	.n {
		font: 400 12px/1.5 var(--mono);
		color: var(--muted);
	}
	.name {
		font: 300 19px/1.3 var(--sans);
		letter-spacing: -0.015em;
		text-wrap: balance;
	}
	.how {
		grid-column: 2;
		font: 400 11.5px/1.5 var(--mono);
		color: var(--muted);
	}
	.tile:hover .name {
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-thickness: 1px;
	}
	.tile:focus-visible {
		outline: 1px solid var(--text);
		outline-offset: 6px;
	}
	@media (max-width: 960px) {
		.head {
			display: block;
		}
		h2 {
			font-size: 28px;
		}
		.lede {
			margin-top: 18px;
			font-size: 16px;
		}
		.tiles {
			grid-template-columns: repeat(2, 1fr);
			gap: 28px 12px;
			margin-top: 44px;
		}
	}
	@media (max-width: 720px) {
		.intro {
			padding: 112px var(--gutter) 80px;
		}
		.tile {
			grid-template-columns: 26px 1fr;
		}
		.name {
			font-size: 15.5px;
		}
		.how {
			font-size: 10.5px;
		}
		.frame {
			margin-bottom: 10px;
		}
	}
</style>
