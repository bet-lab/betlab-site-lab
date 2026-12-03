<script lang="ts">
	// Recent papers as a readout: a scope on the left holds still and redraws the theme figure of
	// whichever paper is at the reading line; the list scrolls past it.
	import { papers, topics, type TopicId } from '#lib/content.js';
	import Glyph from './Glyph.svelte';

	let { reduced }: { reduced: boolean } = $props();
	let active = $state(0);
	let list: HTMLOListElement;

	const name: Record<TopicId, string> = {
		network: 'Networks',
		probabilistic: 'Uncertainty',
		ml: 'Learning',
		exergy: 'Exergy'
	};
	const idx = (t: TopicId) => topics.findIndex((x) => x.id === t) + 1;
	const cur = $derived(papers[active]);

	$effect(() => {
		if (reduced) return;
		let raf = 0;
		const read = () => {
			raf = 0;
			const mid = window.innerHeight * 0.5;
			let best = 0,
				bd = Infinity;
			list.querySelectorAll<HTMLElement>('li').forEach((li, i) => {
				const r = li.getBoundingClientRect();
				const d = Math.abs(r.top + r.height / 2 - mid);
				if (d < bd) {
					bd = d;
					best = i;
				}
			});
			active = best;
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		window.addEventListener('scroll', on, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', on);
		};
	});
</script>

<section id="publications" class="papers" class:reduced aria-labelledby="pub-title">
	<div class="inner">
		<div class="scope-col">
			<div class="scope">
				<p class="eyebrow"><span class="num">06</span> Publications</p>
				<h2 id="pub-title">Recent papers</h2>
				{#if !reduced}
					<div class="screen" aria-hidden="true">
						<div class="grid"></div>
						{#key cur.topic}
							<div class="g"><Glyph kind={cur.topic} on={true} /></div>
						{/key}
						<div class="read">
							<span>{String(idx(cur.topic)).padStart(2, '0')} · {name[cur.topic]}</span>
							<span>{cur.year}</span>
						</div>
					</div>
				{/if}
				<p class="count">{papers.length} journal papers · newest first</p>
			</div>
		</div>
		<ol class="list" bind:this={list}>
			{#each papers as p, i (p.title)}
				<li class:active={!reduced && i === active}>
					<span class="pn">P{String(i + 1).padStart(2, '0')}</span>
					<span class="body">
						{#if p.doi}
							<a class="pt" href="https://doi.org/{p.doi}">{p.title}</a>
						{:else}
							<span class="pt">{p.title}</span>
						{/if}
						<span class="pv">{p.venue} · {p.year}</span>
					</span>
					<span class="topic t-{p.topic}">{name[p.topic]}</span>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.papers {
		position: relative;
		z-index: 2;
		background: var(--a-canvas);
	}
	.inner {
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 96px 64px 120px;
		display: grid;
		grid-template-columns: 400px minmax(0, 1fr);
		gap: 64px;
	}
	.scope {
		position: sticky;
		top: calc(65px + 10svh);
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
		margin: 0 0 28px;
		font: 400 36px/42px var(--a-sans);
		color: var(--a-text);
	}
	.screen {
		position: relative;
		aspect-ratio: 4 / 3;
		border: 1px solid var(--a-rule);
		border-radius: 7px;
		background: radial-gradient(80% 80% at 50% 45%, rgba(22, 30, 40, 0.8), rgba(5, 8, 11, 0));
		overflow: hidden;
	}
	.grid {
		position: absolute;
		inset: 0;
		background-image:
			linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
			linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
		background-size: 10% 12.5%;
		background-position: -1px -1px;
	}
	.g {
		position: absolute;
		left: 8%;
		right: 8%;
		top: 14%;
	}
	.read {
		position: absolute;
		left: 14px;
		right: 14px;
		bottom: 10px;
		display: flex;
		justify-content: space-between;
		font: 400 11px/16px var(--a-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--a-heat);
	}
	.count {
		margin: 14px 0 0;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-muted);
	}
	.list {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--a-rule);
		padding-top: 10svh;
		padding-bottom: 24svh;
		border-top: 0;
	}
	li {
		display: grid;
		grid-template-columns: 52px minmax(0, 1fr) 112px;
		gap: 16px;
		padding: 22px 0;
		border-bottom: 1px solid var(--a-rule);
		opacity: 0.55;
		transition: opacity 0.35s cubic-bezier(0.4, 0, 0.2, 1);
	}
	li:first-child {
		border-top: 1px solid var(--a-rule);
	}
	li.active,
	.reduced li {
		opacity: 1;
	}
	.pn,
	.topic {
		font: 400 12px/24px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-muted);
		text-transform: uppercase;
	}
	li.active .pn {
		color: var(--a-heat);
	}
	.topic {
		text-align: right;
	}
	.topic::before {
		content: '';
		display: inline-block;
		width: 14px;
		height: 1px;
		margin-right: 8px;
		vertical-align: middle;
		background: currentColor;
	}
	.t-network::before,
	.t-ml::before {
		background: var(--a-heat);
	}
	.t-probabilistic::before {
		background: var(--a-cold);
	}
	.t-exergy::before {
		background: var(--a-hot);
	}
	.body {
		display: grid;
		gap: 6px;
	}
	.pt {
		font: 400 18px/26px var(--a-sans);
		color: var(--a-text);
		text-decoration: none;
		text-wrap: pretty;
	}
	a.pt:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
		text-decoration-color: var(--a-muted);
	}
	.pv {
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.02em;
		color: var(--a-secondary);
	}
	.reduced .list {
		padding: 0;
	}

	@media (max-width: 1079px) {
		.scope-col {
			display: contents;
		}
		.inner {
			grid-template-columns: 1fr;
			gap: 24px;
			padding: 72px 16px 88px;
		}
		.scope {
			top: 65px;
			z-index: 3;
			margin: 0 -16px;
			padding: 12px 16px;
			background: rgba(5, 8, 11, 0.92);
			backdrop-filter: blur(12px);
			-webkit-backdrop-filter: blur(12px);
			border-bottom: 1px solid var(--a-rule);
			display: grid;
			grid-template-columns: 1fr 120px;
			align-items: center;
			column-gap: 16px;
		}
		.eyebrow {
			margin: 0;
		}
		h2 {
			grid-column: 1;
			margin: 2px 0 0;
			font-size: 24px;
			line-height: 30px;
		}
		.screen {
			grid-column: 2;
			grid-row: 1 / span 3;
		}
		.read {
			left: 6px;
			right: 6px;
			bottom: 2px;
			font-size: 9px;
		}
		.count {
			margin: 2px 0 0;
			font-size: 11px;
		}
		.list {
			padding-top: 8svh;
		}
		li {
			grid-template-columns: 40px minmax(0, 1fr);
			gap: 8px 10px;
			padding: 16px 0;
		}
		.topic {
			grid-column: 2;
			text-align: left;
		}
		.pt {
			font-size: 16px;
			line-height: 23px;
		}
	}
</style>
