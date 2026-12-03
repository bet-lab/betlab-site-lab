<script lang="ts">
	// S2 — one photograph, one swarm. A dusk city opens as dots; the cream page rises and a few
	// thousand of those dots leave the photo with its colours, then settle into each chapter's
	// figure while crisp vector lines draw over them. At the end they return to the photograph.
	import '@fontsource-variable/onest';
	import '@fontsource-variable/red-hat-mono';
	import { onMount, tick } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import GlassNav from '#lib/s2-swarm-v2/GlassNav.svelte';
	import VectorLayer from '#lib/s2-swarm-v2/VectorLayer.svelte';
	import { lab, papers, software, topics, type TopicId } from '#lib/content.js';
	import type { Vec } from '#lib/s2-swarm-v2/figure.js';
	import { emptyVec } from '#lib/s2-swarm-v2/figure.js';

	type Mode = 'pending' | 'live' | 'static';

	const topicCopy: Record<TopicId, { lead: string; note: string; side: string }> = {
		network: {
			lead: 'Buildings, heat pumps, storage, solar and the ground — designed and run as one network.',
			note: 'flows between plant and buildings',
			side: 'left'
		},
		probabilistic: {
			lead: 'Not one number but the range a building is likely to need, and how sure we can be of it.',
			note: 'samples, quantiles, a predictive distribution',
			side: 'top'
		},
		ml: {
			lead: 'Patterns learned in one building carry to the next, and help steer how its plant runs.',
			note: 'a learned pattern moves from source to target',
			side: 'right'
		},
		exergy: {
			lead: 'Following not only how much energy flows, but how much of it is still useful along the way.',
			note: 'colour = quality of energy, warm to cool',
			side: 'bottom'
		}
	};
	const repoUrl = (r: string) => `https://bet-lab.github.io/${r}/`;
	const softwareNote = ['heat pump model', 'time-series models', 'energy & exergy', 'reference checks'];
	const projectSlots = ['Placeholder project 01', 'Placeholder project 02', 'Placeholder project 03'];
	const topicName: Record<TopicId, string> = {
		network: 'networks',
		probabilistic: 'uncertainty',
		ml: 'learning',
		exergy: 'exergy'
	};

	let mode: Mode = $state('pending');
	let reduced = $state(false);
	let compact = $state(false);
	let light = $state(false);
	let vecs: Vec[] = $state([emptyVec(), emptyVec(), emptyVec(), emptyVec(), emptyVec()]);
	let vw = $state(1440);
	let vh = $state(900);

	let canvas: HTMLCanvasElement | undefined = $state();
	let opening: HTMLElement | undefined = $state();
	let openFrame: HTMLElement | undefined = $state();
	let topicSecs: HTMLElement[] = $state([]);
	let topicFrames: HTMLElement[] = $state([]);
	let workSec: HTMLElement | undefined = $state();
	let workFrame: HTMLElement | undefined = $state();
	let cardEls: HTMLElement[] = $state([]);
	let projEls: HTMLElement[] = $state([]);
	let paperSec: HTMLElement | undefined = $state();
	let markEls: HTMLElement[] = $state([]);
	let joinSec: HTMLElement | undefined = $state();
	let joinFrame: HTMLElement | undefined = $state();
	let joinPhoto: HTMLElement | undefined = $state();
	let stills: HTMLCanvasElement[] = $state([]);
	let openStill: HTMLCanvasElement | undefined = $state();
	let joinStill: HTMLCanvasElement | undefined = $state();
	let paperStill: HTMLCanvasElement | undefined = $state();

	onMount(() => {
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let stop = () => {};
		let disposed = false;
		(async () => {
			const mod = await import('#lib/s2-swarm-v2/stage.js');
			if (disposed) return;
			await tick();
			stop = await mod.startStage({
				reduced,
				canvas: canvas!,
				els: () => ({
					opening: opening!,
					openFrame: openFrame!,
					topicSecs,
					topicFrames,
					workSec: workSec!,
					workFrame: workFrame!,
					cards: cardEls,
					projects: projEls,
					paperSec: paperSec!,
					marks: markEls,
					joinSec: joinSec!,
					joinFrame: joinFrame!,
					joinPhoto: joinPhoto!,
					stills,
					openStill: openStill!,
					joinStill: joinStill!,
					paperStill: paperStill!
				}),
				setMode: (m) => (mode = m),
				setVecs: (v, w, h) => {
					vecs = v;
					vw = w;
					vh = h;
				},
				setNav: (c, l) => {
					compact = c;
					light = l;
				}
			});
			if (disposed) stop();
		})();
		return () => {
			disposed = true;
			stop();
		};
	});
