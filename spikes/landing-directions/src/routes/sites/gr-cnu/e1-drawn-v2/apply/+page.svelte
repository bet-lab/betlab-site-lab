<script lang="ts">
	// 모집 안내: a place among people looking up at an old house, and someone drawn into it; who may apply, and whether one may
	// oneself; the four steps of the choosing, told by that one place; and the calls, those to come and the open ones. The days
	// of a call are in the call, not here.
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import Phrases from '#lib/gr-cnu/e1-drawn-v2/Phrases.svelte';
	import { CALL, NOTICES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PLAN } from '#lib/gr-cnu/e1-drawn-v2/programme.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Check from '#lib/gr-cnu/e1-drawn-v2/apply/Check.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/apply/Stage.svelte';
	import Steps from '#lib/gr-cnu/e1-drawn-v2/apply/Steps.svelte';
	import { CALLS, OPEN, WHO } from '#lib/gr-cnu/e1-drawn-v2/apply/copy.js';

	const calls = NOTICES.filter((n) => n.kind === '모집');
	/** The stage's pictures did not come, or there is nothing to draw them on. */
	let failed = $state(false);

	$effect(() => watch());
</script>

<svelte:head>
	<title>모집 안내 — {SITE.name}</title>
	<meta name="description" content={[...OPEN.lead[1], ...WHO.who].join(' ')} />
</svelte:head>

<Stage still={view.reduced || failed} call={CALL} onfail={() => (failed = true)} />
{#if PLAN}<Check plan={PLAN} />{/if}
<Steps />
<section class="body calls" aria-labelledby="calls-head">
	<div class="head">
		<h2 id="calls-head">{CALLS.name}</h2>
		{#if CALLS.next.length}<p>{#each CALLS.next as s, i (i)}{i ? ' ' : ''}<Phrases of={s} />{/each}</p>{/if}
	</div>
	<div class="list"><NoticeList items={calls} kind="모집" /></div>
	<div class="links">
		<a class="more under" href={to('news/notices/?kind=모집')}>{CALLS.all}</a>
		<a class="more under" href={to('faq/')}>{CALLS.faq}</a>
	</div>
</section>

<style>
	/* over the measure every `.body` has, in whichever order the two sheets come */
	.calls.body {
		padding-top: 0;
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 4px 32px;
	}
	.head p {
		color: var(--paper-ink-2);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.list {
		margin-top: clamp(16px, 1.8vw, 26px);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}
</style>
