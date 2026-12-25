<script lang="ts">
	// One of the two ways to reach the lab: its door stands open at the head (porch/Scene.svelte draws it behind the words).
	// Both pages have the same frame: who the page is for,
	// what the lab would like to know, and one button that opens a message with its subject set;
	// beside it, the address. What the left column says is the page's own. In a narrow window what to
	// send and the button come right after the introduction, and the address at the end.
	import { MediaQuery } from 'svelte/reactivity';
	import { t, ways, type Way } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { news, study } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';
	import Address from '../Address.svelte';
	import { getSite } from '../context.js';
	import { thin } from '../porch/thin.js';
	import Short from '../Short.svelte';
	import { studyKo } from '../study.js';

	let { way }: { way: Way } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	// the graduate-study page in the page's language (the tools keep their names)
	const s = $derived(lang === 'ko' ? studyKo : study);

	const other = $derived(ways.find((w) => w.id !== way.id)!);
	const shared = news.filter((n) => /^collaborative research/i.test(n.title));

	// In one column the address ends the page. The style sheet sends it there at once; when the page runs it moves
	// there in the document too, so it is read where it is seen. It is moved, not drawn again: what has the focus or
	// is selected in it stays so. The move waits for the web fonts: while these are on their way the browser keeps what
	// is being read where it stands, though the rows above it wrap anew, and a part moved meanwhile makes it let go.
	const oneColumn = new MediaQuery('(max-width: 900px)', false);
	const whereSeen = (address: HTMLElement) => {
		const beside = address.parentElement!;
		const cols = beside.parentElement!;
		$effect(() => {
			const place = oneColumn.current ? cols : beside;
			let due = true;
			void document.fonts.ready.then(() => {
				if (!due || address.parentElement === place) return;
				const focused = document.activeElement;
				const chosen = getSelection();
				const [from, fromAt, to, toAt] = [chosen?.anchorNode, chosen?.anchorOffset, chosen?.focusNode, chosen?.focusOffset];
				place.append(address);
				if (focused instanceof HTMLElement && address.contains(focused)) focused.focus({ preventScroll: true });
				if (from && to && (address.contains(from) || address.contains(to))) chosen?.setBaseAndExtent(from, fromAt!, to, toAt!);
			});
			return () => (due = false);
		});
	};
</script>

<svelte:head>
	<title>{way.name} · betlab</title>
</svelte:head>

<section class="wrap head" data-sky="night" data-e1v4-under>
	<div class="say" data-porch-words {@attach thin}>
		<p class="label" lang="en">{way.name}</p>
		<h1 class="h-page">{way.title[lang]}</h1>
		<p class="lead"><Short text={way.about[lang]} /></p>
	</div>
</section>

<div class="wrap cols">
	<p class="intro"><Short text={way.id === 'students' ? s.intro : t.collabLead[lang]} /></p>

	<aside>
		<div class="write">
			<h2 class="label">{t.include[lang]}</h2>
			<ul class="ask">
				{#each way.ask[lang] as line (line)}
					<li><Short text={line} /></li>
				{/each}
			</ul>
			<Mail class="btn" subject="[betlab] {way.subject}" label={way.cta[lang]} before="#e1v4-mail" />
		</div>
		<div class="address" {@attach whereSeen}><Address /></div>
	</aside>

	<div class="main">
		{#if way.id === 'students'}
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
</div>

<section class="wrap else">
	<p>{t.otherWay[lang]}</p>
	<a href={site.to(other.path)}>
		<strong lang="en">{other.name}</strong>
		<span>{other.title[lang]}</span>
	</a>
</section>

<style>
	.head {
		position: relative;
		display: grid;
		align-items: end;
		height: var(--one);
		padding-bottom: clamp(30px, 6svh, 60px);
	}
	.say {
		max-width: 41vw;
	}
	.say .label {
		margin-bottom: 16px;
		color: var(--ink-2);
	}
	.say .h-page {
		font-size: clamp(36px, 3.95vw, 62px);
	}
	.say .lead {
		margin-top: 18px;
		color: var(--soft);
	}
	/* a phone: the words stand on the ground under the door */
	@media (max-width: 700px) {
		.head {
			padding-bottom: 26px;
		}
		.say {
			max-width: none;
		}
		.say .label {
			margin-bottom: 8px;
		}
		.say .h-page {
			font-size: clamp(30px, 8.7vw, 40px);
		}
		.say .lead {
			margin-top: 10px;
		}
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, 400px);
		grid-template-rows: auto 1fr;
		column-gap: clamp(40px, 7vw, 120px);
		padding-top: clamp(36px, 4.4vw, 60px);
	}
	.intro {
		grid-area: 1 / 1;
		max-width: 62ch;
		font-size: 19px;
		line-height: 1.62;
		color: var(--soft);
		text-wrap: pretty;
	}
	/* (a phrase nearly as wide as a phone's column, held whole, would leave the word before it alone on its line) */
	@media (max-width: 480px) {
		.intro :global(span) {
			white-space: normal;
		}
	}
	.main {
		grid-area: 2 / 1;
		min-width: 0;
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
	/* the words keep their measure, the line under them runs to the end of the column */
	.main li {
		padding: 14px max(0px, 100% - 76ch) 14px 0;
		color: var(--ink-2);
	}
	.main .pair {
		padding-right: 0;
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
		max-width: 60ch;
		color: var(--ink);
	}
	.when {
		font-size: 14.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	aside {
		grid-area: 1 / 2 / span 2;
		position: sticky;
		top: calc(var(--head) + 24px);
		align-self: start;
	}
	/* opened at the email row (where the button leads before the page runs: Mail's `before`), the column moves with
	   the page: held under the head line, a column taller than a low window would leave the row below the window
	   (an engine without `:has()` keeps it held) */
	aside:has(:global(#e1v4-mail:target)) {
		position: static;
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
	.address {
		margin-top: 26px;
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
	.else a:active strong {
		color: var(--amber);
	}
	@media (hover: hover) {
		.else a:hover strong {
			color: var(--amber);
		}
	}
	.else span {
		color: var(--ink-2);
	}
	/* one column: the introduction, what to send and the button between two rules, the rest, the address */
	@media (max-width: 900px) {
		.cols,
		.main dl div {
			grid-template-columns: minmax(0, 1fr);
		}
		.cols {
			grid-template-rows: none;
		}
		.intro,
		.main {
			grid-area: auto;
		}
		aside {
			display: contents;
		}
		.write {
			margin-top: 36px;
			padding-block: 22px 28px;
			border-block: 1px dotted var(--rule);
		}
		.address {
			order: 1;
			margin-top: 48px;
		}
	}
	/* an unfolded phone, a small tablet: the button beside the list, not a bar as wide as the page */
	@media (min-width: 620.02px) and (max-width: 900px) {
		.write {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			column-gap: 40px;
			align-items: end;
		}
		.write h2 {
			grid-column: 1 / -1;
		}
		.ask {
			margin-bottom: 0;
		}
		aside :global(.btn) {
			width: auto;
			min-width: 272px;
		}
	}
</style>