</script>

<svelte:head>
	<title>betlab · S2 v2 · One scene, one swarm</title>
	<link rel="icon" href="data:," />
	<meta
		name="description"
		content="Spike S2 for the betlab landing page: a city photographed at dusk becomes a swarm of coloured dots that carries through every chapter."
	/>
</svelte:head>

<div class="s2" class:live={mode === 'live'} class:static={mode === 'static'} id="top">
	<canvas bind:this={canvas} class="gl" aria-hidden="true"></canvas>
	<GlassNav {compact} {light} />

	<main>
		<!-- ① opening -->
		<section class="ch opening" bind:this={opening} aria-labelledby="s2-line">
			<div class="frame" bind:this={openFrame}>
				<canvas bind:this={openStill} class="still" aria-hidden="true"></canvas>
				<div class="scrim" aria-hidden="true"></div>
				<h1 id="s2-line" class="line">A city, read one point at a time.</h1>
				<p class="hint"><span class="paren">(</span> Scroll to let the points go <span class="paren">)</span></p>
				<div class="statement">
					<p class="eyebrow">(00) {lab.name} — {lab.fullName}</p>
					<p class="lead-big">
						We take what buildings, cities and their energy systems measure, and make them work better
						— with data science, Bayesian statistics and machine learning.
					</p>
					<p class="affil">{lab.school}, {lab.university} · {lab.city}</p>
				</div>
				<p class="stock">Temporary stock image · K. Trolle, CC BY 4.0, modified</p>
			</div>
			<!-- the same statement as a plain block for the static version (no release animation) -->
			<div class="statement-static">
				<p class="eyebrow">(00) {lab.name} — {lab.fullName}</p>
				<p class="lead-big">
					We take what buildings, cities and their energy systems measure, and make them work better —
					with data science, Bayesian statistics and machine learning.
				</p>
				<p class="affil">{lab.school}, {lab.university} · {lab.city}</p>
			</div>
		</section>

		<!-- ②–⑤ research: four shapes of the same swarm -->
		{#each topics as t, i (t.id)}
			<section
				class="ch topic side-{topicCopy[t.id].side}"
				id={i === 0 ? 'research' : `research-${t.id}`}
				bind:this={topicSecs[i]}
				aria-labelledby="s2-t-{t.id}"
			>
				<div class="frame" bind:this={topicFrames[i]}>
					<canvas bind:this={stills[i]} class="still" aria-hidden="true"></canvas>
					<VectorLayer vec={vecs[i]} w={vw} h={vh} />
					<div class="copy">
						<p class="eyebrow">({String(i + 1).padStart(2, '0')}) Research · {topicName[t.id]}</p>
						<h2 id="s2-t-{t.id}">{t.en}</h2>
						<p class="lead">{topicCopy[t.id].lead}</p>
						<p class="note"><span class="paren">/</span> {topicCopy[t.id].note}</p>
					</div>
					<p class="tag">illustrative · not lab data</p>
				</div>
			</section>
		{/each}

		<!-- ⑥ projects and software -->
		<section class="ch work" id="projects" bind:this={workSec} aria-labelledby="s2-work">
			<div class="frame" bind:this={workFrame}>
				<canvas bind:this={stills[4]} class="still" aria-hidden="true"></canvas>
				<VectorLayer vec={vecs[4]} w={vw} h={vh} />
				<div class="copy">
					<p class="eyebrow">(05) Projects · Software</p>
					<h2 id="s2-work">Open tools, and the projects they come from.</h2>
					<p class="lead">The same methods, packaged so others can run them.</p>
				</div>
				<ul class="projects" aria-label="Projects">
					{#each projectSlots as p, i (p)}
						<li bind:this={projEls[i]}>
							<span class="p-name">{p}</span>
							<span class="p-tag">placeholder</span>
						</li>
					{/each}
				</ul>
				<ul class="cards" id="software" aria-label="Software">
					{#each software as s, i (s)}
						<li class="card" bind:this={cardEls[i]}>
							<p class="c-kind">open source · {softwareNote[i]}</p>
							<h3>{s}</h3>
							<a href={repoUrl(s)} rel="noopener">bet-lab.github.io/{s}</a>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<!-- ⑦ publications -->
		<section class="papers" id="publications" bind:this={paperSec} aria-labelledby="s2-papers">
			<canvas bind:this={paperStill} class="still paper-still" aria-hidden="true"></canvas>
			<div class="papers-head">
				<p class="eyebrow">(06) Publications</p>
				<h2 id="s2-papers">Recent papers</h2>
				<p class="lead">Each mark is the swarm's figure for the paper's theme.</p>
				<ul class="legend" aria-label="Themes">
					{#each topics as t (t.id)}
						<li>{topicName[t.id]}</li>
					{/each}
				</ul>
			</div>
			<ol class="list">
				{#each papers as p, i (p.title)}
					<li class="paper">
						<span class="mark" bind:this={markEls[i]} data-topic={p.topic} aria-hidden="true"></span>
						<span class="year">{p.year}</span>
						<span class="body">
							<span class="title">{p.title}</span>
							<span class="venue">
								{p.venue}
								{#if p.doi}
									· <a href="https://doi.org/{p.doi}" rel="noopener">doi:{p.doi}</a>
								{/if}
							</span>
						</span>
						<span class="sr">theme: {topicName[p.topic]}</span>
					</li>
				{/each}
			</ol>
		</section>

		<!-- ⑧ join -->
		<section class="ch join" id="join" bind:this={joinSec} aria-labelledby="s2-join">
			<div class="frame" bind:this={joinFrame}>
				<div class="photo-frame" bind:this={joinPhoto}>
					<canvas bind:this={joinStill} class="still" aria-hidden="true"></canvas>
					<p class="stock in-frame">Temporary stock image · K. Trolle, CC BY 4.0, modified</p>
				</div>
				<div class="copy">
					<p class="eyebrow">(07) Join</p>
					<h2 id="s2-join">Every point came back to the city.</h2>
					<p class="lead">
						We are looking for students and collaborators who like buildings, energy and data in
						equal measure.
					</p>
					<a class="action" href="#join">Join betlab</a>
					<p class="note"><span class="paren">/</span> contact details · placeholder</p>
				</div>
			</div>
		</section>
	</main>

	<footer class="foot">
		<div class="dir">
			<div>
				<p class="g">Research</p>
				<ul>
					{#each topics as t (t.id)}
						<li><a href="#research">{t.en}</a></li>
					{/each}
				</ul>
			</div>
			<div>
				<p class="g">Software</p>
				<ul>
					{#each software as s (s)}
						<li><a href={repoUrl(s)} rel="noopener">{s}</a></li>
					{/each}
				</ul>
			</div>
			<div>
				<p class="g">Lab</p>
				<ul>
					<li id="people"><a href="#people">People</a> <span class="ph">placeholder</span></li>
					<li id="news"><a href="#news">News</a> <span class="ph">placeholder</span></li>
					<li id="blog"><a href="#blog">Blog</a> <span class="ph">placeholder</span></li>
				</ul>
			</div>
			<div>
				<p class="g">Where</p>
				<p class="addr">
					{lab.fullName}<br />{lab.school}<br />{lab.university}<br />{lab.city}
				</p>
			</div>
		</div>
		<div class="strip">
			<span class="wm">{lab.name}</span>
			<span class="credit">Photo: K. Trolle, CC BY 4.0, modified · temporary stock · figures illustrative</span>
			<span id="en" class="anchor"></span><span id="ko" class="anchor"></span>
		</div>
	</footer>
</div>

<SpikeBadge label="S2 v2" />

<style>
	.s2 {
		--cream: #f3efe6;
		--paper: #faf8f2;
		--ink: #16181a;
		--ink-2: #57564f;
		--rule: rgba(22, 24, 26, 0.14);
		--lamp: #b4601c;
		--night: #0b0f17;
		--ease: cubic-bezier(0.4, 0.25, 0.2, 1);
		--display: 'Onest Variable', system-ui, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, monospace;
		--gut: 72px;
		position: relative;
		background: var(--cream);
		color: var(--ink);
		font: 400 16px/24px var(--display);
		overflow-x: clip;
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #f3efe6;
	}
	:global(html.lenis) {
		height: auto;
	}
	:global(.lenis.lenis-smooth) {
		scroll-behavior: auto !important;
	}

	.gl {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: 2;
		pointer-events: none;
		display: block;
	}
	.static .gl {
		display: none;
	}

	main {
		position: relative;
	}
	.ch {
		position: relative;
	}
	/* sticky makes each frame its own stacking context: lift it above the GL canvas so text
	   and vector lines sit over the dots (frames are transparent) */
	.frame {
		position: sticky;
		z-index: 3;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
	}
	.still {
		display: none;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.static .still {
		display: block;
	}
	/* text sits above the GL canvas; the vector layer sits above the dots */
	.copy,
	.line,
	.hint,
	.statement,
	.stock,
	.tag,
	.projects,
	.papers-head,
	.list,
	.foot {
		position: relative;
		z-index: 3;
	}

	.eyebrow {
		margin: 0 0 18px;
		font: 500 11.5px/1.4 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ink-2);
	}
	.paren {
		color: var(--lamp);
		font-weight: 500;
	}
	h2 {
		margin: 0 0 16px;
		font: 500 34px/1.05 var(--display);
		letter-spacing: -0.025em;
		text-wrap: balance;
	}
	.lead {
		margin: 0;
		font: 400 17px/26px var(--display);
		color: #2c2d2c;
		text-wrap: pretty;
	}
	.note {
		margin: 18px 0 0;
		font: 400 12px/1.4 var(--mono);
		color: var(--ink-2);
	}
	.tag {
		position: absolute;
		right: 20px;
		bottom: 16px;
		margin: 0;
		font: 400 10.5px/1 var(--mono);
		letter-spacing: 0.02em;
		color: var(--ink-2);
	}

	/* ---------- opening ---------- */
	/* v2: one more screen for the photograph -> dots turn (stage.ts TURN, RELEASE) */
	.opening {
		height: 285vh;
	}
	.live .opening .frame {
		--rel: 0;
	}
	.scrim {
		position: absolute;
		inset: 0;
		z-index: 3;
		pointer-events: none;
		background:
			linear-gradient(to top, rgba(6, 8, 12, 0.6) 0%, rgba(6, 8, 12, 0.22) 22%, rgba(6, 8, 12, 0) 42%),
			linear-gradient(to bottom, rgba(6, 8, 12, 0.3) 0%, rgba(6, 8, 12, 0) 16%);
		opacity: calc(1 - var(--rel, 0) * 1.8);
	}
	.line {
		position: absolute;
		left: 50%;
		bottom: 86px;
		transform: translate(-50%, calc(var(--rel, 0) * -40px));
		width: min(1200px, calc(100% - 32px));
		margin: 0;
		text-align: center;
		color: #f3efe6;
		font: 500 58px/0.98 var(--display);
		letter-spacing: -0.03em;
		text-wrap: balance;
		text-shadow: 0 2px 24px rgba(6, 8, 12, 0.3);
		opacity: calc(var(--ready, 0) * (1 - var(--rel, 0) * 4));
		transition: opacity 0.9s var(--ease);
	}
	.hint {
		position: absolute;
		left: 50%;
		bottom: 44px;
		transform: translateX(-50%);
		margin: 0;
		white-space: nowrap;
		font: 400 12.5px/1 var(--mono);
		letter-spacing: 0.02em;
		color: rgba(243, 239, 230, 0.88);
		opacity: calc(var(--ready, 0) * (1 - var(--rel, 0) * 6));
		transition: opacity 0.6s var(--ease);
	}
	.statement {
		position: absolute;
		left: 50%;
		top: 21%;
		transform: translate(-50%, calc((1 - var(--stm, 0)) * 26px));
		width: min(880px, calc(100% - 32px));
		text-align: center;
		opacity: var(--stm, 0);
	}
	.lead-big {
		margin: 0 0 22px;
		font: 400 36px/1.14 var(--display);
		letter-spacing: -0.02em;
		text-wrap: balance;
		color: var(--ink);
	}
	.affil {
		margin: 0;
		font: 400 12px/1.4 var(--mono);
		color: var(--ink-2);
	}
	.stock {
		position: absolute;
		right: 14px;
		bottom: 12px;
		margin: 0;
		font: 400 10.5px/1.2 var(--mono);
		color: rgba(243, 239, 230, 0.8);
		opacity: calc(1 - var(--rel, 0) * 3);
	}

	/* ---------- research chapters ---------- */
	.topic {
		height: 155vh;
	}
	.copy {
		position: absolute;
		opacity: var(--in, 1);
		transform: translateY(calc((1 - var(--in, 1)) * 18px));
	}
	.side-left .copy {
		left: var(--gut);
		top: 50%;
		margin-top: -110px;
		width: min(380px, 30vw);
	}
	.side-top .copy {
		left: var(--gut);
		top: 118px;
		width: min(560px, 46vw);
	}
	.side-right .copy {
		right: var(--gut);
		top: 50%;
		margin-top: -110px;
		width: min(400px, 30vw);
	}
	.side-bottom .copy {
		left: var(--gut);
		bottom: 64px;
		width: min(420px, 34vw);
	}

	/* ---------- projects + software ---------- */
	.work {
		height: 160vh;
	}
	.work .copy {
		left: var(--gut);
		top: 118px;
		width: min(400px, 32vw);
	}
	.projects {
		position: absolute;
		left: var(--gut);
		top: 52%;
		width: min(400px, 32vw);
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 14px;
		opacity: var(--in, 1);
	}
	.projects li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		height: 58px;
		padding: 0 20px;
		border-radius: 16px;
	}
	.p-name {
		font: 400 15px/1 var(--display);
		color: var(--ink-2);
	}
	.p-tag {
		font: 400 10.5px/1 var(--mono);
		color: var(--ink-2);
		letter-spacing: 0.04em;
	}
	.cards {
		position: absolute;
		left: 42%;
		right: var(--gut);
		top: 15%;
		bottom: 11%;
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: 22px;
	}
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding: 26px 28px;
		border-radius: 24px;
		background: rgba(250, 248, 242, calc(var(--fill, 1) * 0.28));
		box-shadow:
			0 0 2px rgba(0, 0, 0, calc(var(--fill, 1) * 0.08)),
			0 3px 17px rgba(0, 0, 0, calc(var(--fill, 1) * 0.05));
	}
	.card h3 {
		margin: 0 0 10px;
		font: 500 26px/1 var(--display);
		letter-spacing: -0.02em;
		opacity: calc(0.15 + var(--fill, 1) * 0.85);
	}
	.c-kind {
		position: absolute;
		left: 28px;
		top: 26px;
		margin: 0;
		font: 400 11px/1.3 var(--mono);
		color: var(--ink-2);
		opacity: var(--fill, 1);
	}
	.card a {
		font: 400 12px/1.4 var(--mono);
		color: var(--ink);
		text-underline-offset: 3px;
		text-decoration-color: rgba(22, 24, 26, 0.3);
		opacity: var(--fill, 1);
		width: fit-content;
	}
	.card a:hover {
		text-decoration-color: currentColor;
	}

	/* ---------- publications ---------- */
	.papers {
		position: relative;
		display: grid;
		grid-template-columns: minmax(260px, 0.34fr) 1fr;
		gap: 48px;
		padding: 160px var(--gut) 140px;
	}
	.paper-still {
		z-index: 1;
	}
	.papers-head {
		position: sticky;
		top: 120px;
		align-self: start;
	}
	.legend {
		margin: 28px 0 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		font: 400 11px/1.4 var(--mono);
		color: var(--ink-2);
	}
	.list {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--rule);
	}
	.paper {
		min-width: 0;
		display: grid;
		grid-template-columns: 132px 64px 1fr;
		gap: 0 24px;
		align-items: start;
		padding: 24px 0;
		border-bottom: 1px solid var(--rule);
	}
	.mark {
		display: block;
		width: 132px;
		height: 72px;
	}
	.year {
		font: 400 13px/26px var(--mono);
		color: var(--ink-2);
	}
	.title {
		display: block;
		font: 400 19px/1.35 var(--display);
		letter-spacing: -0.01em;
		text-wrap: pretty;
	}
	.venue {
		overflow-wrap: anywhere;
		display: block;
		margin-top: 8px;
		font: 400 12px/1.5 var(--mono);
		color: var(--ink-2);
	}
	.venue a {
		color: var(--ink-2);
		text-underline-offset: 3px;
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* ---------- join ---------- */
	.join {
		height: 150vh;
	}
	.photo-frame {
		position: absolute;
		left: var(--gut);
		top: 13%;
		width: 54%;
		height: 74%;
		border-radius: 32px;
		box-shadow:
			0 0 0 8px rgba(250, 248, 242, 0.85),
			0 0 0 9px rgba(22, 24, 26, 0.06),
			0 18px 50px rgba(22, 24, 26, 0.12);
		opacity: calc(0.25 + var(--in, 1) * 0.75);
		overflow: hidden;
	}
	.photo-frame .still {
		border-radius: 32px;
	}
	.photo-frame .stock {
		z-index: 3;
		right: 16px;
		bottom: 14px;
		opacity: 1;
	}
	.join .copy {
		right: var(--gut);
		top: 50%;
		margin-top: -130px;
		width: min(380px, 30vw);
	}
	.action {
		display: inline-flex;
		align-items: center;
		height: 36px;
		margin-top: 28px;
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
		transition: transform 0.382s var(--ease);
	}
	.action:hover {
		transform: translateY(-1px);
	}
	a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
		border-radius: 4px;
	}

	/* ---------- footer ---------- */
	.foot {
		padding: 72px var(--gut) 0;
		background: var(--paper);
		border-top: 1px solid var(--rule);
	}
	.dir {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 32px;
		padding-bottom: 72px;
	}
	.g {
		margin: 0 0 14px;
		font: 500 11.5px/1.4 var(--mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--ink-2);
	}
	.dir ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 8px;
	}
	.dir a {
		color: var(--ink);
		text-decoration: none;
		font: 500 17px/1.3 var(--display);
		letter-spacing: -0.01em;
	}
	.dir a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	.ph {
		font: 400 10.5px/1 var(--mono);
		color: var(--ink-2);
		margin-left: 6px;
	}
	.addr {
		margin: 0;
		font: 400 15px/1.5 var(--display);
		color: #2c2d2c;
	}
	.strip {
		display: flex;
		align-items: center;
		gap: 24px;
		height: 72px;
		border-top: 1px solid var(--rule);
	}
	.wm {
		font: 500 22px/1 var(--display);
		letter-spacing: -0.04em;
	}
	.credit {
		margin-left: auto;
		font: 400 10.5px/1.3 var(--mono);
		color: var(--ink-2);
		text-align: right;
	}
	.anchor {
		width: 0;
		height: 0;
		overflow: hidden;
	}

	/* ---------- static (reduced motion or no WebGL2): one still per chapter, no pinning ---------- */
	.static .ch {
		height: auto;
	}
	.static .frame {
		position: relative;
		min-height: 680px;
	}
	.static .opening .frame {
		background: var(--night);
	}
	.static .opening .line,
	.static .opening .hint {
		opacity: 1;
		transform: translateX(-50%);
	}
	.statement-static {
		display: none;
	}
	.static .statement-static {
		display: block;
		position: relative;
		z-index: 3;
		width: min(880px, calc(100% - 32px));
		margin: 0 auto;
		padding: 120px 0 40px;
		text-align: center;
	}
	.static .opening .statement {
		display: none;
	}
	.static .copy,
	.static .projects {
		opacity: 1;
		transform: none;
	}
	.static .card {
		--fill: 1;
	}

	/* ---------- phones ---------- */
	@media (max-width: 760px) {
		.s2 {
			--gut: 18px;
		}
		.line {
			bottom: 92px;
			font-size: clamp(36px, 10.4vw, 46px);
			line-height: 1;
		}
		.hint {
			bottom: 50px;
			font-size: 11.5px;
		}
		.stock {
			font-size: 9.5px;
			max-width: 60%;
			text-align: right;
		}
		.statement {
			top: 13%;
		}
		.lead-big {
			font-size: 25px;
			line-height: 1.18;
		}
		h2 {
			font-size: 26px;
			margin-bottom: 12px;
		}
		.lead {
			font-size: 15px;
			line-height: 22px;
		}
		.note {
			margin-top: 12px;
			font-size: 11px;
		}
		.side-left .copy,
		.side-top .copy,
		.side-right .copy,
		.side-bottom .copy,
		.work .copy {
			left: var(--gut);
			right: var(--gut);
			top: 84px;
			bottom: auto;
			margin-top: 0;
			width: auto;
		}
		.work .copy .lead {
			display: none;
		}
		.cards {
			left: var(--gut);
			right: var(--gut);
			top: 30%;
			bottom: 31%;
			gap: 12px;
		}
		.card {
			padding: 14px 14px;
			border-radius: 18px;
		}
		.card h3 {
			font-size: 17px;
			margin-bottom: 6px;
			overflow-wrap: anywhere;
		}
		.c-kind {
			left: 14px;
			top: 12px;
			font-size: 9.5px;
		}
		.card a {
			font-size: 9.5px;
			overflow-wrap: anywhere;
		}
		.projects {
			left: var(--gut);
			right: var(--gut);
			top: auto;
			bottom: 52px;
			width: auto;
			gap: 8px;
		}
		.projects li {
			height: 44px;
			padding: 0 16px;
		}
		.p-name {
			font-size: 14px;
		}
		.papers {
			grid-template-columns: 1fr;
			gap: 32px;
			padding: 110px var(--gut) 100px;
		}
		.papers-head {
			position: relative;
			top: 0;
		}
		.list,
		.papers-head {
			min-width: 0;
		}
		.paper {
			grid-template-columns: 84px minmax(0, 1fr);
			gap: 6px 16px;
		}
		.mark {
			width: 84px;
			height: 56px;
			grid-row: span 2;
		}
		.year {
			line-height: 1.2;
		}
		.title {
			font-size: 16px;
		}
		.photo-frame {
			left: var(--gut);
			right: var(--gut);
			top: 12%;
			width: auto;
			height: 42%;
			border-radius: 24px;
		}
		.photo-frame .still {
			border-radius: 24px;
		}
		.join .copy {
			left: var(--gut);
			right: var(--gut);
			top: 60%;
			margin-top: 0;
			width: auto;
		}
		.dir {
			grid-template-columns: 1fr 1fr;
		}
		.credit {
			display: none;
		}
		.tag {
			right: 12px;
			bottom: 40px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.line,
		.hint,
		.action {
			transition: none;
		}
	}
</style>
