<script lang="ts">
	// 그린리모델링이란?: one old building of the landing's neighbourhood, from its wall to the whole of it to the hillside round it
	// (what the work is and which buildings it is for), then what the works are, in two paragraphs on the same paper, and the
	// ground floor with its lamps on, from where the page leads on to the course and the activity.
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Body from '#lib/gr-cnu/e1-drawn-v2/gr/Body.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/gr/Stage.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/gr/Still.svelte';
	import { OPEN } from '#lib/gr-cnu/e1-drawn-v2/gr/copy.js';

	/** The stage's pictures did not come. */
	let failed = $state(false);
	const still = $derived(view.reduced || failed);

	$effect(() => watch());
</script>

<svelte:head>
	<title>그린리모델링이란? — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<Stage {still} onfail={() => (failed = true)} />
<Still on={still} />
<Body />
