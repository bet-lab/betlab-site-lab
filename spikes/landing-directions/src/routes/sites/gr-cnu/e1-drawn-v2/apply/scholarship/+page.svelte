<script lang="ts">
	// 장학 제도: an old house under tracing paper, and the paper rolled up storey by storey: as high as the steps a student has
	// passed, the house is renewed; the separate grant for work shown outside; and how a step is counted and who decides.
	import Notes from '#lib/gr-cnu/e1-drawn-v2/Notes.svelte';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Awards from '#lib/gr-cnu/e1-drawn-v2/scholarship/Awards.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/scholarship/Stage.svelte';
	import { NOTES, OPEN } from '#lib/gr-cnu/e1-drawn-v2/scholarship/copy.js';

	/** The stage's pictures did not come. */
	let failed = $state(false);

	$effect(() => watch());
</script>

<svelte:head>
	<title>장학 제도 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.flat().join(' ')} />
</svelte:head>

<Stage still={view.reduced || failed} onfail={() => (failed = true)} />
<Awards />
<Notes of={NOTES} label="심사와 금액 안내" />
