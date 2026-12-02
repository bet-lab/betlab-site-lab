<script lang="ts">
	// Direction D — natural photography + WebGL. Primary reference Until Labs (scene first,
	// medium grotesk line at the lower edge, floating glass nav), borrowed: Cortical Labs'
	// fluted-glass refraction, only in the band where the scene passes into the ground.
	import '@fontsource-variable/onest';
	import '@fontsource-variable/red-hat-mono';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import GlassNav from '#lib/d-nature/GlassNav.svelte';
	import GroundStage from '#lib/d-nature/GroundStage.svelte';
	import { illustrative, lab, nav, topics } from '#lib/content.js';

	const anchorIds = [...nav.map((n) => n.id).filter((id) => id !== 'research'), 'join', 'en', 'ko'];

	let progress = $state(0);
	let reduced = $state(false);
	let mounted = $state(false);
	let ready = $state(false);

	const continued = $derived(!reduced && progress > 0.3);
	const deep = $derived(!reduced && progress > 0.42);
	const compact = $derived(progress > 0.05);

	onMount(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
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
	<title>betlab · D · A warm room on a cold morning</title>
	<!-- no favicon in the spike yet; an empty icon keeps the browser from logging a 404 -->
	<link rel="icon" href="data:," />
	<meta
		name="description"
		content="Direction study D for the betlab landing page: an overhead winter photograph redrawn in WebGL dots that sinks into the ground."
	/>
</svelte:head>

<div class="page" id="top">
	<GlassNav {compact} />

	<main>
		<section class="story" aria-labelledby="d-line">
			<div class="stage" class:ready class:continued class:deep>
				{#if mounted}
					<GroundStage
						{progress}
						{reduced}
						onready={() => (ready = true)}
						onfail={() => (ready = true)}
					/>
				{/if}
				<div class="scrim" aria-hidden="true"></div>

				<h1 id="d-line" class="line">
					<span class="part one">A warm room on a cold morning,</span>
					<span class="part two"><span aria-hidden="true">…</span>starts with heat stored in the ground.</span>
				</h1>
				<p class="hint"><span class="paren">(</span> Scroll to look underground <span class="paren">)</span></p>

				<div
					class="thermo"
					role="img"
					aria-label="Ground temperature scale, illustrative values only, not lab measurements"
				>
					<span class="reading">{illustrative.undisturbedGroundC.toFixed(1)}&thinsp;°C</span>
					<span class="reading-sub">undisturbed ground</span>
					<div class="bar">
						<span class="tick" style="--at: 0.1">25°</span>
						<span class="tick" style="--at: 0.37">20°</span>
						<span class="tick" style="--at: 0.63">15°</span>
						<span class="tick" style="--at: 0.9">10°</span>
						<span class="marker" style="--at: 0.57"></span>
					</div>
					<span class="tag">synthetic data · illustrative</span>
				</div>
				<p class="bore-note" aria-hidden="true">
					borehole · {illustrative.boreholeDepthM}&nbsp;m · illustrative
				</p>

				<p class="stock">Temporary stock image · J. Kavan, CC0</p>
			</div>
		</section>

		<section class="editorial" id="research" aria-labelledby="d-research">
			<div class="wrap">
				<p class="continue-static">…starts with heat stored in the ground.</p>
				<p class="eyebrow">(01) Research</p>
				<h2 id="d-research" class="statement">
					We study how buildings trade heat with the ground, the air and the grid — and build open
					tools that forecast it.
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

<SpikeBadge label="D" />

<style>
	.page {
		--cream: #f5f1e8;
		--ink: #141412;
		--rule: #bdb9b0;
		--ochre: #a8662b;
		--ease: cubic-bezier(0.4, 0.25, 0.2, 1);
		--display: 'Onest Variable', system-ui, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, monospace;
		background: #0c0f12;
		color: var(--ink);
		font: 400 16px/24px var(--display);
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #0c0f12;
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
			linear-gradient(to top, rgba(8, 9, 8, 0.66) 0%, rgba(8, 9, 8, 0.3) 20%, rgba(8, 9, 8, 0) 40%),
			linear-gradient(to bottom, rgba(8, 9, 8, 0.3) 0%, rgba(8, 9, 8, 0) 16%);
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
		text-shadow: 0 2px 28px rgba(10, 9, 8, 0.32);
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

	.thermo {
		position: absolute;
		left: max(28px, calc((100% - 1296px) / 2 + 8px));
		top: 22%;
		height: 46%;
		width: 200px;
		text-shadow: 0 0 8px rgba(10, 8, 6, 0.9);
		display: grid;
		grid-template-rows: auto auto 1fr auto;
		gap: 4px;
		color: rgba(245, 241, 232, 0.9);
		font: 400 12px/1.2 var(--mono);
		opacity: 0;
		transform: translateY(12px);
		transition:
			opacity 0.6s var(--ease),
			transform 0.8s var(--ease);
		pointer-events: none;
	}
	.deep .thermo {
		opacity: 1;
		transform: none;
	}
	.reading {
		font-size: 14px;
		font-weight: 500;
		color: var(--cream);
	}
	.reading-sub {
		color: rgba(245, 241, 232, 0.66);
		font-size: 11px;
	}
	.bar {
		position: relative;
		width: 6px;
		margin: 10px 0 10px 4px;
		border-radius: 3px;
		background: linear-gradient(
			to bottom,
			#f7dba3 0%,
			#e89e4f 22%,
			#b86b30 45%,
			#6b5a49 68%,
			#34404a 100%
		);
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18);
	}
	.tick {
		position: absolute;
		left: 14px;
		top: calc(var(--at) * 100%);
		transform: translateY(-50%);
		font-size: 11px;
		color: rgba(245, 241, 232, 0.72);
		white-space: nowrap;
	}
	.tick::before {
		content: '';
		position: absolute;
		left: -12px;
		top: 50%;
		width: 6px;
		height: 1px;
		background: rgba(245, 241, 232, 0.6);
	}
	.marker {
		position: absolute;
		left: -4px;
		top: calc(var(--at) * 100%);
		width: 14px;
		height: 2px;
		background: var(--cream);
		transform: translateY(-50%);
	}
	.tag {
		font-size: 11px;
		color: rgba(245, 241, 232, 0.7);
	}
	.bore-note {
		position: absolute;
		left: 26%;
		top: 58%;
		margin: 0 0 0 12px;
		font: 400 11px/1 var(--mono);
		color: rgba(245, 241, 232, 0.86);
		text-shadow: 0 0 8px rgba(10, 8, 6, 0.95);
		opacity: 0;
		transition: opacity 0.6s var(--ease) 0.2s;
		pointer-events: none;
	}
	.deep .bore-note {
		opacity: 1;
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

	/* ---------- phones: a portrait composition, not a shrunk desktop ---------- */
	@media (max-width: 640px) {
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
		.thermo {
			left: 18px;
			top: 17%;
			height: 34%;
			width: 180px;
		}
		.tag {
			font-size: 10px;
		}
		.bore-note {
			display: none;
		}
		.stock {
			font-size: 10px;
			bottom: 11px;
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

	/* ---------- reduced motion: one still, opened scene + the sentence ---------- */
	@media (prefers-reduced-motion: reduce) {
		.story {
			height: 100svh;
		}
		.part,
		.hint,
		.thermo,
		.bore-note {
			transition: none;
		}
		.one,
		.ready .one {
			opacity: 1;
			transform: none;
		}
		.two,
		.thermo,
		.bore-note {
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
