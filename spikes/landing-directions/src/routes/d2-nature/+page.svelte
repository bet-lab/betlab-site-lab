<script lang="ts">
	// Direction D2 — same design language as D (Until Labs scene-first opening, Onest line at the
	// lower edge, floating glass nav, Cortical fluted glass only in the transition band), with a
	// landing-level scene: a city at blue hour whose lit windows become dots that gather into one flow.
	import '@fontsource-variable/onest';
	import '@fontsource-variable/red-hat-mono';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import GlassNav from '#lib/d2-nature/GlassNav.svelte';
	import CityStage from '#lib/d2-nature/CityStage.svelte';
	import { lab, nav, topics } from '#lib/content.js';

	const anchorIds = [...nav.map((n) => n.id).filter((id) => id !== 'research'), 'join', 'en', 'ko'];

	let progress = $state(0);
	let reduced = $state(false);
	let mounted = $state(false);
	let ready = $state(false);

	const continued = $derived(!reduced && progress > 0.3);
	const compact = $derived(progress > 0.05);

	onMount(() => {
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const read = () => {
			const h = window.innerHeight || 1;
			progress = Math.min(1.2, Math.max(0, window.scrollY / h));
		};
		read();
		mounted = true;
		window.addEventListener('scroll', read, { passive: true });
		window.addEventListener('resize', read);
		return () => {
			window.removeEventListener('scroll', read);
			window.removeEventListener('resize', read);
		};
	});
</script>

<svelte:head>
	<title>betlab · D2 · Every lit window is a data point</title>
	<!-- no favicon in the spike yet; an empty icon keeps the browser from logging a 404 -->
	<link rel="icon" href="data:," />
	<meta
		name="description"
		content="Direction study D2 for the betlab landing page: a city at dusk redrawn in WebGL dots whose lights gather into one flow."
	/>
</svelte:head>

