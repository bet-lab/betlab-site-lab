<script lang="ts">
	// Recent papers on the light paper ground. Each paper is a plate that lies back in perspective
	// and stands up flat as it reaches reading height (Rerun's plates, one at a time). The left
	// column stays put with a key that maps each topic to its dot shape from the stage.
	import { onMount } from 'svelte';
	import { papers, topics } from '#lib/content.js';
	import TopicGlyph from './TopicGlyph.svelte';

	let { mode = 'motion' }: { mode?: 'motion' | 'static' } = $props();

	let list: HTMLElement | undefined = $state();
	let t: number[] = $state(papers.map(() => 1));

	const topicName = (id: string) => topics.find((x) => x.id === id)?.en ?? id;

	onMount(() => {
		let raf = 0;
		const update = () => {
			raf = 0;
			if (!list) return;
			const vh = innerHeight;
			t = Array.from(list.children).map((el) => {
				const top = (el as HTMLElement).getBoundingClientRect().top;
				const v = Math.min(1, Math.max(0, (vh * 1.02 - top) / (vh * 0.36)));
				return v * v * (3 - 2 * v);
			});
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	});

	const tv = (i: number) => (mode === 'static' ? 1 : t[i]);
</script>

<section class="papers" id="publications" aria-labelledby="k5-pub-title">
	<div class="side">
		<p class="mark"><span class="dot" aria-hidden="true"></span>Recent papers</p>
		<h2 id="k5-pub-title">What the data turned into.</h2>
		<p class="lede">Recent journal papers, each marked with the shape of its topic.</p>
		<ul class="key" aria-label="Topic key">
			{#each topics as tp (tp.id)}
				<li><TopicGlyph topic={tp.id} size={44} /><span>{tp.en}</span></li>
			{/each}
		</ul>
	</div>

	<ol class="list" bind:this={list}>
		{#each papers as p, i (p.title)}
			<li
				class="plate"
				style:--t={tv(i)}
			>
				<span class="year">{p.year}</span>
				<div class="body">
					<h3>{p.title}</h3>
					<p class="venue">{p.venue}</p>
					{#if p.doi}
						<a class="doi" href="https://doi.org/{p.doi}">doi.org/{p.doi} ↗</a>
					{/if}
				</div>
				<div class="topic">
					<TopicGlyph topic={p.topic} size={64} />
					<span>{topicName(p.topic)}</span>
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	.papers {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 0.75fr) minmax(0, 1.5fr);
		gap: 64px;
		padding: 120px var(--k5-gutter) 130px;
		background: var(--k5-paper);
		color: var(--k5-ink);
	}
	.side {
		position: sticky;
		top: 110px;
		align-self: start;
	}
	.mark {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0 0 22px;
		font: 500 12px/1.2 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #4a4a44;
	}
	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--k5-ink);
	}
	h2 {
		margin: 0;
		font: 800 clamp(44px, 5vw, 88px) / 0.93 var(--k5-sans);
		font-stretch: 78%;
		letter-spacing: -0.03em;
	}
	.lede {
		margin: 22px 0 36px;
		max-width: 32ch;
		font: 400 18px/1.45 var(--k5-sans);
		color: #3f3f3a;
	}
	.key {
		display: grid;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.key li {
		display: flex;
		align-items: center;
		gap: 14px;
		padding-top: 10px;
		border-top: 1px solid rgba(13, 15, 16, 0.14);
		font: 500 13px/1.3 var(--k5-sans);
	}

	.list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 14px;
		perspective: 1600px;
	}
	.plate {
		display: grid;
		grid-template-columns: 96px minmax(0, 1fr) 150px;
		gap: 28px;
		align-items: start;
		padding: 20px 24px;
		background: #f7f5ef;
		border: 1px solid rgba(13, 15, 16, 0.16);
		border-radius: 14px;
		box-shadow: 0 calc((1 - var(--t)) * 40px + 2px) calc((1 - var(--t)) * 50px + 6px) -10px rgba(13, 15, 16, 0.18);
		transform-origin: 50% 100%;
		transform: rotateX(calc((1 - var(--t)) * 62deg)) translateY(calc((1 - var(--t)) * 40px));
		opacity: calc(0.2 + var(--t) * 0.8);
	}
	.year {
		font: 300 46px/0.9 var(--k5-sans);
		font-stretch: 80%;
		letter-spacing: -0.03em;
	}
	h3 {
		margin: 0;
		font: 500 clamp(18px, 1.45vw, 22px) / 1.25 var(--k5-sans);
		letter-spacing: -0.005em;
	}
	.venue {
		margin: 10px 0 0;
		font: 500 12px/1.4 var(--k5-mono);
		letter-spacing: 0.03em;
		color: #4a4a44;
	}
	.doi {
		display: inline-block;
		margin-top: 8px;
		font: 400 12px/1.4 var(--k5-mono);
		color: #8a2a0c;
		text-underline-offset: 3px;
	}
	.doi:focus-visible {
		outline: 2px solid var(--k5-ink);
		outline-offset: 3px;
	}
	.topic {
		display: grid;
		gap: 8px;
		justify-items: start;
		font: 500 10px/1.35 var(--k5-mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: #4a4a44;
	}

	@media (max-width: 900px) {
		.papers {
			grid-template-columns: 1fr;
			gap: 40px;
			padding: 100px var(--k5-gutter) 110px;
		}
		.side {
			position: static;
		}
		.plate {
			grid-template-columns: 1fr;
			gap: 12px;
			padding: 20px;
		}
		.year {
			font-size: 40px;
		}
		.topic {
			grid-auto-flow: column;
			align-items: center;
			justify-content: start;
		}
	}
</style>
