<script lang="ts">
	// The foot of every page, the landing too: the lab's name and address, the same menu in the same
	// order with the research areas and the two ways to write to the lab under their names, and the
	// language.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { menu, t, ways } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import { topics } from '#lib/site/topics.js';
	import { addressOf, getSite } from './context.js';

	const site = getSite();
	const lang = $derived(site.lang);

	// one part of the address, joined so that it may break only after a comma (never between a house
	// number such as 77, 77-1 or 77A and its street) when the whole part is wider than its column: the
	// other spaces do not break
	const bits = (part: string) => {
		const out: string[] = [];
		for (const b of part.split(/(?<=,) /)) {
			if (out.length && /^\d[\w-]*,$/.test(out[out.length - 1])) out[out.length - 1] += ` ${b}`;
			else out.push(b);
		}
		return out.map((b) => b.replaceAll(' ', '\u00a0')).join(' ');
	};
</script>

<footer>
	<div class="wrap grid">
		<div class="lab">
			<a class="mark reach" href={site.to()} aria-label={t.home[lang]}><Wordmark size="l" /></a>
			<!-- lines break only between the parts of a name or an address, never inside one -->
			{#if lang === 'en'}
				<p>{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</p>
			{:else}
				<p>{t.footLine[lang]}</p>
			{/if}
			<p class="addr" lang="en">{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{bits(part)}</span>{/each}</p>
		</div>
		<nav class="cols" aria-label="Site" lang="en">
			<div class="wide">
				<a class="name" href={site.to('research/')}>Research</a>
				<ul>
					{#each topics as topic (topic.id)}
						<li><a href={site.to(`research/${topic.slug}/`)}>{topic.name}</a></li>
					{/each}
				</ul>
			</div>
			<div>
				{#each menu.slice(1) as m (m.id)}
					<a class="name" href={site.to(m.path)}>{m.name}</a>
				{/each}
			</div>
			<div>
				<a class="name" href={site.to('contact/')}>Contact</a>
				<ul>
					{#each ways as w (w.id)}
						<li><a href={site.to(w.path)}>{w.name}</a></li>
					{/each}
				</ul>
			</div>
		</nav>
	</div>
	<div class="wrap base">
		<p>{t.rights[lang]}</p>
		<p class="lang">
			{#each ['en', 'ko'] as const as l (l)}
				{#if l === lang}
					<b aria-current="true">{l === 'ko' ? '한국어' : 'English'}</b>
				{:else}
					<a class="reach" href={addressOf(l, site.path) + site.search} hreflang={l} lang={l}>{l === 'ko' ? '한국어' : 'English'}</a>
				{/if}
			{/each}
		</p>
	</div>
</footer>

<style>
	footer {
		margin-top: clamp(72px, 10vw, 144px);
		border-top: 1px dotted var(--rule);
		background: var(--bg);
		color: var(--ink-2);
		font-size: 15px;
	}
	/* the sitemap is never narrower than its names, nor its columns than theirs: between 901 and 1122px
	   the longest names folded onto two lines. Where they fit, the shares are as they were */
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(max-content, 1.5fr);
		gap: 40px clamp(32px, 6vw, 96px);
		padding-block: 56px 48px;
	}
	.mark {
		display: inline-flex;
		color: var(--ink);
		margin-bottom: 20px;
	}
	.lab p {
		max-width: 36ch;
	}
	.unit {
		white-space: nowrap;
	}
	.addr {
		margin-top: 6px;
		color: var(--ink-3);
		font-size: 14.5px;
	}
	/* just above 900px the sitemap keeps its names on one line and can leave the lab's column narrower
	   than the longest part of the address (to 905–942px, by language and by whether a scrollbar is
	   always shown): there a part moves to the next line whole, and breaks inside only where it is still
	   wider than the column. Elsewhere the parts are left as they were */
	@media (900px < width <= 960px) {
		.addr .unit {
			display: inline-block;
			white-space: normal;
		}
		/* the gap to the sitemap narrows from 6vw at 960px (57.6px) to 32px towards 900px, so that the
		   school's name keeps its line even beside a scrollbar that is always shown (15px) */
		.grid {
			column-gap: max(32px, calc(6vw - (960px - 100vw) * 0.37));
		}
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(max-content, 1.6fr) minmax(max-content, 1fr) minmax(max-content, 1fr);
		gap: 28px 32px;
	}
	.name {
		display: block;
		padding-block: 5px;
		font-weight: 560;
		color: var(--ink);
	}
	/* (the foot stays while the page over it changes: a name a finger has pressed would go on lit there) */
	a.name:active,
	li a:active,
	.lang a:active {
		color: var(--amber);
	}
	@media (hover: hover) {
		a.name:hover,
		li a:hover,
		.lang a:hover {
			color: var(--amber);
		}
	}
	ul {
		margin-top: 2px;
	}
	li a {
		display: block;
		padding-block: 5px;
		transition: color 0.2s;
	}
	.base {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-block: 18px 28px;
		border-top: 1px dotted var(--rule-2);
		color: var(--ink-3);
		font-size: 14px;
	}
	.lang {
		display: flex;
		gap: 18px;
	}
	@media (max-width: 900px) {
		.grid {
			grid-template-columns: 1fr;
			padding-block: 44px 36px;
		}
		.cols {
			grid-template-columns: 1fr 1fr;
		}
		.wide {
			grid-column: 1 / -1;
		}
		li a,
		.name {
			padding-block: 10.5px;
		}
	}
</style>
