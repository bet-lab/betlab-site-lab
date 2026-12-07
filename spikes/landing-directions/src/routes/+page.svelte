<script lang="ts">
	// The hub's first screen: every kind of work (/<kind>/) and its projects (/<kind>/<project>/).
	// The first board stood here before the hub; an address with that board's query (?view=, ?open=,
	// the filters) goes to the project's board. That board is gone and its query meant other things,
	// so the query is dropped (the anchor is kept).
	import { onMount } from 'svelte';
	import HubFrame from '#lib/hub/HubFrame.svelte';
	import KindList from '#lib/hub/KindList.svelte';
	import { rootBoard } from '#lib/hub/moved.js';
	import { kinds } from '#lib/hub/projects.js';

	/** The query keys of the first board. */
	const firstBoardKeys = ['view', 'open', 'q', 'b', 'like', 'role', 'device', 'topic', 'round'];

	onMount(() => {
		const sp = new URLSearchParams(location.search);
		if (firstBoardKeys.some((k) => sp.has(k))) location.replace(`${rootBoard}/${location.hash}`);
	});
</script>

<HubFrame base="./" title="제작 허브">
	{#each kinds as kind (kind.id)}
		<section aria-labelledby="kind-{kind.id}" class="grid gap-2">
			<h2 id="kind-{kind.id}" class="flex items-baseline gap-2 text-xs text-muted-foreground">
				<a href="{kind.id}/" class="font-semibold text-foreground underline-offset-4 hover:underline">{kind.name}</a>{kind.about}
			</h2>
			<KindList {kind} href="{kind.id}/" />
		</section>
	{/each}
</HubFrame>
