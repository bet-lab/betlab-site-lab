<script lang="ts">
	// A page that stands for the board: the hub's first screen (/) and a kind's root (/sites/). It
	// opens the board this browser opened last, else the first project's, keeping the query and the
	// anchor. The query of the board that stood at / before the hub (?view=, ?open=, the filters)
	// meant other things, so it is dropped. The link is there for a browser without scripts.
	import { onMount } from 'svelte';
	import { boards, firstBoardKeys, lastBoard } from './boards.js';

	let {
		base
	}: {
		/** Path from this page to the site's root ('./', '../'). */
		base: string;
	} = $props();

	const first = boards[0];

	onMount(() => {
		const to = lastBoard() ?? first;
		const sp = new URLSearchParams(location.search);
		const search = firstBoardKeys.some((k) => sp.has(k)) ? '' : location.search;
		location.replace(`${base}${to.path}/${search}${location.hash}`);
	});
</script>

<svelte:head>
	<title>{first.name} 보드</title>
</svelte:head>

<p style="font: 14px/1.5 system-ui, sans-serif; margin: 24px;"><a href="{base}{first.path}/">{first.name} 보드</a></p>
