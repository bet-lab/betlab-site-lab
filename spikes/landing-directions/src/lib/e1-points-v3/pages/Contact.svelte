<script lang="ts">
	// One of the two ways to reach the lab. Both pages have the same frame: who the page is for,
	// what the lab would like to know, and one button that opens a message with its subject set;
	// beside it, the address. What the left column says is the page's own.
	import { t, ways, type Way } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { contact, news, study } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';
	import { getSite } from '../context.js';
	import Short from '../Short.svelte';
	import { studyKo } from '../study.js';

	let { way }: { way: Way } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	// the graduate-study page in the page's language (the tools keep their names)
	const s = $derived(lang === 'ko' ? studyKo : study);

	const other = $derived(ways.find((w) => w.id !== way.id)!);
	const shared = news.filter((n) => /^collaborative research/i.test(n.title));
</script>

<svelte:head>
	<title>{way.name} · betlab</title>
</svelte:head>

<section class="wrap opening">
	<p class="label" lang="en">{way.name}</p>
	<h1 class="h-page">{way.title[lang]}</h1>
	<p class="lead"><Short text={way.about[lang]} /></p>
</section>

<div class="wrap cols">
	<div class="main">
		{#if way.id === 'students'}
			<p class="intro"><Short text={s.intro} /></p>

			<section>
				<h2>{t.fitHead[lang]}</h2>
				<ul class="rows">
					{#each s.fit as line (line)}
						<li><Short text={line} /></li>
					{/each}
				</ul>
			</section>

			<section>
				<h2>{t.disciplines[lang]}</h2>
				<ul class="rows">
					{#each s.disciplines as line (line)}
						<li><Short text={line} /></li>
					{/each}
				</ul>
			</section>

			<section>
				<h2>{t.tools[lang]}</h2>
				<dl class="rows">
					{#each s.tools as [what, which] (what)}
						<div>
							<dt>{what}</dt>
							<dd lang="en"><Short text={which} /></dd>
						</div>
					{/each}
				</dl>
			</section>
		{:else}
			<p class="intro"><Short text={t.collabLead[lang]} /></p>

			<section>
				<h2>{t.recentWork[lang]}</h2>
				<ul class="rows">
					{#each shared as n (n.date)}
						<li class="pair">
							<span lang="en"><Short text={n.title} min={16} /></span>
							<span class="when">{day(n.date, lang, n.until)}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>

	<aside>
		<h2 class="label">{t.include[lang]}</h2>
		<ul class="ask">
			{#each way.ask[lang] as line (line)}
				<li><Short text={line} /></li>
			{/each}
		</ul>
		<Mail class="btn" subject="[betlab] {way.subject}" label={way.cta[lang]} before="#e1v3-mail" />
		<dl>
			<div id="e1v3-mail">
				<dt>{t.email[lang]}</dt>
				<dd><Mail class="link" /></dd>
			</div>
			<div>
				<dt>{t.phone[lang]}</dt>
				<dd><a class="link" href="tel:{contact.phone}">{contact.phone}</a></dd>
			</div>
			<div>
				<dt>{t.visit[lang]}</dt>
				<!-- lines break only between the parts of a name or an address, never inside one -->
				<dd lang="en">
					{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}<br />
					{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}
				</dd>
			</div>
		</dl>
	</aside>
</div>

<section class="wrap else">
	<p>{t.otherWay[lang]}</p>
	<a href={site.to(other.path)}>
		<strong lang="en">{other.name}</strong>
		<span>{other.title[lang]}</span>
	</a>
</section>

<style>
	.unit {
		white-space: nowrap;
	}
	.opening .label {
		margin-bottom: 18px;
		color: var(--amber);
	}
	.opening .h-page {
		font-size: clamp(38px, 4.8vw, 68px);
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, 400px);
		gap: 48px clamp(40px, 7vw, 120px);
		padding-top: 32px;
		border-top: 1px dotted var(--rule);
	}
	.intro {
		max-width: 62ch;
		font-size: 19px;
		line-height: 1.62;
		color: var(--soft);
		text-wrap: pretty;
	}
	.main section {
		margin-top: clamp(40px, 5vw, 64px);
	}
	.main h2 {
		margin-bottom: 14px;
		font-family: var(--display);
		font-size: 22px;
		font-weight: 420;
		letter-spacing: -0.014em;
		text-wrap: balance;
	}
	.main li {
		max-width: 76ch;
		padding: 14px 0;
		color: var(--ink-2);
	}
	.main dl div {
		display: grid;
		grid-template-columns: 220px minmax(0, 1fr);
		gap: 4px 24px;
		padding: 14px 0;
	}
	.main dt {
		color: var(--ink);
	}
	.main dd {
		color: var(--ink-2);
	}
	.pair {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 4px 24px;
	}
	.pair span:first-child {
		color: var(--ink);
	}
	.when {
		font-size: 14.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	aside {
		position: sticky;
		top: calc(var(--head) + 24px);
		align-self: start;
		padding: 24px 24px 26px;
		border: 1px solid var(--rule-2);
		background: var(--bg-2);
	}
	/* opened at the email row (where the button leads before the page runs: Mail's `before`), the column moves with
	   the page: held under the head line, a column taller than a low window would leave the row below the window
	   (an engine without `:has()` keeps it held) */
	aside:has(#e1v3-mail:target) {
		position: static;
	}
	#e1v3-mail {
		scroll-margin-top: calc(var(--head) + 16px);
	}
	.ask {
		margin: 14px 0 22px;
	}
	.ask li {
		position: relative;
		padding: 5px 0 5px 18px;
	}
	.ask li::before {
		content: '';
		position: absolute;
		left: 2px;
		top: 0.82em;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--amber);
	}
	aside :global(.btn) {
		width: 100%;
		justify-content: center;
	}
	aside dl {
		margin-top: 26px;
	}
	aside dl div {
		padding: 13px 0;
		border-top: 1px dotted var(--rule);
	}
	aside dt {
		font-size: 13.5px;
		color: var(--ink-3);
	}
	aside dd {
		margin-top: 3px;
		font-size: 15.5px;
		line-height: 1.5;
	}
	.else {
		margin-top: clamp(72px, 9vw, 128px);
	}
	.else p {
		margin-bottom: 14px;
		font-size: 15px;
		color: var(--ink-3);
	}
	.else a {
		display: grid;
		gap: 4px;
		padding: 22px 0;
		border-block: 1px dotted var(--rule);
	}
	.else strong {
		font-family: var(--display);
		font-size: clamp(24px, 2.3vw, 32px);
		font-weight: 360;
		letter-spacing: -0.02em;
		transition: color 0.2s;
	}
	.else a:hover strong {
		color: var(--amber);
	}
	.else span {
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		.cols,
		.main dl div {
			grid-template-columns: 1fr;
		}
		aside {
			position: static;
		}
	}
</style>
