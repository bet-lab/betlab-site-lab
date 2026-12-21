<script lang="ts">
	// 사업단 소개 as a critique wall: the things a studio pins up to be read — a thermal print, a survey, a
	// detail on tracing paper, a model, the printout of an analysis — laid on one felt wall with the title
	// sheet among them, and the wall read in five parts as the reader comes closer: why the school was set up,
	// the way it teaches, who teaches, what it has built up, and where the learning happens.
	import '#lib/gr-cnu/e1-drawn-v2/poc/about-g/wall.css';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { ABOUT, PRIVATE } from '#lib/gr-cnu/e1-drawn-v2/about/facts.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Hero from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/Hero.svelte';
	import Why from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/Why.svelte';
	import Teach from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/Teach.svelte';
	import Faculty from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/Faculty.svelte';
	import RecordPart from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/Record.svelte';
	import Place from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/Place.svelte';
	import { WALL } from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/media.js';
	import type { ZoneId } from '#lib/gr-cnu/e1-drawn-v2/poc/about-g/copy.js';

	const names: Record<ZoneId, string> = {
		why: ABOUT.why.head,
		teach: ABOUT.strategies.head,
		people: ABOUT.facultyHead,
		record: ABOUT.recordHead,
		place: ABOUT.placeHead
	};
	const shown: ZoneId[] = PRIVATE ? ['why', 'teach', 'people', 'record', 'place'] : ['why', 'teach'];

	let live = $state(false);
	$effect(() => {
		live = true;
	});
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT.lead} />
</svelte:head>

<div class="gw" class:live style:background-image="url({WALL})">
	<Hero {names} {shown} />
	<div class="tabs-on-wall"><PartTabs /></div>
	<Why />
	<Teach />
	{#if PRIVATE}
		<Faculty />
		<RecordPart />
		<Place />
	{/if}
	<div class="end" aria-hidden="true"></div>
</div>

<style>
	/* the part's tabs, on the felt rather than the paper: the same row in the wall's light ink */
	.tabs-on-wall {
		--paper-ink: var(--ink);
		--paper-ink-3: var(--ink-2);
		--paper-rule: rgb(238 240 242 / 0.2);
		--lamp-deep: var(--glow);
		position: relative;
		z-index: 2;
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: 0 var(--pad);
	}
	.tabs-on-wall :global(.strip) {
		margin-bottom: 0;
	}
	.end {
		height: var(--zone-gap);
	}
</style>
