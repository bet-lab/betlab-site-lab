<script lang="ts">
	// 함께하는 기관: one building on the day it is being mended, with four kinds of partners at work before it. The camera
	// goes up to each (what they do, and how the students meet them) and back, into the evening after the work. On the paper
	// after that the partners themselves, by name.
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import type { Cam } from '#lib/gr-cnu/e1-drawn-v2/walk/cam.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Meet from '#lib/gr-cnu/e1-drawn-v2/partners/Meet.svelte';
	import Names from '#lib/gr-cnu/e1-drawn-v2/partners/Names.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/partners/Stage.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/partners/Still.svelte';
	import { OPEN } from '#lib/gr-cnu/e1-drawn-v2/partners/copy.js';
	import { NAMED } from '#lib/gr-cnu/e1-drawn-v2/partners/names.js';
	import type { Cut } from '#lib/gr-cnu/e1-drawn-v2/partners/pictures.js';

	/** The stage's pictures did not come. */
	let failed = $state(false);
	const still = $derived(view.reduced || failed);
	/** The stage's last view, for the page to scroll on from. */
	let end = $state.raw<{ cam: Cam; cut: Cut }>();

	$effect(() => watch());
</script>

<svelte:head>
	<title>함께하는 기관 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<Stage {still} onfail={() => (failed = true)} onend={(e) => (end = e)} />
<Still on={still} />
<Meet end={still ? undefined : end} />
{#if NAMED.length}<Names />{/if}
