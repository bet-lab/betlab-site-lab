<script lang="ts">
	// One of the two ways to reach the lab. Both pages have the same frame: who the page is for, what
	// the lab would like to know, and one button that opens a message with its subject set; beside
	// it, the address. What the left column says is the page's own.
	import Held from '../Held.svelte';
	import Mail from '#lib/site/Mail.svelte';
	import { thinned } from '../motion.js';
	import { t, ways, type Way } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { contact, news, study } from '#lib/site/facts.js';
	import { getSite } from '../context.js';

	let { way }: { way: Way } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const other = $derived(ways.find((w) => w.id !== way.id)!);
	const joint = news.filter((n) => /^collaborative research/i.test(n.title));
</script>

<svelte:head>
	<title>{way.name} · betlab</title>
</svelte:head>

<div class="page" {@attach thinned}>
	<header class="wrap page-head">
		<h1 class="t-page"><Held text={way.title[lang]} /></h1>
		<p class="lead">{way.about[lang]}</p>
	</header>

	<div class="wrap cols">
		<div class="main">
			{#if way.id === 'students'}
				<p class="intro" lang="en"><Held text={study.intro} /></p>

				<section>
					<h2 class="t-item">{t.fitHead[lang]}</h2>
					<ul class="rows" lang="en">
						{#each study.fit as line (line)}
							<li><Held text={line} /></li>
						{/each}
					</ul>
				</section>

				<section>
					<h2 class="t-item">{t.disciplines[lang]}</h2>
					<ul class="rows" lang="en">
						{#each study.disciplines as line (line)}
							<li><Held text={line} /></li>
						{/each}
					</ul>
				</section>

				<section>
					<h2 class="t-item">{t.tools[lang]}</h2>
					<dl class="rows" lang="en">
						{#each study.tools as [what, which] (what)}
							<div>
								<dt>{what}</dt>
								<dd><Held text={which} /></dd>
							</div>
						{/each}
					</dl>
				</section>
			{:else}
				<p class="intro"><Held text={t.collabLead[lang]} /></p>

				<section>
					<h2 class="t-item">{t.recentWork[lang]}</h2>
					<ul class="rows">
						{#each joint as n (n.date)}
							<li class="pair">
								<span lang="en">{n.title}</span>
								<span class="when">{day(n.date, lang, n.until)}</span>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
		</div>

		<aside>
			<h2 class="t-item">{t.include[lang]}</h2>
			<ul class="ask">
				{#each way.ask[lang] as line (line)}
					<li><Held text={line} /></li>
				{/each}
			</ul>
			<p><Mail class="btn" subject="[betlab] {way.subject}" label={way.cta[lang]} before="#e2-mail" /></p>
			<dl>
				<div id="e2-mail">
					<dt>{t.email[lang]}</dt>
					<dd><Mail class="link" /></dd>
				</div>
				<div>
					<dt>{t.phone[lang]}</dt>
					<dd><a class="link" href="tel:{contact.phone}">{contact.phone}</a></dd>
				</div>
				<div>
					<dt>{t.visit[lang]}</dt>
					<!-- A line breaks only between the parts of the name or the address, never inside one. -->
					<dd lang="en">
						{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}<br />
						{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}
					</dd>
				</div>
			</dl>
		</aside>
	</div>

	<section class="wrap else">
		<p class="quiet">{t.otherWay[lang]}</p>
		<a href={site.to(other.path)}>
			<strong lang="en">{other.name}</strong>
			<span>{other.title[lang]}</span>
		</a>
	</section>
</div>

<style>
	.unit {
		white-space: nowrap;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: 56px 96px;
		align-items: start;
		padding-top: 36px;
		border-top: 1px solid var(--ink);
	}
	.main {
		display: grid;
		gap: 52px;
	}
	.intro {
		font-size: 19px;
		line-height: 1.58;
		max-width: 36em;
		text-wrap: pretty;
	}
	.main h2 {
		margin-bottom: 12px;
	}
	.main li,
	.main dl div {
		padding: 12px 0 13px;
		font-size: 16.5px;
		line-height: 1.5;
	}
	.main dl div {
		display: grid;
		grid-template-columns: 13em minmax(0, 1fr);
		gap: 4px 24px;
	}
	.main dt {
		color: var(--ink-2);
	}
	.pair {
		display: flex;
		justify-content: space-between;
		gap: 24px;
		align-items: baseline;
	}
	.when {
		flex: none;
		font-size: 14.5px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	aside {
		position: sticky;
		top: calc(var(--head) + 28px);
		display: grid;
		gap: 18px;
	}
	.ask {
		display: grid;
		gap: 0;
		border-top: 1px solid var(--line);
	}
	.ask li {
		padding: 10px 0 11px;
		border-bottom: 1px solid var(--line);
		font-size: 16.5px;
	}
	aside dl {
		display: grid;
		gap: 14px;
		margin-top: 14px;
		font-size: 15.5px;
		line-height: 1.5;
	}
	/* where the button leads before the page runs (Mail's `before`): the row stands below the head line and its fade below */
	#e2-mail {
		scroll-margin-top: calc(var(--head) + 40px);
	}
	/* opened at that row, the column moves with the page: held under the head line, a column taller than a low window
	   leaves the row below the window when the page moves to it (an engine without `:has()` keeps it held) */
	aside:has(#e2-mail:target) {
		position: static;
	}
	aside dt {
		font-size: 14px;
		color: var(--ink-2);
	}
	.else {
		margin-top: 96px;
		padding-top: 22px;
		border-top: 1px solid var(--line);
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 8px 28px;
	}
	.else a {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		align-items: baseline;
	}
	.else strong {
		font-weight: 480;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		text-decoration-color: color-mix(in oklch, currentColor 38%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	.else a:hover strong,
	.else a:focus-visible strong {
		text-decoration-color: currentColor;
	}
	.else span {
		color: var(--ink-2);
		font-size: 15.5px;
	}
	@media (max-width: 900px) {
		.cols,
		.main dl div {
			grid-template-columns: 1fr;
		}
		.main {
			gap: 40px;
		}
		aside {
			position: static;
		}
		.pair {
			flex-direction: column;
			gap: 2px;
		}
		.else {
			margin-top: 64px;
		}
	}
</style>
