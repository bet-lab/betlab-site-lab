<script lang="ts">
	// A project's root is its board: go there, keeping the query and the anchor. The link is there
	// for a browser without scripts.
	import { onMount } from 'svelte';

	onMount(() => location.replace(`board/${location.search}${location.hash}`));
</script>

<svelte:head>
	<title>dartwork 보드 · 웹페이지 제작 허브</title>
</svelte:head>

<p style="font: 14px/1.5 system-ui, sans-serif; margin: 24px;"><a href="board/">dartwork 보드</a></p>
