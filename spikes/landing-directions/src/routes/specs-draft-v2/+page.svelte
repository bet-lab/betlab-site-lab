<script lang="ts">
	// Moved to the board's 스펙 tab: this address forwards there.
	import { onMount } from 'svelte';
	import { boardTab } from '#lib/board-v6/forward.js';

	let href = $state('../board-v6/?v=specs');
	onMount(() => {
		href = boardTab('specs', location.search);
		location.replace(href);
	});
</script>

<svelte:head>
	<title>betlab 보드 · 시안 스펙</title>
</svelte:head>

<p style="font: 14px/1.5 system-ui, sans-serif; margin: 24px;"><a href={href}>보드의 스펙 탭</a></p>
