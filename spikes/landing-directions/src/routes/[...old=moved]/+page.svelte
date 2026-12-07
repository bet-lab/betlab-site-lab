<script lang="ts">
	// A moved address: go to the new one at once, with the query and the anchor (a board tab's old
	// page turns its query into the tab's; a removed page's query is dropped, its anchor kept). The link is there for
	// a browser without scripts.
	import { onMount } from 'svelte';
	import { boardTab } from '#lib/board-v6/forward.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// From /<old>/ back to the site's root: one step per part of the old path.
	const up = $derived('../'.repeat(data.move.from.split('/').length));
	const target = $derived(`${up}${data.move.to}/`);
	let href = $derived(data.move.tab ? `${target}${boardTab(data.move.tab, '')}` : target);

	onMount(() => {
		const { tab, dropQuery } = data.move;
		if (tab) href = `${target}${boardTab(tab, location.search)}${location.hash}`;
		else href = `${target}${dropQuery ? '' : location.search}${location.hash}`;
		location.replace(href);
	});
</script>

<svelte:head>
	<title>옮긴 주소</title>
</svelte:head>

<p style="font: 14px/1.5 system-ui, sans-serif; margin: 24px;"><a {href}>새 주소로 가기</a></p>
