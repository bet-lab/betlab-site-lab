<script lang="ts">
	// One of the two ways to reach the lab. Both pages have the same frame: who the page is for,
	// what the lab would like to know, and one button that opens a message with its subject set;
	// beside it, the address. What the left column says is the page's own.
	import Band from '../Band.svelte';
	import { getSite } from '../context.js';
	import { t, ways, type Way } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { contact, news, study } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';

	let { way }: { way: Way } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const other = $derived(ways.find((w) => w.id !== way.id)!);
	const joint = news.filter((n) => /^collaborative research/i.test(n.title));
</script>

<svelte:head>
	<title>{way.name} · betlab</title>
</svelte:head>

<section class="pad pg-top">
	<p class="way hg" lang="en">{way.name}</p>
	<h1 class="page-h hg">{way.title[lang]}</h1>
	<p class="lead hg">{way.about[lang]}</p>
</section>

<div class="pad">
	<Band id={way.id === 'students' ? 'env' : 'prob'} eager whole class="strip" sizes="100vw" />
</div>

<div class="pad cols">
	<div class="main">
		{#if way.id === 'students'}
			<p class="intro hg" lang="en">{study.intro}</p>
			<section>
				<h2 class="cap hg">{t.fitHead[lang]}</h2>
				<ul class="ln" lang="en">
					{#each study.fit as line (line)}
						<li class="hg">{line}</li>
					{/each}
				</ul>
			</section>
			<section>
				<h2 class="cap hg">{t.disciplines[lang]}</h2>
				<ul class="ln" lang="en">
					{#each study.disciplines as line (line)}
						<li class="hg">{line}</li>
					{/each}
				</ul>
			</section>
			<section>
				<h2 class="cap hg">{t.tools[lang]}</h2>
				<dl class="ln pairs" lang="en">
					{#each study.tools as [what, which] (what)}
						<div class="hg">
							<dt>{what}</dt>
							<dd>{which}</dd>
						</div>
					{/each}
				</dl>
			</section>
		{:else}
			<p class="intro hg">{t.collabLead[lang]}</p>
			<section>
				<h2 class="cap hg">{t.recentWork[lang]}</h2>
				<ul class="ln">
					{#each joint as n (n.date)}
						<li class="pair hg">
							<span lang="en">{n.title}</span>
							<span class="when">{day(n.date, lang, n.until)}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
	<aside class="hg">
		<h2 class="cap">{t.include[lang]}</h2>
		<ul class="ask">
			{#each way.ask[lang] as line (line)}
				<li>{line}</li>
			{/each}
		</ul>
		<Mail class="btn" subject="[betlab] {way.subject}" label={way.cta[lang]} before="#e3-mail" />
		<dl>
			<div id="e3-mail">
				<dt>{t.email[lang]}</dt>
				<dd><Mail class="hover-u" /></dd>
			</div>
			<div>
				<dt>{t.phone[lang]}</dt>
				<dd><a class="hover-u" href="tel:{contact.phone}">{contact.phone}</a></dd>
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

<section class="pad else">
	<a class="hg" href={site.to(other.path)}>
		<span class="q">{t.otherWay[lang]}</span>
		<strong lang="en">{other.name}</strong>
		<span class="t">{other.title[lang]}</span>
	</a>
</section>

<style>
	/* the site's third ink (#6a707a) reads 4.48 : 1 on the paper, under the 4.5 small text needs; on this page it is
	   taken one step darker, the same grey (4.97 : 1) */
	.pad {
		--ink-3: #636973;
	}
	.way {
		margin-bottom: 14px;
		font-size: 15px;
		font-weight: 500;
		color: var(--ink-3);
	}
	.pad > :global(.strip) {
		height: clamp(132px, 13vw, 210px);
		margin-top: clamp(40px, 4.4vw, 64px);
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 0.82fr);
		gap: 56px clamp(40px, 6vw, 112px);
		align-items: start;
		margin-top: clamp(64px, 6.6vw, 104px);
	}
	.intro {
		max-width: 36em;
		font-size: 18px;
		line-height: 1.6;
	}
	.main section {
		margin-top: 48px;
	}
	.main li {
		padding: 14px 0 15px;
		line-height: 1.5;
	}
	.pairs > div {
		display: grid;
		grid-template-columns: minmax(0, 0.7fr) minmax(0, 1fr);
		gap: 4px 24px;
		padding: 14px 0 15px;
	}
	.pairs dt {
		font-weight: 600;
	}
	.pairs dd {
		margin: 0;
		color: var(--ink-2);
	}
	.pair {
		display: flex;
		justify-content: space-between;
		gap: 20px;
	}
	aside {
		position: sticky;
		top: calc(var(--head) + 32px);
	}
	.ask {
		margin: 14px 0 26px;
	}
	.ask li {
		padding: 5px 0;
		font-size: 16px;
	}
	aside dl {
		margin-top: 32px;
		border-top: 1px solid var(--line);
	}
	aside dl > div {
		display: grid;
		grid-template-columns: 6.2em minmax(0, 1fr);
		gap: 12px;
		padding: 12px 0 13px;
		border-bottom: 1px solid var(--line);
		font-size: 14.5px;
		line-height: 1.5;
	}
	/* where the button leads before the page runs (Mail's `before`): the row stands below the head line and the 44px its text fades over */
	#e3-mail {
		scroll-margin-top: calc(var(--head) + 52px);
	}
	/* opened at that row, the column moves with the page: held under the head line, a column taller than a low window
	   leaves the row below the window when the page moves to it (an engine without `:has()` keeps it held) */
	aside:has(#e3-mail:target) {
		position: static;
	}
	aside dt {
		color: var(--ink-3);
	}
	aside dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	/* too narrow for the address beside its name: the name goes above */
	@media (max-width: 380px) {
		aside dl > div {
			grid-template-columns: minmax(0, 1fr);
			gap: 2px;
		}
	}
	.else {
		margin-top: clamp(96px, 10vw, 160px);
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	.else a {
		display: grid;
		grid-template-columns: minmax(0, 0.82fr) minmax(0, 0.8fr) minmax(0, 0.8fr);
		gap: 8px clamp(28px, 4vw, 64px);
		align-items: baseline;
		padding: 28px 0 30px;
		border-top: 1px solid var(--line-2);
		border-bottom: 1px solid var(--line-2);
	}
	.q {
		font-size: 15px;
		color: var(--ink-3);
	}
	.else strong {
		font-size: var(--t-2);
		line-height: 1.15;
		font-weight: 300;
		letter-spacing: -0.02em;
	}
	.t {
		color: var(--ink-2);
	}
	.else a:hover strong {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
	}
	@media (max-width: 900px) {
		.cols,
		.else a,
		.pairs > div {
			grid-template-columns: 1fr;
		}
		.cols {
			row-gap: 96px;
		}
		aside {
			position: static;
		}
	}
</style>
