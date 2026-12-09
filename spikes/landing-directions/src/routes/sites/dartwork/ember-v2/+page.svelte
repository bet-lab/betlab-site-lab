<script lang="ts">
	import '@fontsource-variable/instrument-sans/wght.css';
	const dev = import.meta.env.DEV;
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import Header from '#lib/dartwork/ember-v2/Header.svelte';
	import Light from '#lib/dartwork/ember-v2/Light.svelte';
	import { MEDIA, type Still } from '#lib/dartwork/ember-v2/media.js';
	import { EMAIL, OPENING, FIELDS, CLOSING, OPEN_SOURCE } from '#lib/dartwork/ember-v2/content.js';

	let page = $state<HTMLElement>();
	let still = $state(false);
	let lit = $state(false);
	let bare = $state(false);
	const year = new Date().getFullYear();

	// One frame per scene in four proportions: phone, near-square, narrow landscape, wide.
	const still_ = (name: Still, cut: string) => `${MEDIA}/still-${name}${cut}.webp`;

	$effect(() => {
		if (dev) bare = new URLSearchParams(location.search).has('bare');
	});

	// Words that scroll up fade before they reach the header, and the header takes the colour of
	// the room it is over: light on the dark stage, dark on the paper of the close.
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
			const tall = window.innerWidth / h < 1;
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
				} else if (el.dataset.fade === 'lead' && tall && !fixed) {
					// On a tall screen the opening words leave before they would cross the crystal.
					o = smooth((box.top - h * 0.36) / (h * 0.2));
				} else {
					o = smooth((box.top - bar - 6) / 54);
				}
				el.style.opacity = o >= 1 ? '' : o.toFixed(3);
			}
			if (close) lit = close.getBoundingClientRect().top < bar * 0.5;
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
	<title>dartwork — Engineering problems, solved across five fields</title>
	<meta
		name="description"
		content="dartwork is a group of specialists who take on engineering problems on contract: molecules, heat, inference, learning and control."
	/>
	<meta name="theme-color" content={lit ? '#f4ebdc' : '#0d0a07'} />
</svelte:head>

