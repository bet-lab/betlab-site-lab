<script lang="ts">
	// A kind's projects, one card each.
	import ProjectEntry from './ProjectEntry.svelte';
	import type { HubKind } from './projects.js';

	let {
		kind,
		href
	}: {
		kind: HubKind;
		/** Path from the current page to the kind's root, ending in '/'. */
		href: string;
	} = $props();
</script>

<ul class="grid gap-3" data-hub-kind={kind.id}>
	{#each kind.projects as project (project.id)}
		<li class="grid"><ProjectEntry {project} href="{href}{project.id}/" /></li>
	{/each}
</ul>
