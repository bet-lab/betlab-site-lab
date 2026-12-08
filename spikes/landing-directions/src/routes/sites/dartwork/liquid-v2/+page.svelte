<script lang="ts">
	import '@fontsource-variable/archivo/wdth.css';
	import Header from '#lib/dartwork/liquid-v2/Header.svelte';
	import Footer from '#lib/dartwork/liquid-v2/Footer.svelte';
	import Surface from '#lib/dartwork/liquid-v2/Surface.svelte';
	import { ABOUT, CONTACT, EMAIL, FIELDS, HERO, WORKS } from '#lib/dartwork/liquid-v2/content.js';

	let root = $state<HTMLElement>();
	let foot = $state<HTMLElement>();
	let live = $state(false);
</script>

<svelte:head>
	<title>dartwork — From an open question to a running system</title>
	<meta
		name="description"
		content="Dartwork takes on engineering problems across fields, from molecules and heat to inference, learning and control, and carries each one from research to software that runs in the field."
	/>
	<meta name="theme-color" content="#0b0d0f" />
</svelte:head>

<div class="dw" class:live bind:this={root}>
	<Surface {root} {foot} bind:live />
	<Header flat={!live} />

	<main>
		<section class="scene hero" id="top" data-surface="open">
			<canvas class="plate" aria-hidden="true"></canvas>
			<div class="copy">
				<div class="block" data-still>
					<h1>{HERO.title}</h1>
					<p class="lead">{HERO.lead}</p>
					<p class="actions">
						<a class="primary" href={HERO.primary.href}>{HERO.primary.label}</a>
						<a class="plain" href={HERO.secondary.href}>{HERO.secondary.label}</a>
					</p>
				</div>
			</div>
		</section>

		<div id="fields">
			{#each FIELDS as field (field.id)}
				<section class="scene field" id={field.id} data-surface={field.surface}>
					<canvas class="plate" aria-hidden="true"></canvas>
					<div class="copy">
						<div class="block" data-still>
							<h2>{field.name}</h2>
							<p class="line">{field.line}</p>
						</div>
					</div>
				</section>
			{/each}
		</div>

		<section class="scene about" id="about" data-surface="align" data-steps={ABOUT.steps.length}>
			<canvas class="plate" aria-hidden="true"></canvas>
			<div class="copy">
				<div class="block wide" data-still>
					<h2 class="say">{ABOUT.title}</h2>
					<ol class="steps">
						{#each ABOUT.steps as step (step.title)}
							<li>
								<h3>{step.title}</h3>
								<p>{step.line}</p>
							</li>
						{/each}
					</ol>
				</div>
			</div>
		</section>

		<section class="scene works" id="works" data-surface="swell">
			<canvas class="plate" aria-hidden="true"></canvas>
			<div class="copy">
				<div class="block wide" data-still>
					<h2 class="say">{WORKS.title}</h2>
					<ul class="tools">
						{#each WORKS.tools as tool (tool.name)}
							<li>
								<a href={tool.href} rel="external">{tool.name}</a>
								<p>{tool.note}</p>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</section>

		<section class="scene contact" id="contact" data-surface="still">
			<canvas class="plate" aria-hidden="true"></canvas>
			<div class="copy">
				<div class="block" data-still>
					<h2 class="close">{CONTACT.title}</h2>
					<p class="lead">{CONTACT.line}</p>
					<p class="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
					<p class="reply">{CONTACT.reply}</p>
				</div>
			</div>
		</section>
	</main>

	<Footer bind:el={foot} />
</div>

<style>
	:global(html) {
		background: #0b0d0f;
		scroll-behavior: smooth;
	}
	:global(body) {
		margin: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html) {
			scroll-behavior: auto;
		}
	}

	.dw {
		--ink: #0b0d0f;
		--text: #eef1f3;
		--text-2: #b9c0c6;
		--text-3: #a9b0b7;
		--line: rgb(238 241 243 / 0.17);
		--header: 72px;
		--gutter: max(24px, 4.4vw);

		position: relative;
		background: var(--ink);
		color: var(--text);
		font-family: 'Archivo Variable', 'Helvetica Neue', Arial, sans-serif;
		font-size: 16px;
		font-weight: 400;
		line-height: 1.5;
		font-synthesis: none;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.dw :global(*),
	.dw :global(*::before),
	.dw :global(*::after) {
		box-sizing: border-box;
	}
	.dw :global(::selection) {
		background: rgb(238 241 243 / 0.26);
	}

	main {
		position: relative;
		z-index: 1;
	}

	/* Without the pinned stage (reduced motion, or before the page wakes) scenes are plain
	   blocks, one screen each, with their words at the bottom left. */
	.scene {
		position: relative;
		display: grid;
		min-height: 100vh;
		min-height: 100svh;
		scroll-margin-top: 0;
	}
	.plate {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.copy {
		position: relative;
		display: grid;
		align-content: end;
		justify-items: start;
		padding: calc(var(--header) + 32px) var(--gutter) clamp(56px, 10.5vh, 104px);
	}

	/* Pinned: a scene is a length of scroll, and its words stay in place over the surface. */
	.live .scene {
		min-height: 0;
		height: 95vh;
	}
	.live .hero,
	.live .contact {
		height: 100vh;
	}
	.live .works {
		height: 80vh;
	}
	.live .plate {
		display: none;
	}
	.live .copy {
		position: fixed;
		inset: 0;
		opacity: 0;
		pointer-events: none;
		will-change: opacity, transform;
	}
	.live .hero .copy {
		opacity: 1;
	}
	.live .copy:global(.on) .block {
		pointer-events: auto;
	}

	.block {
		max-width: 41rem;
	}
	.block.wide {
		width: 100%;
		max-width: 66rem;
	}

	h1,
	h2,
	h3,
	p,
	ol,
	ul {
		margin: 0;
	}
	ol,
	ul {
		padding: 0;
		list-style: none;
	}

	h1 {
		max-width: 11.5em;
		font-size: clamp(2.5rem, 4.9vw, 4.5rem);
		font-weight: 470;
		font-stretch: 108%;
		line-height: 1.04;
		letter-spacing: -0.024em;
		text-wrap: balance;
	}
	.lead {
		max-width: 33em;
		margin-top: 26px;
		color: var(--text);
		font-size: clamp(1.0625rem, 1.32vw, 1.25rem);
		line-height: 1.5;
		text-wrap: pretty;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		margin-top: 34px;
	}
	.primary {
		display: inline-flex;
		align-items: center;
		height: 48px;
		padding: 0 22px;
		border-radius: 2px;
		background: var(--text);
		color: var(--ink);
		font-size: 1rem;
		font-weight: 560;
		text-decoration: none;
		transition: background-color 0.2s ease;
	}
	.primary:hover {
		background: #fff;
	}
	.plain {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--text);
		font-size: 1rem;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: rgb(238 241 243 / 0.45);
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.2s ease;
	}
	.plain:hover {
		text-decoration-color: var(--text);
	}

	.field h2 {
		font-size: clamp(3rem, 6.1vw, 5.5rem);
		font-weight: 440;
		font-stretch: 108%;
		line-height: 1;
		letter-spacing: -0.03em;
	}
	.line {
		max-width: 27em;
		margin-top: 22px;
		font-size: clamp(1.0625rem, 1.4vw, 1.3125rem);
		line-height: 1.48;
		text-wrap: pretty;
	}

	.say {
		max-width: 19em;
		font-size: clamp(1.75rem, 3vw, 2.75rem);
		font-weight: 460;
		font-stretch: 108%;
		line-height: 1.12;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.steps {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 40px;
		margin-top: 44px;
	}
	.steps li {
		padding-top: 18px;
		border-top: 1px solid var(--text);
		transition: border-color 0.35s ease;
	}
	.steps h3 {
		font-size: 1.1875rem;
		font-weight: 560;
		line-height: 1.3;
		letter-spacing: -0.005em;
		transition: color 0.35s ease;
	}
	.steps p {
		max-width: 22em;
		margin-top: 8px;
		color: var(--text-2);
		line-height: 1.5;
		transition: color 0.35s ease;
	}
	/* While the scene runs, the step the surface has reached stands out. */
	.about:global([data-step='0']) li:not(:nth-child(1)),
	.about:global([data-step='1']) li:not(:nth-child(2)),
	.about:global([data-step='2']) li:not(:nth-child(3)) {
		border-top-color: var(--line);
	}
	.about:global([data-step='0']) li:not(:nth-child(1)) :is(h3, p),
	.about:global([data-step='1']) li:not(:nth-child(2)) :is(h3, p),
	.about:global([data-step='2']) li:not(:nth-child(3)) :is(h3, p) {
		color: var(--text-3);
	}

	.works .say {
		max-width: 22em;
		font-size: clamp(1.5rem, 2.5vw, 2.25rem);
	}
	.tools {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 22rem));
		gap: 20px 56px;
		margin-top: 36px;
	}
	.tools a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--text);
		font-size: 1.375rem;
		font-weight: 520;
		letter-spacing: -0.01em;
		text-decoration: underline;
		text-decoration-color: rgb(238 241 243 / 0.45);
		text-decoration-thickness: 1px;
		text-underline-offset: 7px;
		transition: text-decoration-color 0.2s ease;
	}
	.tools a:hover {
		text-decoration-color: var(--text);
	}
	.tools p {
		margin-top: 2px;
		color: var(--text-2);
	}

	.close {
		max-width: 13em;
		font-size: clamp(2.125rem, 4.1vw, 3.75rem);
		font-weight: 470;
		font-stretch: 108%;
		line-height: 1.06;
		letter-spacing: -0.024em;
		text-wrap: balance;
	}
	.contact .lead {
		margin-top: 20px;
	}
	.mail {
		margin-top: 36px;
	}
	.mail a {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		color: var(--text);
		font-size: clamp(1.5rem, 2.6vw, 2.25rem);
		font-weight: 500;
		letter-spacing: -0.015em;
		text-decoration: underline;
		text-decoration-color: rgb(238 241 243 / 0.5);
		text-decoration-thickness: 1px;
		text-underline-offset: 9px;
		transition: text-decoration-color 0.2s ease;
	}
	.mail a:hover {
		text-decoration-color: var(--text);
	}
	.reply {
		margin-top: 12px;
		color: var(--text-2);
		font-size: 0.9375rem;
	}

	.dw a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}

	@media (max-width: 859.98px) {
		.dw {
			--header: 60px;
		}
		.copy {
			padding-bottom: clamp(40px, 7vh, 64px);
		}
		.lead {
			margin-top: 20px;
		}
		.actions {
			margin-top: 26px;
		}
		.line {
			margin-top: 16px;
		}
		.steps {
			grid-template-columns: 1fr;
			gap: 18px;
			margin-top: 28px;
		}
		.steps li {
			padding-top: 12px;
		}
		.steps p {
			margin-top: 4px;
		}
		.tools {
			grid-template-columns: 1fr;
			gap: 14px;
			margin-top: 24px;
		}
		.mail {
			margin-top: 26px;
		}
	}
</style>
