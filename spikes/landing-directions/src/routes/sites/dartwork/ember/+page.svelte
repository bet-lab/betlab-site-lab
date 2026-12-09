<script lang="ts">
	import '@fontsource-variable/instrument-sans/wght.css';
	const dev = import.meta.env.DEV;
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/ember/Header.svelte';
	import Light from '#lib/dartwork/ember/Light.svelte';
	import { MEDIA, type Still } from '#lib/dartwork/ember/media.js';
	import { EMAIL, OPENING, FIELDS, CLOSING, OPEN_SOURCE } from '#lib/dartwork/ember/content.js';

	let page = $state<HTMLElement>();
	let still = $state(false);
	let lit = $state(false);
	let bare = $state(false);
	const year = new Date().getFullYear();

	const PORTRAIT = '(max-aspect-ratio: 9/10)';
	const wide = (name: Still) => `${MEDIA}/still-${name}.webp`;
	const tall = (name: Still) => `${MEDIA}/still-${name}-p.webp`;

	$effect(() => {
		if (dev) bare = new URLSearchParams(location.search).has('bare');
	});

	// Words that scroll up fade before they reach the header. Without motion the light does not
	// report the room, so the same pass reads it from where the close is.
	$effect(() => {
		const root = page;
		if (!root) return;
		const items = Array.from(root.querySelectorAll<HTMLElement>('[data-fade]'));
		const close = root.querySelector<HTMLElement>('.closing');
		const fixed = still;
		let raf = 0;
		const update = () => {
			raf = 0;
			const h = window.innerHeight;
			const style = getComputedStyle(root);
			const bar = parseFloat(style.getPropertyValue('--bar')) || 72;
			const stick = (parseFloat(style.getPropertyValue('--stick')) / 100) * h;
			const smooth = (t: number) => {
				const c = Math.max(0, Math.min(1, t));
				return c * c * (3 - 2 * c);
			};
			for (const el of items) {
				const box = el.getBoundingClientRect();
				if (box.top > h * 1.2 || box.bottom < -h) continue;
				let o: number;
				if (el.dataset.fade === 'words' && !fixed) {
					// A field's words are lit while they hold their place, and dim on the way in and out.
					const d = box.top - stick;
					o = d > 0 ? 1 - smooth(d / (h * 0.16)) : 1 - smooth(-d / (h * 0.12));
				} else {
					o = smooth((box.top - bar - 6) / 54);
				}
				el.style.opacity = o >= 1 ? '' : o.toFixed(3);
			}
			if (fixed && close) lit = close.getBoundingClientRect().top < bar;
		};
		const queue = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		window.addEventListener('scroll', queue, { passive: true });
		window.addEventListener('resize', queue);
		queue();
		return () => {
			if (raf) cancelAnimationFrame(raf);
			window.removeEventListener('scroll', queue);
			window.removeEventListener('resize', queue);
		};
	});
</script>

<svelte:head>
	<title>dartwork — Engineering problems, brought to light</title>
	<meta
		name="description"
		content="dartwork is a group of specialists who solve engineering problems on contract: molecules, heat, inference, learning and control."
	/>
	<meta name="theme-color" content={lit ? '#f4ebdc' : '#0d0a07'} />
</svelte:head>

