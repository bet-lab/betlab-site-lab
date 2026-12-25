<script lang="ts">
	// One of the two ways to reach the lab. Both pages have the same frame: who the page is for,
	// what the lab would like to know, and one button that opens a message with its subject set;
	// beside it, the address. What the left column says is the page's own. Without boxes (?box=) one fine
	// line parts what to write from where to reach the lab, and in a narrow window what to write comes
	// right after the introduction.
	import Band from '../Band.svelte';
	import { getSite } from '../context.js';
	import { say, tie } from '../lines.js';
	import Reach from '../Reach.svelte';
	import { studyKo } from '../study.js';
	import { t, ways, type Way } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { news, study } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';

	let { way }: { way: Way } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	// the graduate-study page in the page's language (the tools keep their names)
	const s = $derived(lang === 'ko' ? studyKo : study);
	const line = (text: string) => (lang === 'ko' ? tie(text) : text);

	const other = $derived(ways.find((w) => w.id !== way.id)!);
	const joint = news.filter((n) => /^collaborative research/i.test(n.title));
</script>

<svelte:head>
	<title>{way.name} · betlab</title>
</svelte:head>

{#snippet write()}
	<h2 class="cap">{t.include[lang]}</h2>
	<ul class="ask">
		{#each way.ask[lang] as line (line)}
			<li>{line}</li>
		{/each}
	</ul>
	<Mail class="btn" subject="[betlab] {way.subject}" label={way.cta[lang]} before="#e3-mail" />
{/snippet}

<section class="pad pg-top">
	<p class="way hg" lang="en">{way.name}</p>
	<h1 class="page-h hg">{say(way.title, lang, 14)}</h1>
	<p class="lead hg">{say(way.about, lang)}</p>
</section>

<div class="pad">
	<Band id={way.id === 'students' ? 'env' : 'prob'} eager class="strip" sizes="100vw" />
</div>

<div class="pad cols">
	<div class="main">
		{#if way.id === 'students'}
			<p class="intro hg">{line(s.intro)}</p>
			<div class="write here hg">{@render write()}</div>
			<section>
				<h2 class="cap hg">{t.fitHead[lang]}</h2>
				<ul class="ln">
					{#each s.fit as who (who)}
						<li class="hg">{line(who)}</li>
					{/each}
				</ul>
			</section>
			<section>
				<h2 class="cap hg">{t.disciplines[lang]}</h2>
				<ul class="ln">
					{#each s.disciplines as field (field)}
						<li class="hg">{line(field)}</li>
					{/each}
				</ul>
			</section>
			<section>
				<h2 class="cap hg">{t.tools[lang]}</h2>
				<dl class="ln pairs">
					{#each s.tools as [what, which] (what)}
						<div class="hg">
							<dt>{what}</dt>
							<dd lang="en">{which}</dd>
						</div>
					{/each}
				</dl>
			</section>
		{:else}
			<p class="intro hg">{say(t.collabLead, lang)}</p>
			<div class="write here hg">{@render write()}</div>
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
		<div class="write">{@render write()}</div>
		<div class="reach"><Reach /></div>
	</aside>
</div>

<section class="pad else">
	<a class="hg" href={site.to(other.path)}>
		<span class="q">{say(t.otherWay, lang)}</span>
		<strong lang="en">{other.name}</strong>
		<span class="t">{say(other.title, lang)}</span>
	</a>
</section>

<style>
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
	.reach {
		margin-top: 32px;
	}
	/* what to write stands beside the page's column, or in it, never in both */
	.here {
		display: none;
	}
	/* opened at that row, the column moves with the page: held under the head line, a column taller than a low window
	   leaves the row below the window when the page moves to it (an engine without `:has()` keeps it held) */
	aside:has(:global(#e3-mail:target)) {
		position: static;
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

	/* ---- without boxes (?box=) ---- */
	:global(:root[data-e3-box]) .write .cap {
		padding: 0;
		border: 0;
	}
	:global(:root[data-e3-box]) .ask {
		margin: 10px 0 24px;
	}
	@media (max-width: 900px) {
		:global(:root[data-e3-box]) aside > .write {
			display: none;
		}
		:global(:root[data-e3-box]) .main > .here {
			display: block;
			margin-top: 40px;
		}
		:global(:root[data-e3-box]) .main > .here + section {
			margin-top: 56px;
		}
		:global(:root[data-e3-box]) .cols {
			row-gap: 64px;
		}
		/* the last list above ends on a line of its own */
		:global(:root[data-e3-box]) .reach {
			margin-top: 0;
			--over: 0;
		}
	}
</style>
