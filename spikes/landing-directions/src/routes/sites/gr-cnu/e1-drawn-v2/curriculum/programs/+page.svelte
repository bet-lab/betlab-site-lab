<script lang="ts">
	// 비교과 프로그램: from the desk out to the place, then the three kinds of work outside the classes, each told by one
	// picture, one way to the points that are asked for, and where a student's own work is kept and what is coming up.
	import Notes from '#lib/gr-cnu/e1-drawn-v2/Notes.svelte';
	import { PLAN } from '#lib/gr-cnu/e1-drawn-v2/programme.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Example from '#lib/gr-cnu/e1-drawn-v2/programs/Example.svelte';
	import Kinds from '#lib/gr-cnu/e1-drawn-v2/programs/Kinds.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/programs/Stage.svelte';
	import { NOTES, OPEN } from '#lib/gr-cnu/e1-drawn-v2/programs/copy.js';

	/** The stage's pictures did not come, or there is nothing to draw them on. */
	let failed = $state(false);

	$effect(() => watch());
</script>

<svelte:head>
	<title>비교과 프로그램 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.flat().join(' ')} />
</svelte:head>

<Stage still={view.reduced || failed} onfail={() => (failed = true)} />
<Kinds />
{#if PLAN}<Example plan={PLAN} />{/if}
<Notes of={NOTES} label="비교과 안내" />
