<script lang="ts">
	// The bridge from the opening to the four scenes: one sentence for the whole lab, then an index
	// of the four themes whose small figures draw themselves as the row comes into view.
	import { onMount } from 'svelte';
	import TopicGlyph from './TopicGlyph.svelte';
	import { topics } from '#lib/content.js';

	let { reduced }: { reduced: boolean } = $props();
	let row: HTMLElement;
	let seen = $state(false);
	const drawn = $derived(reduced || seen);

	onMount(() => {
		const io = new IntersectionObserver(
			(e) => {
				if (e[0]?.isIntersecting) {
					seen = true;
					io.disconnect();
				}
			},
			{ threshold: 0.35 }
		);
		io.observe(row);
		return () => io.disconnect();
	});
</script>

<section class="intro" id="research" aria-labelledby="s1-research">
	<div class="wrap">
		<p class="eyebrow"><span>(01)</span> Research</p>
		<h2 id="s1-research" class="statement">
			We use data, Bayesian statistics and machine learning to make buildings, cities and their energy
			systems work better.
		</h2>
		<p class="sub">
			Four lines of work. Each one below starts from a real scene and ends as the picture we draw of it.
		</p>
		<ol class="index" bind:this={row}>
			{#each topics as t, i (t.id)}
				<li>
					<a href="#{t.id}">
						<span class="g"><TopicGlyph kind={t.id} {drawn} delay={i * 160} /></span>
						<span class="n">({String(i + 2).padStart(2, '0')})</span>
						<span class="t">{t.en}</span>
					</a>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.intro {
		position: relative;
		background: var(--cream);
		padding: 152px 16px 128px;
	}
	.wrap {
		max-width: 1296px;
		margin: 0 auto;
		padding: 0 max(0px, calc(4vw - 16px));
	}
	.eyebrow {
		margin: 0 0 28px;
		font: 400 12px/1.4 var(--mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.eyebrow span {
		color: var(--ochre-text);
		margin-right: 6px;
	}
	.statement {
		margin: 0;
		max-width: 22ch;
		font: 500 46px/1.06 var(--display);
		letter-spacing: -0.028em;
		color: var(--ink);
		text-wrap: balance;
	}
	.sub {
		margin: 28px 0 0;
		max-width: 46ch;
		font: 400 17px/26px var(--display);
		color: #4a4740;
	}
	.index {
		list-style: none;
		margin: 96px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		border-top: 1px solid var(--rule);
	}
	.index li + li {
		border-left: 1px solid var(--rule);
	}
	.index a {
		display: grid;
		grid-template-rows: auto auto 1fr;
		gap: 10px;
		height: 100%;
		padding: 28px 24px 26px;
		color: var(--ink);
		text-decoration: none;
		transition: background-color 0.35s var(--ease);
	}
	.index li:first-child a {
		padding-left: 0;
	}
	.index a:hover {
		background: rgba(20, 20, 18, 0.03);
	}
	.index a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: -2px;
	}
	.g {
		display: block;
		width: 132px;
		margin-bottom: 18px;
	}
	.n {
		font: 400 12px/1 var(--mono);
		color: var(--ochre-text);
	}
	.t {
		font: 500 19px/1.2 var(--display);
		letter-spacing: -0.012em;
		max-width: 16ch;
	}
	@media (max-width: 960px) {
		.index {
			grid-template-columns: repeat(2, 1fr);
		}
		.index li:nth-child(3) {
			border-left: 0;
		}
		.index li:nth-child(n + 3) {
			border-top: 1px solid var(--rule);
		}
		.index li:nth-child(3) a {
			padding-left: 0;
		}
	}
	@media (max-width: 640px) {
		.intro {
			padding: 104px 16px 88px;
		}
		.statement {
			font-size: 31px;
			line-height: 1.1;
		}
		.sub {
			font-size: 16px;
			line-height: 24px;
		}
		.index {
			margin-top: 56px;
		}
		.index a {
			padding: 20px 12px 20px 14px;
		}
		.g {
			width: 100px;
			margin-bottom: 10px;
		}
		.t {
			font-size: 16px;
		}
	}
</style>