{#snippet picture(name: Still, alt: string, eager: boolean)}
	<picture>
		<source media="(max-aspect-ratio: 6/10)" srcset={still_(name, '-p')} />
		<source media="(max-aspect-ratio: 999/1000)" srcset={still_(name, '-s')} />
		<source media="(max-aspect-ratio: 145/100)" srcset={still_(name, '-m')} />
		<img src={still_(name, '')} {alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
	</picture>
{/snippet}

<div class="em" class:lit class:still class:bare bind:this={page} id="top">
	{#if !still}
		<Light onstill={() => (still = true)} />
	{/if}
	<Header />

	<main>
		<section class="opening" data-scene>
			{#if still}<div class="frame">{@render picture('opening', OPENING.alt, true)}</div>{/if}
			<div class="lead" data-fade="lead">
				<h1>{OPENING.title}</h1>
				<p>
					{OPENING.lead}
					{#each FIELDS as field, i (field.id)}<a href={`#${field.id}`}>{field.name.toLowerCase()}</a
						>{i < FIELDS.length - 2 ? ', ' : i === FIELDS.length - 2 ? ' and ' : '.'}{/each}
				</p>
			</div>
		</section>

		{#each FIELDS as field (field.id)}
			<section class="scene" class:right={field.side === 'right'} id={field.id} data-scene>
				{#if still}<div class="frame">{@render picture(field.still, field.alt, false)}</div>{/if}
				<div class="hold">
					<div class="words" data-fade="words">
						<h2>{field.name}</h2>
						<p>{field.body}</p>
					</div>
				</div>
			</section>
		{/each}

		<section class="closing" id="contact" data-scene>
			<div class="end">
				<div class="upper">
					<div class="ask">
						<h2>{CLOSING.title}</h2>
						<p class="body">{CLOSING.body}</p>
						<p class="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
					</div>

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
				</div>

				<footer>
					<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={18} /></a>
					<p>© {year} dartwork</p>
				</footer>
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
		--text: #f6efe6;
		--text-2: #d3c7b8;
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

	/* The opening: the words stand on the dark side, the crystal has the rest. */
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
		max-width: 40vw;
		padding-top: 2vh;
	}
	h1 {
		font-size: clamp(36px, 4.1vw, 74px);
		font-weight: 400;
		line-height: 1.03;
		letter-spacing: -0.04em;
		text-wrap: balance;
	}
	.lead p {
		margin-top: clamp(22px, 2.2vw, 34px);
		max-width: 24em;
		font-size: clamp(17px, 1.3vw, 20px);
		color: var(--text-2);
	}
	.lead a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: rgb(246 239 230 / 0.34);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	.lead a:hover {
		text-decoration-color: var(--text);
	}

	/* A field: its name holds still in front of its subject, then moves on. */
	.scene {
		position: relative;
		height: 115vh;
	}
	.hold {
		height: 104vh;
		box-sizing: border-box;
		padding: 23vh var(--pad) 0;
	}
	.words {
		position: sticky;
		top: var(--stick);
		width: fit-content;
		max-width: min(24em, 31vw);
	}
	.scene.right .words {
		margin-left: auto;
		width: min(24em, 31vw);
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

	/* The close: a sheet of warm paper that slides up over the stage. */
	.closing {
		position: relative;
		background: var(--paper);
		color: var(--ink);
	}
	.end {
		min-height: 100vh;
		min-height: 100svh;
		box-sizing: border-box;
		padding: calc(var(--bar) + 11vh) var(--pad) 0;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 64px;
	}
	.upper {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		column-gap: clamp(40px, 6vw, 112px);
		align-items: end;
	}
	.ask h2 {
		font-size: clamp(44px, 6.1vw, 108px);
		font-weight: 400;
		line-height: 0.98;
		letter-spacing: -0.045em;
	}
	.body {
		margin-top: clamp(22px, 2.2vw, 34px);
		max-width: 26em;
		font-size: clamp(17px, 1.3vw, 20px);
		color: var(--ink-2);
	}
	.mail {
		margin-top: clamp(36px, 5vw, 80px);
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
		padding-bottom: 6px;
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
		border-bottom: 1px solid var(--rule);
	}
	.open li {
		border-top: 1px solid var(--rule);
	}
	.open a {
		display: grid;
		grid-template-columns: minmax(7.5em, 1fr) minmax(0, 2fr) 3em;
		align-items: baseline;
		gap: 16px;
		padding: 17px 0 18px;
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

	/* A narrow landscape screen: the two columns of the close stay, the rows fold. */
	@media (max-width: 1100px) {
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
		.end {
			padding-top: calc(var(--bar) + 6vh);
		}
	}

	/* Without motion: one frame of the stage per section, in the same order. */
	.frame {
		position: absolute;
		inset: 0;
	}
	.em.still .scene {
		height: 100vh;
		height: 100svh;
	}
	.em.still .hold {
		position: relative;
		height: 100%;
		padding-top: 0;
	}
	.em.still .words {
		position: absolute;
		top: var(--stick);
	}
	.em.still .scene.right .words {
		right: var(--pad);
	}

	@media (max-aspect-ratio: 999/1000) {
		.em {
			--stick: 65.5vh;
			--bar: 60px;
		}
		.opening {
			align-items: flex-end;
			padding-bottom: 5vh;
		}
		.lead {
			max-width: none;
			padding-top: 0;
		}
		h1 {
			font-size: clamp(32px, 8.8vw, 60px);
		}
		.hold {
			height: 108vh;
		}
		.em.still .hold {
			height: 100%;
		}
		.lead p {
			max-width: 22em;
			font-size: 16px;
		}
		.words,
		.scene.right .words {
			margin-left: 0;
			width: auto;
			max-width: min(24em, 100%);
		}
		.words h2 {
			font-size: clamp(44px, 12.5vw, 84px);
		}
		.words p {
			font-size: 16px;
			margin-top: 14px;
		}
		.em.still .scene.right .words {
			right: auto;
		}
		.end {
			padding-top: calc(var(--bar) + 6vh);
			gap: 48px;
		}
		.upper {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 56px;
		}
		.ask h2 {
			font-size: clamp(40px, 11.5vw, 72px);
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
