<script lang="ts">
	// 교과목: one model of a building on a desk at night, which every stage of the courses adds to; under it, on the paper,
	// what the courses of each stage are about for each major; then this term's courses and what they count towards.
	import Notes from '#lib/gr-cnu/e1-drawn-v2/Notes.svelte';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/courses/Stage.svelte';
	import Table from '#lib/gr-cnu/e1-drawn-v2/courses/Table.svelte';
	import { NOTES, OPEN } from '#lib/gr-cnu/e1-drawn-v2/courses/copy.js';

	/** The stage's pictures did not come, or there is nothing to draw them on. */
	let failed = $state(false);

	$effect(() => watch());
</script>

<svelte:head>
	<title>교과목 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<Stage still={view.reduced || failed} onfail={() => (failed = true)} />
<Table />
<Notes of={NOTES} label="과목 안내" />
