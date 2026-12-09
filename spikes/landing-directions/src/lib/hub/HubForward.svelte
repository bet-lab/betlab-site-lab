<script lang="ts">
	// A page that stands for the hub: the first screen (/) and a kind's root (/sites/). It opens the
	// project this browser was in last, else the first one, at its first page (home.ts), keeping the
	// query and the anchor. The query of the board that stood at / before the hub (?view=, ?open=,
	// the filters) meant other things, so it is dropped. The link is there for a browser without
	// scripts.
	import { onMount } from 'svelte';
	import { projects } from './projects.js';
	import { hubName } from './registry.js';
	import { firstBoardKeys, homePath, lastProject } from './home.js';

	let {
		base,
		legacyBoard = false
	}: {
		/** Path from this page to the site's root ('./', '../'). */
		base: string;
		/** Only the site root once hosted the board with the old query format. */
		legacyBoard?: boolean;
	} = $props();

	const first = projects[0];

	onMount(() => {
		const to = lastProject() ?? first;
		const sp = new URLSearchParams(location.search);
		const search = legacyBoard && firstBoardKeys.some((k) => sp.has(k)) ? '' : location.search;
		location.replace(`${base}${homePath(to)}/${search}${location.hash}`);
	});
</script>

<svelte:head>
	<title>{hubName}</title>
</svelte:head>

<p style="font: 14px/1.5 system-ui, sans-serif; margin: 24px;"><a href="{base}{homePath(first)}/">{first.name}</a></p>
