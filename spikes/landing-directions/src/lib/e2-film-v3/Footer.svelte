<script lang="ts">
	// The foot of every page, on the film's own slate: where the lab is, the menu in the head line's
	// order, and how to reach it. It tells the page how tall it stands, so a page that ends on the
	// doors can give them exactly the rest of the last window.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';
	import { topics } from '#lib/site/topics.js';
	import { addressOf, getSite } from './context.js';
	import { byScroll } from './film/story.js';
	import Held from './Held.svelte';
	import { nameParts } from './lines.js';
	import { thinned } from './motion.js';

	const site = getSite();
	const lang = $derived(site.lang);

	function stand(node: HTMLElement) {
		const root = node.closest<HTMLElement>('.e2');
		if (!root) return;
		const tell = () => root.style.setProperty('--foot', `${node.getBoundingClientRect().height}px`);
		const watch = new ResizeObserver(tell);
		watch.observe(node);
		// The observer speaks after a frame's layout. In a window of another shape the doors take their new height before
		// that, so whoever puts a reader's line back in the same frame (Landing.svelte) finds them as they will stand.
		addEventListener('resize', tell);
		tell();
		return () => {
			watch.disconnect();
			removeEventListener('resize', tell);
			root.style.removeProperty('--foot');
		};
	}
</script>

<footer data-film="slate" {@attach stand}>
	<div class="wrap grid" {@attach thinned}>
		<div class="lab">
			<a class="mark" href={site.to()} aria-label={t.home[lang]}><Wordmark size="l" /></a>
			<!-- A line breaks only between the parts of the name or the address, never inside one. -->
			{#if lang === 'en'}
				<p>{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</p>
			{:else}
				<p>{t.footLine[lang]}</p>
			{/if}
			<p class="addr" lang="en">{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</p>
		</div>
		<nav aria-label="Site" lang="en">
			<ul class="menu">
				{#each menu as m (m.id)}
					<li><a href={site.to(m.path)}>{m.name}</a></li>
				{/each}
			</ul>
			<ul class="areas">
				{#each topics as topic (topic.id)}
					<li><a href={site.to(`research/${topic.slug}/`)}><Held parts={nameParts(topic)} /></a></li>
				{/each}
			</ul>
			<ul class="reach">
				<li class="when-b"><a href={site.to('contact/')}>Contact</a></li>
				{#each ways as w (w.id)}
					<li><a href={site.to(w.path)}>{w.name}</a></li>
				{/each}
				<li><Mail /></li>
				<li><a href="tel:{contact.phone}">{contact.phone}</a></li>
			</ul>
		</nav>
	</div>
	<div class="wrap base" {@attach thinned}>
		<p>{t.rights[lang]}</p>
		<p class="lang">
			{#each ['en', 'ko'] as const as l (l)}
				{#if l === lang}
					<b aria-current="true">{l === 'ko' ? '한국어' : 'English'}</b>
				{:else}
					<a href={addressOf(l, site.path) + site.search} data-sveltekit-reset={byScroll(site.search) ? 'false' : undefined} hreflang={l} lang={l}>{l === 'ko' ? '한국어' : 'English'}</a>
				{/if}
			{/each}
		</p>
	</div>
</footer>

<style>
	footer {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		background: var(--film);
		color: #fff;
		padding: 44px 0 22px;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 2fr);
		gap: 56px;
		align-items: start;
	}
	.mark {
		display: inline-flex;
		margin-bottom: 20px;
	}
	.lab p {
		font-size: 15px;
		line-height: 1.6;
		color: rgb(255 255 255 / 0.8);
	}
	.lab .addr {
		max-width: 27em;
		color: rgb(255 255 255 / 0.62);
	}
	.unit {
		white-space: nowrap;
	}
	nav {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.5fr) minmax(0, 1.2fr);
		gap: 40px;
	}
	/* the mail link is Mail.svelte's own <a> (no address in the prerendered page), so the list's links are styled as global */
	li :global(a) {
		display: inline-block;
		padding: 3px 0;
		font-size: 15.5px;
		line-height: 1.4;
		color: rgb(255 255 255 / 0.84);
		text-decoration: underline transparent;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		transition:
			color 0.18s var(--ease),
			text-decoration-color 0.18s var(--ease);
	}
	li :global(a):hover,
	li :global(a):focus-visible {
		color: #fff;
		text-decoration-color: currentColor;
	}
	.base {
		display: flex;
		justify-content: space-between;
		gap: 24px;
		margin-top: 36px;
		padding-top: 16px;
		border-top: 1px solid rgb(255 255 255 / 0.14);
		font-size: 14px;
		color: rgb(255 255 255 / 0.62);
	}
	.lang {
		display: flex;
		gap: 16px;
	}
	.lang b {
		font-weight: 500;
		color: #fff;
	}
	.lang a:hover,
	.lang a:focus-visible {
		color: #fff;
	}
	@media (max-width: 900px) {
		footer {
			padding: 36px 0 20px;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 32px;
		}
		nav {
			gap: 24px;
		}
		.base {
			margin-top: 28px;
		}
	}
	/* A phone on its side: the foot is kept low, so the doors keep a place in the last window. */
	@media (min-width: 600px) and (max-height: 520px) {
		footer {
			padding: 16px 0 10px;
		}
		.grid {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
			gap: 24px;
		}
		.mark {
			margin-bottom: 8px;
		}
		.lab p {
			font-size: 13.5px;
			line-height: 1.45;
		}
		nav {
			display: block;
		}
		.menu,
		.reach {
			display: flex;
			flex-wrap: wrap;
			gap: 0 20px;
		}
		/* The areas are in the head line's menu; here they would fold onto lines the doors need. */
		.areas {
			display: none;
		}
		.reach {
			margin-top: 6px;
		}
		li :global(a) {
			padding: 1px 0;
			font-size: 14px;
		}
		.base {
			margin-top: 10px;
			padding-top: 8px;
		}
	}
	/* A phone: the head line's menu already holds the pages, so the foot keeps to where the lab is
	   and how to reach it. */
	@media (max-width: 599px) {
		footer {
			padding: 26px 0 14px;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 14px;
		}
		.mark {
			margin-bottom: 12px;
		}
		.lab p {
			font-size: 14px;
			line-height: 1.5;
		}
		nav {
			display: block;
		}
		.menu,
		.areas {
			display: none;
		}
		.reach {
			display: flex;
			flex-wrap: wrap;
			gap: 0 26px;
		}
		li :global(a) {
			padding: 6px 0;
			font-size: 15px;
		}
		.base {
			margin-top: 14px;
			padding-top: 12px;
		}
	}
</style>
