<script lang="ts">
	// Recent papers as a table whose rules draw themselves row by row; a dot drops into each row,
	// coloured like the theme's figure, and the theme's small drawing sits at the end.
	import { onMount } from 'svelte';
	import TopicGlyph from './TopicGlyph.svelte';
	import { papers, topics } from '#lib/content.js';

	let { reduced }: { reduced: boolean } = $props();
	let table: HTMLElement;
	let seen = $state(false);
	const drawn = $derived(reduced || seen);
	const recent = papers.slice(0, 8);
	const short: Record<string, string> = {
		network: 'Energy networks',
		probabilistic: 'Uncertainty',
		ml: 'Machine learning',
		exergy: 'Exergy'
	};
	const indexOf = (id: string) => topics.findIndex((t) => t.id === id) + 2;

	onMount(() => {
		const io = new IntersectionObserver(
			(e) => {
				if (e[0]?.isIntersecting) {
					seen = true;
					io.disconnect();
				}
			},
			{ threshold: 0.12 }
		);
		io.observe(table);
		return () => io.disconnect();
	});
</script>

<section class="papers" id="publications" aria-labelledby="s1-pubs">
	<div class="wrap">
		<div class="side">
			<p class="eyebrow"><span>(07)</span> Publications</p>
			<h2 id="s1-pubs">Recent papers</h2>
			<p class="lede">Journal articles from the last few years. Each row is tagged with the theme it belongs to.</p>
			<a class="all" href="#publications">All publications</a>
		</div>
		<ol class="rows" class:drawn bind:this={table}>
			{#each recent as p, i (p.title)}
				<li style:--i={i}>
					<span class="rule" aria-hidden="true"></span>
					<span class="dot {p.topic}" aria-hidden="true"></span>
					<span class="year">{p.year}</span>
					<span class="title">
						{#if p.doi}
							<a href="https://doi.org/{p.doi}" rel="noopener" target="_blank">{p.title}</a>
						{:else}
							{p.title}
						{/if}
					</span>
					<span class="venue">{p.venue}</span>
					<a class="theme" href="#{p.topic}">
						<span class="tg"><TopicGlyph kind={p.topic} {drawn} delay={300 + i * 90} /></span>
						<span class="tn">({String(indexOf(p.topic)).padStart(2, '0')}) {short[p.topic]}</span>
					</a>
				</li>
			{/each}
			<li class="last" style:--i={recent.length}><span class="rule" aria-hidden="true"></span></li>
		</ol>
	</div>
</section>

<style>
	.papers {
		background: var(--cream);
		padding: 120px 16px 160px;
	}
	.wrap {
		max-width: 1296px;
		margin: 0 auto;
		padding: 0 max(0px, calc(4vw - 16px));
		display: grid;
		grid-template-columns: minmax(220px, 3fr) 9fr;
		column-gap: 56px;
	}
	.side {
		position: sticky;
		top: 120px;
		align-self: start;
	}
	.eyebrow {
		margin: 0 0 22px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.eyebrow span {
		color: var(--ochre-text);
		margin-right: 6px;
	}
	h2 {
		margin: 0 0 18px;
		font: 500 40px/1.05 var(--display);
		letter-spacing: -0.026em;
		color: var(--ink);
	}
	.lede {
		margin: 0 0 28px;
		font: 400 16px/24px var(--display);
		color: #4a4740;
		max-width: 30ch;
	}
	.all {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 22px;
		border-radius: 18px;
		background: var(--ink);
		color: var(--cream);
		font: 500 15px/1 var(--display);
		text-decoration: none;
	}
	.all:focus-visible,
	.title a:focus-visible,
	.theme:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.rows li {
		position: relative;
		display: grid;
		grid-template-columns: 64px 1fr minmax(180px, 0.55fr) 150px;
		column-gap: 24px;
		align-items: start;
		padding: 22px 0 24px;
	}
	.rule {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: 1px;
		background: var(--rule);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 1.1s cubic-bezier(0.6, 0.05, 0.2, 1) calc(var(--i) * 90ms);
	}
	.last {
		padding: 0 !important;
	}
	.drawn .rule {
		transform: none;
	}
	.dot {
		position: absolute;
		left: 0;
		top: 30px;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--ink);
		opacity: 0;
		transform: translateY(-28px);
		transition:
			opacity 0.4s ease calc(var(--i) * 90ms + 400ms),
			transform 0.8s cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--i) * 90ms + 400ms);
	}
	.dot.probabilistic,
	.dot.network {
		background: #a8662b;
	}
	.dot.ml {
		background: #3f5d74;
	}
	.dot.exergy {
		background: #a23d1c;
	}
	.drawn .dot {
		opacity: 1;
		transform: none;
	}
	.year,
	.title,
	.venue,
	.theme {
		opacity: 0;
		transform: translateY(6px);
		transition:
			opacity 0.6s ease calc(var(--i) * 90ms + 300ms),
			transform 0.7s cubic-bezier(0.4, 0.25, 0.2, 1) calc(var(--i) * 90ms + 300ms);
	}
	.drawn :is(.year, .title, .venue, .theme) {
		opacity: 1;
		transform: none;
	}
	.year {
		padding-left: 20px;
		font: 400 13px/22px var(--mono);
		color: var(--muted);
	}
	.title {
		font: 400 17px/24px var(--display);
		color: var(--ink);
		text-wrap: pretty;
	}
	.title a {
		color: inherit;
		text-decoration: none;
		background-image: linear-gradient(var(--ink), var(--ink));
		background-size: 0 1px;
		background-repeat: no-repeat;
		background-position: 0 100%;
		transition: background-size 0.4s var(--ease);
	}
	.title a:hover {
		background-size: 100% 1px;
	}
	.venue {
		font: 400 13px/20px var(--display);
		color: #4a4740;
		padding-top: 2px;
	}
	.theme {
		display: grid;
		gap: 6px;
		color: var(--muted);
		text-decoration: none;
	}
	.tg {
		width: 64px;
		display: block;
	}
	.tn {
		font: 400 11px/1.3 var(--mono);
	}
	@media (max-width: 1100px) {
		.wrap {
			grid-template-columns: 1fr;
		}
		.side {
			position: static;
			margin-bottom: 40px;
		}
	}
	@media (max-width: 760px) {
		.papers {
			padding: 88px 16px 112px;
		}
		h2 {
			font-size: 29px;
		}
		.rows li {
			grid-template-columns: 1fr 72px;
			row-gap: 8px;
			padding: 18px 0 20px;
		}
		.year {
			grid-column: 1;
			padding-left: 16px;
		}
		.title {
			grid-column: 1;
			font-size: 16px;
		}
		.venue {
			grid-column: 1;
		}
		.theme {
			grid-column: 2;
			grid-row: 1 / span 3;
		}
		.tg {
			width: 56px;
		}
		.dot {
			top: 25px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.rule,
		.dot,
		.year,
		.title,
		.venue,
		.theme {
			transition: none;
		}
	}
</style>
