<script lang="ts">
	// 비교과 프로그램: the three kinds of work outside the classes, each with what it holds; then where the
	// work a student takes part in is kept.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PROGRAMS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, own, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const walkabout = POSTS.find((p) => p.id === 'a12')!;
</script>

<svelte:head>
	<title>비교과 프로그램 — {SITE.name}</title>
	<meta name="description" content={PROGRAMS.lead} />
</svelte:head>

<PageHead
	title={PROGRAMS.title}
	lead={PROGRAMS.lead}
	picture={{ src: own(walkabout.photo), alt: walkabout.alt, pos: '50% 55%' }}
/>

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-label="세 갈래">
	<ol class="kinds">
		{#each PROGRAMS.kinds as k, i (k.name)}
			<li>
				<h2 class="rule-head"><span class="n num">{i + 1}</span>{k.name}</h2>
				<p class="line">{k.line}</p>
				<ul>
					{#each k.items as it (it)}<li>{it}</li>{/each}
				</ul>
			</li>
		{/each}
	</ol>
</section>

<section class="body" aria-labelledby="log-head">
	<div class="sheet">
		<h2 class="sec-title" id="log-head">{PROGRAMS.logHead}</h2>
		<p>{PROGRAMS.logLine}</p>
		<div class="links">
			<a class="more under" href={to(PROGRAMS.noticeLink.path)}>{PROGRAMS.noticeLink.label}</a>
			<a class="more under" href={to(PROGRAMS.feedLink.path)}>{PROGRAMS.feedLink.label}</a>
		</div>
	</div>
</section>

<style>
	.kinds {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
	}
	.kinds .rule-head {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		color: var(--paper-ink);
		border-bottom-color: var(--paper-ink);
		padding-bottom: 16px;
	}
	.n {
		margin-right: 12px;
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		vertical-align: 0.2em;
	}
	.line {
		margin-top: 16px;
		color: var(--paper-ink-2);
	}
	ul {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
	}
	ul li {
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
		font-size: 17px;
		font-weight: var(--fw-ui);
	}
	.sheet {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(28px, 4vw, 48px);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	.sheet p {
		color: var(--paper-ink-2);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}
	@media (max-width: 860px) {
		.kinds {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
