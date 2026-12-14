<script lang="ts">
	// The landing: the one stage along the beam. The head line and the foot around it come from the
	// frame.
	import Stage from '../../Stage.svelte';

	let stage = $state<ReturnType<typeof Stage>>();

	// In-page links move the camera along the wall when the stage is pinned.
	function follow(event: MouseEvent) {
		if (event.defaultPrevented || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const link = (event.target as HTMLElement).closest?.('a[href^="#"]');
		const id = link?.getAttribute('href')?.slice(1);
		if (id && stage?.travel(id)) event.preventDefault();
	}
</script>

<svelte:head>
	<title>dartwork — From an open question to a running system</title>
	<meta
		name="description"
		content="Your problem, turned into results that work in the field. From research to software, in the form you need."
	/>
</svelte:head>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div id="top" data-glide onclick={follow}>
	<Stage bind:this={stage} />
</div>
