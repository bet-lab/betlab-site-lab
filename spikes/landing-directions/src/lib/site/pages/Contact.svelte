<script lang="ts">
	// One of the two ways to reach the lab. Both pages have the same frame: who the page is for,
	// what the lab would like to know, and one button that opens a message with its subject set;
	// beside it, the address. What the left column says is the page's own.
	import { getSite } from '../context.js';
	import { t, ways, type Way } from '../copy.js';
	import { day } from '../dates.js';
	import { contact, news, study } from '../facts.js';

	let { way }: { way: Way } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const other = $derived(ways.find((w) => w.id !== way.id)!);
	const mail = $derived(`mailto:${contact.email}?subject=${encodeURIComponent(`[betlab] ${way.subject}`)}`);
	const joint = news.filter((n) => /^collaborative research/i.test(n.title));
</script>

<svelte:head>
	<title>{way.name} · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page">{way.title[lang]}</h1>
	<p class="lead">{way.about[lang]}</p>
</section>

<div class="wrap cols">
	<div class="main">
		{#if way.id === 'students'}
			<p class="intro" lang="en">{study.intro}</p>

			<section>
				<h2>{t.fitHead[lang]}</h2>
				<ul class="rows" lang="en">
					{#each study.fit as line (line)}
						<li>{line}</li>
					{/each}
				</ul>
			</section>

			<section>
				<h2>{t.disciplines[lang]}</h2>
				<ul class="rows" lang="en">
					{#each study.disciplines as line (line)}
						<li>{line}</li>
					{/each}
				</ul>
			</section>

			<section>
				<h2>{t.tools[lang]}</h2>
				<dl class="rows" lang="en">
					{#each study.tools as [what, which] (what)}
						<div>
							<dt>{what}</dt>
							<dd>{which}</dd>
						</div>
					{/each}
				</dl>
			</section>
		{:else}
			<p class="intro">{t.collabLead[lang]}</p>

			<section>
				<h2>{t.recentWork[lang]}</h2>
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

	<aside style:--h={way.hue}>
		<h2>{t.include[lang]}</h2>
		<ul class="ask">
			{#each way.ask[lang] as line (line)}
				<li>{line}</li>
			{/each}
		</ul>
		<a class="btn" href={mail}>{way.cta[lang]}</a>
		<dl>
			<div>
				<dt>{t.email[lang]}</dt>
				<dd><a class="link" href="mailto:{contact.email}">{contact.email}</a></dd>
			</div>
			<div>
				<dt>{t.phone[lang]}</dt>
				<dd><a class="link" href="tel:{contact.phone}">{contact.phone}</a></dd>
			</div>
			<div>
				<dt>{t.visit[lang]}</dt>
				<dd lang="en">{contact.place}<br />{contact.address}</dd>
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
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 400px;
		align-items: start;
		gap: 96px;
		padding-top: 40px;
		border-top: 1px solid var(--line);
	}
	.intro {
		max-width: 38em;
		font-size: 19px;
		line-height: 1.6;
		text-wrap: pretty;
	}
	.main section {
		margin-top: 56px;
	}
	.main h2 {
		margin-bottom: 16px;
		font-size: 24px;
		font-weight: 560;
		letter-spacing: -0.018em;
	}
	.main li,
	.main dl > div {
		padding: 13px 0;
		color: var(--ink-2);
	}
	.main dl > div {
		display: grid;
		grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr);
		gap: 6px 32px;
	}
	.main dt {
		color: var(--ink);
		font-weight: 520;
	}
	.pair {
		display: flex;
		justify-content: space-between;
		gap: 24px;
	}
	.pair span:first-child {
		color: var(--ink);
	}
	.when {
		flex: none;
		font-size: 15px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}

	aside {
		position: sticky;
		top: calc(var(--head) + 32px);
		padding: 30px 30px 14px;
		border-radius: 24px;
		background: hsl(var(--h) 46% 95.5%);
	}
	aside h2 {
		font-size: 21px;
		font-weight: 560;
		letter-spacing: -0.014em;
	}
	.ask {
		margin-top: 14px;
	}
	.ask li {
		padding: 11px 0;
		border-top: 1px solid hsl(var(--h) 30% 86%);
	}
	aside .btn {
		justify-content: center;
		width: 100%;
		min-height: 52px;
		margin-top: 22px;
		font-size: 16.5px;
	}
	aside dl {
		margin-top: 26px;
	}
	aside dl > div {
		display: grid;
		grid-template-columns: 76px minmax(0, 1fr);
		gap: 12px;
		padding: 14px 0;
		border-top: 1px solid hsl(var(--h) 30% 86%);
		font-size: 15.5px;
	}
	aside dt {
		color: var(--ink-3);
	}

	.else {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 32px;
		margin: clamp(80px, 8.4vw, 128px) auto 0;
		padding: 28px 0;
		border-block: 1px solid var(--line);
	}
	.else p {
		font-size: 20px;
		color: var(--ink-2);
	}
	.else a {
		text-align: right;
	}
	.else strong {
		display: block;
		font-size: 24px;
		font-weight: 560;
		letter-spacing: -0.018em;
		text-decoration: underline;
		text-decoration-color: rgb(23 24 27 / 0.28);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.18s var(--ease);
	}
	.else a:hover strong {
		text-decoration-color: currentColor;
	}
	.else span {
		display: block;
		margin-top: 4px;
		font-size: 15.5px;
		color: var(--ink-3);
	}
	@media (max-width: 1040px) {
		.cols {
			grid-template-columns: 1fr;
			gap: 56px;
		}
		aside {
			position: static;
		}
	}
	@media (max-width: 900px) {
		.else {
			flex-direction: column;
			align-items: flex-start;
		}
		.else a {
			text-align: left;
		}
		.pair {
			flex-direction: column;
			gap: 2px;
		}
	}
</style>
