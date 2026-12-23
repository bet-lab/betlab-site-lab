<script lang="ts">
	// 찾아오는 길: the campus drawn on one sheet, with the walk from each gate to the building the school is in. The camera
	// comes down to that building and the floor it is on; then the walks as a list, and whom to call before coming.
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/location/Stage.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/location/Still.svelte';
	import Walk from '#lib/gr-cnu/e1-drawn-v2/location/Walk.svelte';
	import { OPEN } from '#lib/gr-cnu/e1-drawn-v2/location/copy.js';

	/** The stage's pictures did not come. */
	let failed = $state(false);
	const still = $derived(view.reduced || failed);

	$effect(() => watch());
</script>

<svelte:head>
	<title>찾아오는 길 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<Stage {still} onfail={() => (failed = true)} />
<Still on={still} />
<Walk />
