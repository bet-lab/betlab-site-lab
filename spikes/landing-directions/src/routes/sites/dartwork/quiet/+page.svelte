<script lang="ts">
	import '@fontsource-variable/hanken-grotesk';
	import '@fontsource-variable/red-hat-mono';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/quiet/Header.svelte';
	import Scene from '#lib/dartwork/quiet/Scene.svelte';
	import { MEDIA } from '#lib/dartwork/quiet/media.js';

	const links = [
		{ name: 'About', href: '#about' },
		{ name: 'Products', href: '#products' }
	];

	const services = [
		{
			name: 'Research',
			text: 'We take problems that are not yet defined and start by deciding what to solve. We carry the work from hypothesis through experiment and computation to a conclusion, including joint research with universities and research institutes.'
		},
		{
			name: 'Systems',
			text: 'A conclusion does not end as a report. We deliver it as software and systems that run in the field. Whether that is a predictive model, an AI agent or a numerical program depends on the problem.'
		},
		{
			name: 'Solutions',
			text: 'Methods we have used across many projects become services, libraries and tools. Some are open source.'
		}
	];

	let hero = $state<HTMLElement>();
	let copy = $state<HTMLElement>();
	let root = $state<HTMLElement>();
	let reach = $state<HTMLElement>();
	let progress = $state(0);

	$effect(() => {
		const el = root;
		if (!el) return;
		const faders = [...el.querySelectorAll<HTMLElement>('[data-fade]')];
		const bar = 64;
		let raf = 0;
		const update = () => {
			raf = 0;
			if (hero) {
				const span = hero.offsetHeight - innerHeight;
				progress = span > 0 ? Math.min(1, Math.max(0, scrollY / span)) : 0;
			}
			// what passes beneath the header fades out before it reaches the bar
			for (const f of faders) {
				const box = f.getBoundingClientRect();
				const under = box.top < bar + 70 && box.bottom > 0 && scrollY > 0;
				const pinned = f.dataset.fade === 'stage' && box.top >= 0;
				const mask =
					under && !pinned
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
	<title>dartwork — From an open question to a running system</title>
	<meta
		name="description"
		content="Dartwork is a contract research and AI software company for engineering and science. Your problem, turned into results that work in the field."
	/>
</svelte:head>

<div class="q" id="top" bind:this={root}>
	<Header {links} />

	<main>
		<section class="hero" bind:this={hero}>
			<div class="stage" data-fade="stage">
				<Scene
					mode="hero"
					{progress}
					poster={`${MEDIA}/hero.webp`}
					posterPortrait={`${MEDIA}/hero-portrait.webp`}
					alt="A loose cloud of fine grey particles is drawn into a single thread, which opens into a sheet of ordered blue lines flowing out of the frame."
					keep={copy}
					top={64}
					eager
				/>
				<div class="hero-copy">
					<div class="hero-text" bind:this={copy}>
						<h1>From an open question to a running system.</h1>
						<p>Contract research and AI software for engineering and science.</p>
						<div class="actions">
							<a class="pill" href="mailto:contact@dartwork.io">Start a project</a>
							<a class="link" href="#products">See the products</a>
						</div>
					</div>
				</div>
			</div>
		</section>

		<section class="about band" id="about" data-fade>
			<div class="say">
				<h2>Your problem, turned into results that work in the field.</h2>
				<p>From research to software, in the form you need.</p>
			</div>
			<dl class="facts">
				<div>
					<dt>Founded</dt>
					<dd>February 2026</dd>
				</div>
				<div>
					<dt>Office</dt>
					<dd>Seoul, South Korea</dd>
				</div>
				<div>
					<dt>Services</dt>
					<dd>Engineering R&amp;D<br />AI software development</dd>
				</div>
				<div>
					<dt>Name</dt>
					<dd>d’artwork, for data artwork</dd>
				</div>
			</dl>
		</section>

		<section class="split band" id="services" data-fade>
			<h2>What we do</h2>
			<ul class="rows">
				{#each services as item (item.name)}
					<li>
						<h3>{item.name}</h3>
						<p>{item.text}</p>
					</li>
				{/each}
			</ul>
		</section>

		<section class="products band" id="products" data-fade>
			<div class="split">
				<h2>Products</h2>
				<p class="lede">Software we build. Services, libraries, and tools.</p>
			</div>

			<div class="shelf">
				<article class="product wide">
					<img
						src={`${MEDIA}/mpl-gallery.webp`}
						width="1680"
						height="1410"
						loading="lazy"
						decoding="async"
						alt="Nine charts drawn with dartwork-mpl: bars, lines, small multiples, a correlation matrix, a histogram, violins, stacked bars and a scatter plot with a fitted line."
					/>
					<div class="about-product">
						<h3>dartwork-mpl</h3>
						<p>
							A design system for matplotlib. Tell your coding agent “draw it” and get a figure you
							can put straight into a report or paper.
						</p>
						<p class="meta">Library · Python · MIT</p>
						<p class="doors">
							<a class="link" href="https://mpl.dartwork.io/" target="_blank" rel="noopener"
								>Browse the docs</a
							>
							<a
								class="link"
								href="https://github.com/dartworklabs/dartwork-mpl"
								target="_blank"
								rel="noopener">View the source</a
							>
						</p>
					</div>
				</article>

				<article class="product">
					<img
						src={`${MEDIA}/limn-viewer.webp`}
						width="1680"
						height="1050"
						loading="lazy"
						decoding="async"
						alt="The Limn viewer: a manuscript page with three numbered pins, and beside it the three notes with the source line each one reaches."
					/>
					<div class="about-product">
						<h3>Limn</h3>
						<p>
							A LaTeX revision tool for people and agents. Point at a spot in the PDF to reach the
							source line it came from.
						</p>
						<p class="meta">Tool · Python · AGPL-3.0</p>
						<p class="doors">
							<a
								class="link"
								href="https://github.com/dartworklabs/limn"
								target="_blank"
								rel="noopener">View the source</a
							>
						</p>
					</div>
				</article>
			</div>
		</section>

		<section class="how" id="how" data-fade>
			<Scene
				mode="flow"
				poster={`${MEDIA}/flow.webp`}
				posterPortrait={`${MEDIA}/flow-portrait.webp`}
				alt="Fine blue lines of particles run side by side across the frame."
			/>
			<div class="say">
				<h2>Research made faster by AI, delivered as verified results.</h2>
				<p>
					We study and refine the procedure of doing research with AI, and apply it to client work.
				</p>
			</div>
		</section>

		<section class="contact" id="contact" data-fade>
			<Scene
				mode="cloud"
				poster={`${MEDIA}/cloud.webp`}
				posterPortrait={`${MEDIA}/cloud-portrait.webp`}
				alt="A loose cloud of fine grey particles, a few of its strands beginning to gather into a thread."
				keep={reach}
			/>
			<div class="say">
				<h2>The problem does not have to be defined yet.</h2>
				<p>We start with you, from defining it.</p>
			</div>
			<div class="reach" bind:this={reach}>
				<a class="mail" href="mailto:contact@dartwork.io">contact@dartwork.io</a>
				<p>Projects, partnerships, investment. We typically respond within 2 business days.</p>
				<a class="pill" href="mailto:contact@dartwork.io">Start a project</a>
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
		--ink-3: #7a8090;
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
		font-feature-settings: 'ss01' off;
	}
	.q :global(*) {
		box-sizing: border-box;
	}
	h1,
	h2,
	h3,
	p,
	ul,
	dl,
	dd {
		margin: 0;
		padding: 0;
	}
	ul {
		list-style: none;
	}

	/* Type */
	h1 {
		font-size: clamp(40px, 4.6vw, 66px);
		line-height: 1.02;
		letter-spacing: -0.035em;
		font-weight: 500;
		max-width: 11.2em;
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
	.split > h2 {
		font-size: clamp(26px, 2.3vw, 33px);
		line-height: 1.15;
		letter-spacing: -0.025em;
		font-weight: 500;
	}
	.lede {
		font-size: clamp(19px, 1.55vw, 22px);
		line-height: 1.4;
		letter-spacing: -0.012em;
		color: var(--ink-2);
		max-width: 26em;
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

	/* Layout */
	.band {
		padding: clamp(88px, 11vw, 168px) var(--pad) 0;
	}
	.split {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		align-items: start;
	}
	.split > h2 {
		grid-column: 1 / span 4;
	}
	.split > :not(h2) {
		grid-column: 5 / -1;
	}

	/* Hero */
	.hero {
		height: 180svh;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		min-height: 560px;
		overflow: hidden;
	}
	.hero-copy {
		position: absolute;
		inset: 0;
		padding: var(--bar) var(--pad) 0;
		display: flex;
		align-items: center;
		pointer-events: none;
	}
	.hero-text {
		pointer-events: auto;
		padding-bottom: 7vh;
	}
	.hero-text p {
		margin-top: 26px;
		font-size: clamp(18px, 1.45vw, 21px);
		line-height: 1.4;
		letter-spacing: -0.012em;
		color: var(--ink-2);
		max-width: 22em;
	}
	.actions {
		margin-top: 34px;
		display: flex;
		align-items: center;
		gap: 26px;
	}

	/* About */
	.about {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		align-items: end;
		padding-top: clamp(72px, 8vw, 120px);
	}
	.about .say {
		grid-column: 1 / span 8;
	}
	.facts {
		grid-column: 10 / -1;
		display: grid;
		font-size: 14px;
		line-height: 1.45;
	}
	.facts div {
		display: grid;
		grid-template-columns: 84px 1fr;
		padding: 11px 0 12px;
		border-top: 1px solid var(--rule);
	}
	.facts dt {
		color: var(--ink-2);
	}

	/* What we do */
	.rows li {
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		column-gap: 24px;
		padding: 26px 0 30px;
		border-top: 1px solid var(--rule);
	}
	.rows li:last-child {
		border-bottom: 1px solid var(--rule);
	}
	.rows h3 {
		grid-column: 1 / span 3;
		font-size: clamp(22px, 1.8vw, 26px);
		line-height: 1.2;
		letter-spacing: -0.022em;
		font-weight: 500;
	}
	.rows p {
		grid-column: 4 / -1;
		color: var(--ink-2);
		max-width: 34em;
	}

	/* Products */
	.shelf {
		margin-top: clamp(48px, 5.5vw, 80px);
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		align-items: start;
	}
	.product {
		grid-column: 8 / -1;
		margin-top: clamp(64px, 9vw, 136px);
	}
	.product.wide {
		grid-column: 1 / span 6;
		margin-top: 0;
	}
	.product img {
		display: block;
		width: 100%;
		height: auto;
		border-radius: 6px;
		border: 1px solid var(--rule);
		background: #fff;
	}
	.about-product {
		margin-top: 22px;
	}
	.product h3 {
		font-size: clamp(22px, 1.8vw, 26px);
		line-height: 1.2;
		letter-spacing: -0.022em;
		font-weight: 500;
	}
	.about-product > p:not(.meta, .doors) {
		margin-top: 8px;
		color: var(--ink-2);
		max-width: 30em;
	}
	.product .meta {
		margin-top: 14px;
	}
	.doors {
		margin-top: 18px;
		display: flex;
		gap: 24px;
	}

	/* How we work */
	.how {
		position: relative;
		margin-top: clamp(88px, 11vw, 168px);
		min-height: min(86svh, 760px);
		padding: clamp(56px, 7vw, 104px) var(--pad) 0;
		overflow: hidden;
	}
	.how .say,
	.contact .say,
	.reach {
		position: relative;
	}
	.how .say {
		max-width: 16.5em;
		font-size: clamp(28px, 3.25vw, 47px);
	}
	.how .say h2,
	.how .say p {
		font-size: inherit;
	}
	.how .say p {
		margin-top: 22px;
		font-size: clamp(18px, 1.45vw, 21px);
		line-height: 1.4;
		letter-spacing: -0.012em;
		font-weight: 400;
		color: var(--ink-2);
		max-width: 22em;
		text-wrap: pretty;
	}

	/* Contact */
	.contact {
		position: relative;
		min-height: min(100svh, 860px);
		padding: clamp(88px, 11vw, 168px) var(--pad) clamp(72px, 8vw, 120px);
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
	}
	.contact .say {
		max-width: 60%;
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

	@media (max-width: 1100px) {
		.about .say {
			grid-column: 1 / span 12;
		}
		.facts {
			grid-column: 1 / span 7;
			margin-top: 56px;
		}
		.contact .say {
			max-width: 80%;
		}
	}

	@media (max-width: 720px) {
		.q {
			font-size: 16px;
		}
		.hero {
			height: 170svh;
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
			max-width: 17em;
		}
		.actions {
			margin-top: 26px;
			gap: 22px;
		}
		.split {
			display: block;
		}
		.split > h2 {
			margin-bottom: 20px;
		}
		.facts {
			grid-column: 1 / -1;
			margin-top: 44px;
		}
		.rows {
			margin-top: 28px;
		}
		.rows li {
			display: block;
			padding: 20px 0 24px;
		}
		.rows p {
			margin-top: 8px;
		}
		.shelf {
			display: block;
		}
		.product {
			margin-top: 56px;
		}
		.how {
			min-height: 640px;
		}
		.contact {
			min-height: 720px;
			justify-content: flex-start;
			padding-top: 72px;
		}
		.contact .say {
			max-width: none;
		}
		.foot-top {
			flex-direction: column;
			align-items: flex-start;
			gap: 8px;
		}
		footer nav {
			justify-content: flex-start;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hero {
			height: auto;
		}
		.stage {
			position: relative;
		}
	}
</style>
