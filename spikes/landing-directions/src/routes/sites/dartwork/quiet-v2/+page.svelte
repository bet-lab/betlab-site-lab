<script lang="ts">
	import '@fontsource-variable/hanken-grotesk';
	import '@fontsource-variable/red-hat-mono';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Cloud from '#lib/dartwork/quiet-v2/Cloud.svelte';
	import Header from '#lib/dartwork/quiet-v2/Header.svelte';
	import { MEDIA } from '#lib/dartwork/quiet-v2/media.js';
	import { HOLD_START, SEGS, STAGE_SCREENS, fieldAt } from '#lib/dartwork/quiet-v2/score.js';

	const links = [
		{ name: 'Fields', href: '#fields' },
		{ name: 'About', href: '#path' },
		{ name: 'Open source', href: '#open-source' }
	];

	const fields = [
		{
			name: 'Bayesian inference',
			line: 'Estimating what cannot be measured directly from limited data, with the uncertainty stated.',
			still: 'bayes',
			alt: 'A posterior distribution over two parameters, drawn as stacked contour lines that rise to a narrow peak above a wide scatter of prior samples.'
		},
		{
			name: 'Machine learning',
			line: 'Predictive models and learned representations, carried over to where data is scarce.',
			still: 'ml',
			alt: 'Clusters of points along a curved manifold in a representation space. A small set of blue points from another domain sits inside the grey clusters.'
		},
		{
			name: 'Molecular chemistry',
			line: 'Computation at the level of molecules: structures, bonds and lattices.',
			still: 'chem',
			alt: 'A diamond lattice of atoms and bonds seen at an angle. The cage-shaped molecule at its centre is drawn in blue.'
		},
		{
			name: 'Energy systems',
			line: 'Heat and flow in equipment, buildings and the ground.',
			still: 'energy',
			alt: 'Streamlines bend around a staggered bank of tubes. Blue heat leaves the tube walls and trails downstream.'
		},
		{
			name: 'Numerical simulation',
			line: 'Numerical analysis algorithms and programs, tailored to the problem.',
			still: 'mesh',
			alt: 'A triangular mesh of an L-shaped domain, lifted into the surface of its solution and refined toward the inner corner.'
		}
	];

	const steps = [
		{
			name: 'Define the question',
			text: 'We take problems that are not yet defined and start by deciding what to solve.'
		},
		{
			name: 'Experiment and compute',
			text: 'From hypothesis through experiment and computation to a conclusion.'
		},
		{
			name: 'Run it in the field',
			text: 'The conclusion becomes software that runs in the field: a predictive model, an AI agent or a numerical program.'
		}
	];

	const tools = [
		{
			name: 'dartwork-mpl',
			what: 'A design system for matplotlib.',
			license: 'MIT',
			href: 'https://mpl.dartwork.io/'
		},
		{
			name: 'Limn',
			what: 'A LaTeX revision tool for people and agents.',
			license: 'AGPL-3.0',
			href: 'https://github.com/dartworklabs/limn'
		}
	];

	let root = $state<HTMLElement>();
	let wrap = $state<HTMLElement>();
	let heroSlot = $state<HTMLElement>();
	let fieldSlot = $state<HTMLElement>();
	let pathSlot = $state<HTMLElement>();
	let reachSlot = $state<HTMLElement>();
	let live = $state(false);
	let flat = $state(false);
	let g = $state(0);

	const field = $derived(fieldAt(g));
	const heroOn = $derived(Math.max(0, Math.min(1, 1 - (g - 0.08) / 0.3)));
	const fieldsOn = $derived(Math.max(0, Math.min(1, (g - 0.42) / 0.3)));
	// where "See the fields" lands: the first field, complete
	const fieldsMark = HOLD_START + SEGS[0].span + SEGS[1].span * 0.4;
	// dev only: ?bare hides the words, which is how the stills are captured
	let bare = $state(false);

	$effect(() => {
		if (import.meta.env.DEV) bare = new URLSearchParams(location.search).has('bare');
	});

	$effect(() => {
		const el = root;
		if (!el) return;
		const faders = [...el.querySelectorAll<HTMLElement>('[data-fade]')];
		const bar = 64;
		let raf = 0;
		const update = () => {
			raf = 0;
			// what passes beneath the header fades out before it reaches the bar
			for (const f of faders) {
				const box = f.getBoundingClientRect();
				const under = box.top < bar + 70 && box.bottom > 0 && scrollY > 0;
				const mask = under
					? `linear-gradient(to bottom, transparent ${Math.round(bar - 6 - box.top)}px, #000 ${Math.round(bar + 70 - box.top)}px)`
					: '';
				if (f.dataset.mask !== mask) {
					f.dataset.mask = mask;
					f.style.setProperty('-webkit-mask-image', mask);
					f.style.setProperty('mask-image', mask);
				}
			}
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			if (raf) cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});
</script>

<svelte:head>
	<title>dartwork — One team for engineering problems of every kind</title>
	<meta
		name="description"
		content="Dartwork is a contract research and AI software company for engineering and science. We work across Bayesian inference, machine learning, molecular chemistry, energy systems and numerical simulation."
	/>
</svelte:head>

<div class="q" class:flat class:bare id="top" bind:this={root}>
	<Cloud
		{wrap}
		slots={() => ({
			hero: heroSlot,
			field: fieldSlot,
			path: pathSlot,
			reach: reachSlot
		})}
		top={64}
		onscore={(v) => (g = v)}
		onflat={() => (flat = true)}
		bind:live
	/>
	<Header {links} />

	<main>
		<section class="breadth" bind:this={wrap} style:--screens={STAGE_SCREENS}>
			<span class="mark" id="fields" style:top={`calc(${fieldsMark} * 100svh)`}></span>
			<div class="stage">
				<picture class="first" class:gone={live}>
					<source media="(max-aspect-ratio: 4/5)" srcset={`${MEDIA}/cloud-portrait.webp`} />
					<img
						src={`${MEDIA}/cloud.webp`}
						alt="A loose cloud of fine grey strands, folded over itself, with a few strands of blue running through it."
						fetchpriority="high"
						decoding="async"
					/>
				</picture>
				<div class="slot hero-slot" bind:this={heroSlot}></div>
				<div class="slot field-slot" bind:this={fieldSlot}></div>

				<div class="hero-copy" style:opacity={flat ? 1 : heroOn} inert={!flat && heroOn < 0.05}>
					<div class="hero-text" data-keep={flat || heroOn > 0.3 ? '' : undefined}>
						<h1>One team for engineering problems of every kind.</h1>
						<p>
							Contract research and AI software for engineering and science. Bring the problem in
							whatever shape it is.
						</p>
						<div class="actions">
							<a class="pill" href="mailto:contact@dartwork.io">Bring us a problem</a>
							<a class="link" href="#fields">See the fields</a>
						</div>
					</div>
				</div>

				<div class="fields" style:opacity={flat ? 1 : fieldsOn}>
					<ul data-keep={flat || fieldsOn > 0.3 ? '' : undefined}>
						{#each fields as item, i (item.name)}
							<li class:on={flat || i === field}>
								{#if flat}
									<picture>
										<source
											media="(max-aspect-ratio: 4/5)"
											srcset={`${MEDIA}/${item.still}-portrait.webp`}
										/>
										<img src={`${MEDIA}/${item.still}.webp`} alt={item.alt} loading="lazy" decoding="async" />
									</picture>
								{/if}
								<h2>{item.name}</h2>
								<p>{item.line}</p>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</section>

		<section class="path" id="path" data-fade>
			<div class="say" data-keep>
				<h2>From an open question to a running system.</h2>
				<p>Research made faster by AI, delivered as verified results.</p>
			</div>
			<div class="slot path-slot" bind:this={pathSlot}>
				{#if flat}
					<picture>
						<source media="(max-width: 719px)" srcset={`${MEDIA}/path-portrait.webp`} />
						<img
							src={`${MEDIA}/path.webp`}
							alt="A loose grey cloud is drawn into a single thread, which opens into a sheet of ordered blue lines."
							loading="lazy"
							decoding="async"
						/>
					</picture>
				{/if}
			</div>
			<ol class="steps">
				{#each steps as step (step.name)}
					<li>
						<h3>{step.name}</h3>
						<p>{step.text}</p>
					</li>
				{/each}
			</ol>
		</section>

		<section class="open" id="open-source" data-fade>
			<div class="rows" data-keep>
				<h2>Open source</h2>
				<ul>
					{#each tools as tool (tool.name)}
						<li>
							<a href={tool.href} target="_blank" rel="noopener">{tool.name}</a>
							<p>{tool.what}</p>
							<span class="meta">{tool.license}</span>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section class="contact" id="contact" data-fade>
			<div class="slot reach-slot" bind:this={reachSlot}>
				{#if flat}
					<picture>
						<source media="(max-width: 719px)" srcset={`${MEDIA}/reach-portrait.webp`} />
						<img
							src={`${MEDIA}/reach.webp`}
							alt="A loose cloud of fine grey strands, folded over itself."
							loading="lazy"
							decoding="async"
						/>
					</picture>
				{/if}
			</div>
			<div class="say" data-keep>
				<h2>The problem does not have to be defined yet.</h2>
				<p>We start with you, from defining it.</p>
			</div>
			<div class="reach" data-keep>
				<a class="mail" href="mailto:contact@dartwork.io">contact@dartwork.io</a>
				<p>Projects, partnerships, investment. We typically respond within 2 business days.</p>
				<a class="pill" href="mailto:contact@dartwork.io">Bring us a problem</a>
			</div>
		</section>
	</main>

	<footer data-fade>
		<div class="foot-top">
			<a class="foot-logo" href="#top"><Wordmark height={20} label="dartwork" /></a>
			<nav aria-label="Footer">
				{#each links as link (link.name)}
					<a href={link.href}>{link.name}</a>
				{/each}
				<a href="#contact">Contact</a>
			</nav>
		</div>
		<div class="foot-legal">
			<p>© 2026 Dartwork Co., Ltd. All rights reserved.</p>
			<p>Dartwork Co., Ltd. · CEO Sangwon Lee · Business Registration No. 892-81-03744</p>
		</div>
	</footer>
</div>

<style>
	:global(html) {
		-webkit-text-size-adjust: 100%;
		scroll-padding-top: 72px;
	}
	:global(body) {
		margin: 0;
		background: #f4f5f7;
	}

	.q {
		--bg: #f4f5f7;
		--ink: #10131b;
		--ink-2: #585e6c;
		--ink-3: #6a7080;
		--rule: rgb(16 19 27 / 0.1);
		--rule-2: rgb(16 19 27 / 0.22);
		--accent: #1c32d6;
		--pad: clamp(20px, 5.6vw, 88px);
		--bar: 64px;
		--sans: 'Hanken Grotesk Variable', ui-sans-serif, system-ui, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, monospace;

		background: var(--bg);
		color: var(--ink);
		font-family: var(--sans);
		font-size: 17px;
		line-height: 1.55;
		font-weight: 400;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.q :global(*) {
		box-sizing: border-box;
	}
	h1,
	h2,
	h3,
	p,
	ul,
	ol {
		margin: 0;
		padding: 0;
	}
	ul,
	ol {
		list-style: none;
	}
	main,
	footer {
		position: relative;
		z-index: 1;
	}

	/* Type */
	h1 {
		font-size: clamp(40px, 4.6vw, 66px);
		line-height: 1.02;
		letter-spacing: -0.035em;
		font-weight: 500;
		max-width: 10.4em;
		text-wrap: balance;
	}
	.say h2,
	.say p {
		font-size: clamp(28px, 3.25vw, 47px);
		line-height: 1.14;
		letter-spacing: -0.028em;
		font-weight: 500;
		text-wrap: balance;
	}
	.say p {
		color: var(--ink-3);
	}
	.meta {
		font-family: var(--mono);
		font-size: 13px;
		line-height: 1.5;
		letter-spacing: 0;
		color: var(--ink-2);
	}

	/* Actions */
	.pill {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 20px 1px;
		border-radius: 999px;
		background: var(--accent);
		color: #fff;
		font-size: 15px;
		font-weight: 500;
		letter-spacing: -0.005em;
		text-decoration: none;
		transition: background-color 0.18s ease;
	}
	.pill:hover {
		background: #1426ad;
	}
	.link {
		color: var(--ink);
		font-size: 15px;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 5px;
		transition: text-decoration-color 0.18s ease;
	}
	.link:hover {
		text-decoration-color: var(--ink);
	}
	.q :global(a:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
		border-radius: 4px;
	}
	.pill:focus-visible {
		border-radius: 999px;
	}

	.slot {
		pointer-events: none;
	}
	.slot picture,
	.slot img {
		display: block;
		width: 100%;
		height: 100%;
	}
	.slot img {
		object-fit: contain;
	}

	/* The stage: the opening and the five fields */
	.breadth {
		position: relative;
		height: calc((1 + var(--screens)) * 100svh);
	}
	.mark {
		position: absolute;
		left: 0;
		width: 1px;
		height: 1px;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		min-height: 560px;
		overflow: hidden;
	}
	.first,
	.first img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.first img {
		object-fit: cover;
	}
	.first {
		transition: opacity 0.5s ease;
	}
	.first.gone {
		opacity: 0;
	}
	.hero-slot {
		position: absolute;
		left: 36%;
		right: -6%;
		top: 2%;
		bottom: -4%;
	}
	.field-slot {
		position: absolute;
		left: 43%;
		right: calc(var(--pad) * 0.6);
		top: calc(var(--bar) + 3vh);
		bottom: 5vh;
	}
	.hero-copy {
		position: absolute;
		inset: 0;
		padding: var(--bar) var(--pad) 0;
		display: flex;
		align-items: center;
	}
	.hero-text {
		padding-bottom: 7vh;
	}
	.hero-text p {
		margin-top: 26px;
		font-size: clamp(18px, 1.45vw, 21px);
		line-height: 1.4;
		letter-spacing: -0.012em;
		color: var(--ink-2);
		max-width: 25em;
		text-wrap: pretty;
	}
	.actions {
		margin-top: 34px;
		display: flex;
		align-items: center;
		gap: 26px;
	}

	.fields {
		position: absolute;
		inset: 0;
		padding: var(--bar) var(--pad) 0;
		display: flex;
		align-items: center;
		pointer-events: none;
	}
	.fields ul {
		display: grid;
		width: min(36vw, 520px);
		padding-bottom: 4vh;
	}
	.fields li {
		display: contents;
	}
	.fields h2 {
		font-size: clamp(27px, 2.9vw, 42px);
		line-height: 1.2;
		letter-spacing: -0.03em;
		font-weight: 500;
		color: var(--ink-3);
		transition:
			color 0.3s ease,
			opacity 0.3s ease;
	}
	.fields li.on h2 {
		color: var(--ink);
		opacity: 1;
	}
	.fields p {
		grid-row: 6;
		grid-column: 1;
		margin-top: 30px;
		padding-top: 22px;
		border-top: 1px solid var(--rule-2);
		min-height: 5.6em;
		font-size: clamp(17px, 1.35vw, 19.5px);
		line-height: 1.42;
		letter-spacing: -0.01em;
		color: var(--ink-2);
		opacity: 0;
		transition: opacity 0.3s ease;
	}
	.fields li.on p {
		opacity: 1;
	}

	/* The way the work goes */
	.path {
		padding: clamp(72px, 9vw, 136px) 0 0;
	}
	.path .say {
		padding: 0 var(--pad);
		max-width: calc(19em + 2 * var(--pad));
		font-size: clamp(28px, 3.25vw, 47px);
	}
	.path .say h2,
	.path .say p {
		font-size: inherit;
	}
	.path-slot {
		margin-top: clamp(24px, 3vw, 44px);
		height: clamp(230px, 34vh, 340px);
	}
	.steps {
		padding: 0 var(--pad);
		display: grid;
		grid-template-columns: 30fr 24fr 46fr;
		column-gap: 24px;
	}
	.steps li {
		padding-top: 18px;
		border-top: 1px solid var(--rule-2);
	}
	.steps h3 {
		font-size: clamp(20px, 1.7vw, 24px);
		line-height: 1.2;
		letter-spacing: -0.022em;
		font-weight: 500;
	}
	.steps p {
		margin-top: 8px;
		font-size: 16px;
		line-height: 1.5;
		color: var(--ink-2);
		max-width: 24em;
	}

	/* Open source: a ledger on the columns of the three steps above it */
	.open {
		margin-top: clamp(64px, 7.4vw, 112px);
		padding: 0 var(--pad);
	}
	.rows {
		display: grid;
		grid-template-columns: 30fr 24fr 46fr;
		column-gap: 24px;
		align-items: baseline;
		border-top: 1px solid var(--rule-2);
		border-bottom: 1px solid var(--rule);
	}
	.open h2 {
		grid-column: 1;
		font-size: clamp(20px, 1.7vw, 24px);
		line-height: 1.2;
		letter-spacing: -0.022em;
		font-weight: 500;
	}
	.open ul {
		grid-column: 2 / -1;
	}
	.open li {
		display: grid;
		grid-template-columns: 24fr 46fr;
		column-gap: 24px;
		align-items: baseline;
		padding: 18px 0 20px;
	}
	.open li + li {
		border-top: 1px solid var(--rule);
	}
	.open a {
		grid-column: 1;
		justify-self: start;
		font-size: 17px;
		line-height: 1.4;
		font-weight: 500;
		letter-spacing: -0.01em;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 5px;
		transition: text-decoration-color 0.18s ease;
	}
	.open a:hover {
		text-decoration-color: var(--ink);
	}
	.open p {
		grid-column: 2;
		grid-row: 1;
		padding-right: 7.5em;
		font-size: 16px;
		line-height: 1.45;
		color: var(--ink-2);
	}
	.open .meta {
		grid-column: 2;
		grid-row: 1;
		justify-self: end;
	}

	/* Contact */
	.contact {
		position: relative;
		/* the cloud's slot runs past the right edge; it must not widen the page */
		overflow-x: clip;
		min-height: min(96svh, 840px);
		padding: clamp(96px, 12vw, 184px) var(--pad) clamp(72px, 8vw, 120px);
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}
	.reach-slot {
		position: absolute;
		left: 46%;
		right: calc(var(--pad) * 0.4);
		top: 9%;
		bottom: 6%;
	}
	.contact .say,
	.reach {
		position: relative;
	}
	.contact .say {
		max-width: 56%;
	}
	.reach {
		margin-top: clamp(36px, 4vw, 56px);
		display: grid;
		justify-items: start;
		width: fit-content;
		max-width: 100%;
	}
	.mail {
		font-size: clamp(22px, 2.05vw, 30px);
		line-height: 1.2;
		letter-spacing: -0.024em;
		font-weight: 500;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: var(--rule-2);
		text-underline-offset: 6px;
		transition: text-decoration-color 0.18s ease;
	}
	.mail:hover {
		text-decoration-color: var(--ink);
	}
	.reach p {
		margin-top: 12px;
		font-size: 15px;
		color: var(--ink-2);
		max-width: 24em;
	}
	.reach .pill {
		margin-top: 28px;
	}

	/* Footer */
	footer {
		padding: 0 var(--pad) 36px;
	}
	.foot-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		padding: 26px 0;
		border-top: 1px solid var(--rule);
	}
	.foot-logo {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--ink);
	}
	footer nav {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px 28px;
	}
	footer nav a {
		font-size: 14px;
		line-height: 44px;
		color: var(--ink-2);
		text-decoration: none;
		transition: color 0.18s ease;
	}
	footer nav a:hover {
		color: var(--ink);
	}
	.foot-legal {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 6px 24px;
		font-size: 13px;
		color: var(--ink-2);
	}

	/* dev only: the words step aside while a still is captured */
	.bare .hero-copy,
	.bare .fields,
	.bare .say,
	.bare .steps,
	.bare .open,
	.bare .reach,
	.bare :global(header),
	.bare footer {
		visibility: hidden;
	}

	/* Without the live cloud: every shape is a still, in the order of the page */
	.flat .breadth {
		height: auto;
	}
	.flat .stage {
		position: relative;
		height: auto;
		min-height: 0;
		overflow: visible;
	}
	.flat .first {
		height: 100svh;
		min-height: 560px;
	}
	.flat .hero-copy {
		position: relative;
		height: 100svh;
		min-height: 560px;
	}
	.flat .hero-slot,
	.flat .field-slot {
		display: none;
	}
	.flat .fields {
		position: relative;
		display: block;
		padding: clamp(40px, 6vw, 96px) var(--pad) 0;
		pointer-events: auto;
	}
	.flat .fields ul {
		display: block;
		width: auto;
		padding: 0;
	}
	.flat .fields li {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		align-items: center;
		padding: clamp(28px, 4vw, 56px) 0;
		border-top: 1px solid var(--rule);
	}
	.flat .fields li picture {
		grid-column: 6 / -1;
		grid-row: 1 / span 2;
	}
	.flat .fields li img {
		display: block;
		width: 100%;
		height: auto;
	}
	.flat .fields h2 {
		grid-column: 1 / span 5;
		align-self: end;
	}
	.flat .fields p {
		grid-column: 1 / span 4;
		grid-row: 2;
		align-self: start;
		margin-top: 16px;
		padding-top: 0;
		border-top: 0;
		min-height: 0;
	}

	@media (max-width: 1100px) {
		.fields ul {
			width: min(40vw, 440px);
		}
		.field-slot {
			left: 46%;
		}
		.open p {
			padding-right: 0;
		}
		.open .meta {
			grid-column: 1;
			grid-row: 2;
			justify-self: start;
			margin-top: 2px;
		}
		.contact .say {
			max-width: 70%;
		}
	}

	@media (max-width: 719px) {
		.q {
			font-size: 16px;
		}
		.hero-slot {
			left: -22%;
			right: -22%;
			top: 44%;
			bottom: -8%;
		}
		.field-slot {
			left: 10px;
			right: 10px;
			top: 45%;
			bottom: 2%;
		}
		.hero-copy {
			align-items: flex-start;
			padding-top: calc(var(--bar) + 36px);
		}
		.hero-text {
			padding-bottom: 0;
		}
		.hero-text p {
			margin-top: 18px;
			max-width: 19em;
		}
		.actions {
			margin-top: 26px;
			gap: 22px;
		}
		.fields {
			align-items: flex-start;
			padding-top: calc(var(--bar) + 20px);
		}
		.fields ul {
			width: 100%;
			padding-bottom: 0;
		}
		.fields h2 {
			font-size: 25px;
			line-height: 1.24;
		}
		.fields p {
			margin-top: 14px;
			padding-top: 12px;
			font-size: 16px;
			min-height: 0;
			max-width: 21em;
		}
		.path {
			display: grid;
			grid-template-columns: 96px 1fr;
			column-gap: 8px;
			padding: 72px var(--pad) 0 0;
		}
		.path .say {
			grid-column: 1 / -1;
			padding-right: 0;
		}
		.path-slot {
			grid-column: 1;
			grid-row: 2;
			margin-top: 28px;
			height: auto;
			min-height: 520px;
		}
		.steps {
			grid-column: 2;
			grid-row: 2;
			margin-top: 28px;
			padding: 0;
			display: grid;
			grid-template-columns: none;
			grid-template-rows: 30fr 24fr 46fr;
		}
		.steps li {
			padding-top: 14px;
		}
		.open {
			margin-top: 40px;
		}
		.rows {
			display: block;
		}
		.open h2 {
			padding: 16px 0 18px;
			font-size: 20px;
		}
		.open li {
			grid-template-columns: minmax(0, 1fr) auto;
			column-gap: 16px;
			padding: 15px 0 17px;
			border-top: 1px solid var(--rule);
		}
		.open p {
			grid-column: 1 / -1;
			grid-row: 2;
			margin-top: 4px;
		}
		.open .meta {
			grid-column: 2;
			grid-row: 1;
			justify-self: end;
			margin-top: 0;
		}
		.contact {
			min-height: 760px;
			justify-content: flex-start;
			padding-top: 96px;
		}
		.contact .say {
			max-width: none;
		}
		.reach-slot {
			left: -8%;
			right: -8%;
			top: 50%;
			bottom: 0;
		}
		.foot-top {
			flex-direction: column;
			align-items: flex-start;
			gap: 8px;
		}
		footer nav {
			justify-content: flex-start;
		}
		.flat .fields li {
			display: block;
		}
		.flat .fields li picture {
			display: block;
			margin-bottom: 20px;
		}
	}
</style>
