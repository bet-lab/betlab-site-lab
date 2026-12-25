<script lang="ts">
	// 이수 체계: one old building and two sheets of tracing paper, one for each of the two majors. What each draws first, and
	// then; the two sheets over one another; the one drawing, and the building after it; and on the street before it what it
	// takes to complete the programme. Then, on the paper, the courses by their terms, how the terms go, and what is left for
	// one who had some of the core before.
	import Notes from '#lib/gr-cnu/e1-drawn-v2/Notes.svelte';
	import { PLAN } from '#lib/gr-cnu/e1-drawn-v2/programme.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Along from '#lib/gr-cnu/e1-drawn-v2/curriculum/Along.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/curriculum/Stage.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/curriculum/Still.svelte';
	import Take from '#lib/gr-cnu/e1-drawn-v2/curriculum/Take.svelte';
	import Way from '#lib/gr-cnu/e1-drawn-v2/curriculum/Way.svelte';
	import { NOTES_A, OPEN } from '#lib/gr-cnu/e1-drawn-v2/curriculum/copy.js';
	import type { End } from '#lib/gr-cnu/e1-drawn-v2/curriculum/pictures.js';

	/** The stage's pictures did not come. */
	let failed = $state(false);
	const still = $derived(view.reduced || failed);
	/** The stage's last view, for the page to scroll on from. */
	let end = $state.raw<End>();

	$effect(() => watch());
</script>

<svelte:head>
	<title>이수 체계 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<Stage {still} onfail={() => (failed = true)} onend={(e) => (end = e)} />
<Still on={still} />
<Along end={still ? undefined : end} />
{#if PLAN}<Take plan={PLAN} />{/if}
<Way before={false} />
<Notes of={NOTES_A} label="이수 안내" />