{#snippet picture(name: Still, alt: string, eager: boolean)}
	<picture>
		<source media={PORTRAIT} srcset={tall(name)} />
		<img src={wide(name)} {alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
	</picture>
{/snippet}

<div class="em" class:lit class:still class:bare bind:this={page} id="top">
	{#if !still}
		<div class="poster" aria-hidden="true">{@render picture('crystal', '', true)}</div>
		<Light onstill={() => (still = true)} onlit={(v) => (lit = v)} />
	{/if}
	<Header />

	<main>
		<section class="opening" data-scene>
			{#if still}<div class="frame">{@render picture('crystal', OPENING.alt, true)}</div>{/if}
			<div class="lead" data-fade>
				<h1>{#each OPENING.title as line (line)}<span>{line}</span>{' '}{/each}</h1>
				<p>{OPENING.body}</p>
			</div>
		</section>

		{#each FIELDS as field, i (field.id)}
			<section class="scene" class:long={i === FIELDS.length - 1} id={field.id} data-scene>
				{#if still}<div class="frame">{@render picture(field.still, field.alt, false)}</div>{/if}
				<div class="hold">
					<div class="words" data-fade="words">
						<h2>{field.name}</h2>
						<p>{field.body}</p>
					</div>
				</div>
			</section>
		{/each}

		<section class="closing" data-scene>
			<div class="end" id="contact">
				<div class="ask">
					<h2 data-fade>{CLOSING.title}</h2>
					<p class="body" data-fade>{CLOSING.body}</p>
					<p class="mail" data-fade><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
				</div>

				<div class="lower">
					<div class="open" id="open-source">
						<h3>Open source</h3>
						<ul>
							{#each OPEN_SOURCE as item (item.name)}
								<li>
									<a href={item.href} rel="noopener">
										<span class="name">{item.name}</span>
										<span class="where">{item.where}</span>
										{#if item.note}<span class="note">{item.note}</span>{/if}
									</a>
								</li>
							{/each}
						</ul>
					</div>
					<footer>
						<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={18} /></a>
						<p>© {year} dartwork</p>
					</footer>
				</div>
			</div>
		</section>
	</main>
</div>

<style>
	:global(html) {
		background: #0d0a07;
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

	.em {
		--dark: #0d0a07;
		--paper: #f4ebdc;
		--text: #f4ede3;
		--text-2: #c4b7a7;
		--ink: #1c1610;
		--ink-2: #5c5043;
		--rule: rgb(28 22 16 / 0.16);
		--head: var(--text);
		--head-2: var(--text-2);
		--pad: max(24px, 5vw);
		--bar: 72px;
		--stick: 38vh;

		position: relative;
		color: var(--text);
		font-family: 'Instrument Sans Variable', ui-sans-serif, system-ui, sans-serif;
		font-size: 17px;
		line-height: 1.5;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
		overflow-x: clip;
	}
	.em.lit {
		--head: var(--ink);
		--head-2: var(--ink-2);
	}
	.em.bare :global(.bar),
	.em.bare main {
		visibility: hidden;
	}

	.poster {
		position: fixed;
		z-index: 0;
		inset: 0;
		height: 100vh;
		height: 100lvh;
	}
	.poster :global(img),
	.frame :global(img) {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	main {
		position: relative;
		z-index: 1;
	}
	h1,
	h2,
	h3,
	p,
	ul {
		margin: 0;
	}

	/* The opening: the words sit low on the dark side, the light has the rest. */
	.opening {
		position: relative;
		height: 100vh;
		height: 100svh;
		padding: var(--bar) var(--pad) 0;
		box-sizing: border-box;
		display: flex;
		align-items: center;
	}
	.lead {
		position: relative;
		max-width: 36vw;
		padding-top: 4vh;
	}
	h1 {
		font-size: clamp(36px, 3.9vw, 70px);
		font-weight: 400;
		line-height: 1.04;
		letter-spacing: -0.038em;
	}
	h1 span {
		display: block;
		white-space: nowrap;
	}
	.lead p {
		margin-top: clamp(20px, 2vw, 30px);
		max-width: 23em;
		font-size: clamp(17px, 1.3vw, 20px);
		color: var(--text-2);
	}

	/* A field: its name holds still while the light changes behind it, then moves on. */
	.scene {
		position: relative;
		height: 115vh;
	}
	.scene.long {
		height: 165vh;
	}
	.hold {
		height: 90vh;
		box-sizing: border-box;
		padding: 23vh var(--pad) 0;
	}
	.scene.long .hold {
		height: 125vh;
		padding-top: 5vh;
	}
	.words {
		position: sticky;
		top: var(--stick);
		width: fit-content;
		max-width: min(25em, 30vw);
	}
	.words h2 {
		font-size: clamp(48px, 6.1vw, 108px);
		font-weight: 400;
		line-height: 0.96;
		letter-spacing: -0.048em;
	}
	.words p {
		margin-top: clamp(18px, 1.8vw, 28px);
		font-size: clamp(17px, 1.3vw, 20px);
		color: var(--text-2);
	}

	/* The close: the room is light now. */
	.closing {
		position: relative;
		padding-top: 50vh;
		color: var(--ink);
	}
	.end {
		min-height: 100vh;
		min-height: 100svh;
		box-sizing: border-box;
		padding: calc(var(--bar) + 9vh) var(--pad) 0;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 64px;
		scroll-margin-top: 0;
	}
	.ask h2 {
		font-size: clamp(38px, 4.3vw, 76px);
		font-weight: 400;
		line-height: 1.03;
		letter-spacing: -0.038em;
	}
	.body {
		margin-top: clamp(20px, 2vw, 30px);
		max-width: 27em;
		font-size: clamp(17px, 1.3vw, 20px);
		color: var(--ink-2);
	}
	.mail {
		margin-top: clamp(32px, 3.6vw, 56px);
		font-size: clamp(24px, 2.5vw, 40px);
		font-weight: 500;
		letter-spacing: -0.025em;
	}
	.mail a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: rgb(28 22 16 / 0.32);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.2s ease;
	}
	.mail a:hover {
		text-decoration-color: var(--ink);
	}

	.open {
		max-width: 620px;
	}
	.open h3 {
		font-size: 15px;
		font-weight: 500;
		color: var(--ink-2);
		padding-bottom: 12px;
	}
	.open ul {
		list-style: none;
		padding: 0;
	}
	.open li {
		border-top: 1px solid var(--rule);
	}
	.open a {
		display: grid;
		grid-template-columns: minmax(8.5em, 1fr) minmax(0, 2fr) 3em;
		align-items: baseline;
		gap: 16px;
		padding: 15px 0 16px;
		color: var(--ink);
		text-decoration: none;
	}
	.name {
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.015em;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	.open a:hover .name {
		text-decoration-color: var(--ink);
	}
	.where,
	.note {
		font-size: 15px;
		color: var(--ink-2);
	}
	.where {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.note {
		text-align: right;
	}

	footer {
		margin-top: clamp(48px, 7vh, 88px);
		padding: 22px 0 28px;
		border-top: 1px solid var(--rule);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		color: var(--ink-2);
		font-size: 14px;
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--ink);
	}
	a:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 4px;
		border-radius: 2px;
	}

	/* Without motion: one frame of the light per section, in the same order. */
	.frame {
		position: absolute;
		inset: 0;
	}
	.em.still .scene,
	.em.still .scene.long {
		height: 100vh;
		height: 100svh;
	}
	.em.still .hold,
	.em.still .scene.long .hold {
		position: relative;
		height: 100%;
		padding-top: 0;
	}
	.em.still .words {
		position: absolute;
		top: var(--stick);
	}
	.em.still .closing {
		padding-top: 0;
		background: var(--paper);
	}

	@media (max-aspect-ratio: 9/10) {
		.em {
			--stick: 64vh;
			--bar: 60px;
		}
		.opening {
			align-items: flex-end;
			padding-bottom: 9vh;
		}
		.lead {
			max-width: none;
			padding-top: 0;
		}
		h1 {
			font-size: clamp(34px, 9.4vw, 60px);
			text-wrap: balance;
		}
		h1 span {
			display: inline;
			white-space: normal;
		}
		.lead p {
			max-width: 21em;
		}
		.words {
			max-width: min(25em, 100%);
		}
		.words h2 {
			font-size: clamp(46px, 13vw, 84px);
		}
		.end {
			padding-top: calc(var(--bar) + 5vh);
			gap: 48px;
		}
		.ask h2 {
			font-size: clamp(34px, 9.4vw, 60px);
		}
		.open a {
			grid-template-columns: minmax(0, 1fr) 3em;
			gap: 2px 16px;
		}
		.where {
			grid-column: 1;
			grid-row: 2;
		}
		.note {
			grid-column: 2;
			grid-row: 1;
		}
	}
</style>