<div class="page" id="top">
	<GlassNav {compact} />

	<main>
		<section class="story" aria-labelledby="d2-line">
			<div class="stage" class:ready class:continued>
				{#if mounted}
					<CityStage
						{progress}
						{reduced}
						onready={() => (ready = true)}
						onfail={() => (ready = true)}
					/>
				{/if}
				<div class="scrim" aria-hidden="true"></div>

				<h1 id="d2-line" class="line">
					<span class="part one">Every lit window is a data point,</span>
					<span class="part two"><span aria-hidden="true">…</span>and the city keeps learning.</span>
				</h1>
				<p class="hint"><span class="paren">(</span> Scroll to follow the light <span class="paren">)</span></p>

				<p class="stock">Temporary stock image · K. Trolle, CC BY 4.0, modified</p>
			</div>
		</section>

		<section class="editorial" id="research" aria-labelledby="d2-research">
			<div class="wrap">
				<p class="continue-static">…and the city keeps learning.</p>
				<p class="eyebrow">(01) Research</p>
				<h2 id="d2-research" class="statement">
					We use data, Bayesian statistics and machine learning to make buildings, cities and their
					energy systems work better.
				</h2>
				<ul class="topics">
					{#each topics as t (t.id)}
						<li>{t.en}</li>
					{/each}
				</ul>
				<a class="action" href="#research">Explore research</a>
				<p class="foot">{lab.fullName} · {lab.school}, {lab.university}</p>
				<!-- the menu's pages do not exist in the spike; these empty targets keep its
				     fragment links valid for the prerender link check -->
				<div class="anchors" aria-hidden="true">
					{#each anchorIds as id (id)}
						<span {id}></span>
					{/each}
				</div>
			</div>
		</section>
	</main>
</div>

<SpikeBadge label="D2" />

<style>
	.page {
		--cream: #f5f1e8;
		--ink: #141412;
		--rule: #bdb9b0;
		--ochre: #a8662b;
		--ease: cubic-bezier(0.4, 0.25, 0.2, 1);
		--display: 'Onest Variable', system-ui, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, monospace;
		background: #0a0e16;
		color: var(--ink);
		font: 400 16px/24px var(--display);
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #0a0e16;
	}

	/* ---------- the scene ---------- */
	.story {
		position: relative;
		height: 200svh;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		isolation: isolate;
	}
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to top, rgba(6, 8, 12, 0.62) 0%, rgba(6, 8, 12, 0.26) 20%, rgba(6, 8, 12, 0) 40%),
			linear-gradient(to bottom, rgba(6, 8, 12, 0.3) 0%, rgba(6, 8, 12, 0) 16%);
	}

	.line {
		position: absolute;
		left: 50%;
		bottom: 84px;
		transform: translateX(-50%);
		width: min(1296px, calc(100% - 32px));
		margin: 0;
		display: grid;
		text-align: center;
		color: var(--cream);
		font: 500 68px/0.95 var(--display);
		letter-spacing: -0.03em;
		text-wrap: balance;
		text-shadow: 0 2px 28px rgba(6, 8, 12, 0.32);
	}
	.part {
		grid-area: 1 / 1;
		align-self: end;
		transition:
			opacity 0.7s var(--ease),
			transform 0.9s var(--ease),
			filter 0.7s var(--ease);
	}
	.one {
		opacity: 0;
		transform: translateY(14px);
	}
	.ready .one {
		opacity: 1;
		transform: none;
		transition-delay: 0.9s;
	}
	.two {
		opacity: 0;
		transform: translateY(28px);
		filter: blur(6px);
	}
	.continued .one {
		opacity: 0;
		transform: translateY(-36px);
		filter: blur(6px);
		transition-delay: 0s;
	}
	.continued .two {
		opacity: 1;
		transform: none;
		filter: none;
	}

	.hint {
		position: absolute;
		left: 50%;
		bottom: 40px;
		transform: translateX(-50%);
		margin: 0;
		white-space: nowrap;
		font: 400 13px/1 var(--mono);
		letter-spacing: 0.02em;
		color: rgba(245, 241, 232, 0.88);
		opacity: 0;
		transition: opacity 0.6s var(--ease);
	}
	.paren {
		color: var(--ochre);
		font-weight: 500;
	}
	.ready .hint {
		opacity: 1;
		transition-delay: 1.5s;
	}
	.continued .hint {
		opacity: 0;
		transition-delay: 0s;
	}

	.stock {
		position: absolute;
		right: 12px;
		bottom: 10px;
		margin: 0;
		font: 400 11px/1.2 var(--mono);
		color: rgba(245, 241, 232, 0.78);
		letter-spacing: 0.01em;
	}

	/* ---------- cream editorial canvas ---------- */
	.editorial {
		position: relative;
		background: var(--cream);
		color: var(--ink);
		padding: 120px 16px 140px;
	}
	.wrap {
		max-width: 1080px;
		margin: 0 auto;
	}
	.continue-static {
		display: none;
		margin: 0 0 72px;
		color: var(--ochre);
		font: 500 56px/0.95 var(--display);
		letter-spacing: -0.03em;
	}
	.eyebrow {
		margin: 0 0 20px;
		font: 500 12px/1.4 var(--mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: #5f5b53;
	}
	.statement {
		margin: 0 0 48px;
		max-width: 888px;
		font: 500 56px/0.95 var(--display);
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	.topics {
		list-style: none;
		margin: 0 0 40px;
		padding: 0;
		max-width: 888px;
		border-top: 1px solid var(--rule);
	}
	.topics li {
		padding: 16px 0;
		border-bottom: 1px solid var(--rule);
		font: 500 24px/1.25 var(--display);
		letter-spacing: -0.01em;
	}
	.action {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 32px;
		border-radius: 18px;
		background:
			radial-gradient(50% 100% at 50% 100%, rgba(190, 190, 190, 0.3) 0%, rgba(190, 190, 190, 0) 100%),
			var(--ink);
		color: var(--cream);
		font: 500 16px/1 var(--display);
		text-decoration: none;
		box-shadow:
			inset 0 -1px 2px rgba(255, 255, 255, 0.1),
			inset 0 1px 2px rgba(255, 255, 255, 0.1),
			0 0 2px rgba(0, 0, 0, 0.1),
			0 3px 17px rgba(0, 0, 0, 0.05);
	}
	.action:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.foot {
		margin: 96px 0 0;
		font: 400 12px/1.4 var(--mono);
		color: #5f5b53;
	}
	.anchors {
		height: 0;
		overflow: hidden;
	}

	/* ---------- phones: a tall slice of the city, its own flow direction ---------- */
	@media (max-width: 640px) {
		/* two lines of text sit higher on a phone, so the scrim reaches further up */
		.scrim {
			background:
				linear-gradient(to top, rgba(6, 8, 12, 0.72) 0%, rgba(6, 8, 12, 0.4) 22%, rgba(6, 8, 12, 0) 42%),
				linear-gradient(to bottom, rgba(6, 8, 12, 0.3) 0%, rgba(6, 8, 12, 0) 14%);
		}
		.line {
			bottom: 76px;
			width: calc(100% - 32px);
			font-size: clamp(38px, 11.2vw, 52px);
			line-height: 0.95;
		}
		.hint {
			bottom: 42px;
			font-size: 12px;
		}
		.stock {
			font-size: 10px;
			bottom: 9px;
			max-width: 56%;
			text-align: right;
		}
		.editorial {
			padding: 88px 16px 110px;
		}
		.statement {
			font-size: 38px;
		}
		.topics li {
			font-size: 20px;
		}
		.continue-static {
			font-size: 40px;
		}
	}

	/* ---------- reduced motion: one still, opened city + the sentence ---------- */
	@media (prefers-reduced-motion: reduce) {
		.story {
			height: 100svh;
		}
		.part,
		.hint {
			transition: none;
		}
		.one,
		.ready .one {
			opacity: 1;
			transform: none;
		}
		.two {
			display: none;
		}
		.hint {
			opacity: 1;
		}
		.continue-static {
			display: block;
		}
	}
</style>
