<script lang="ts">
	// The head of one part of the wall: its number, its name on the felt, the five parts drawn small with
	// this one filled, and one paragraph under them.
	import { ZONES, nb, type ZoneId } from './copy.js';

	let { id, name, lead }: { id: ZoneId; name: string; lead?: string } = $props();
	const zone = $derived(ZONES.find((z) => z.id === id)!);
</script>

<header class="zone-head">
	<div>
		<span class="no">{zone.no}</span>
		<h2 id="{id}-head">{name}</h2>
	</div>
	<span class="zone-map" aria-hidden="true">
		{#each ZONES as z (z.id)}<i class:on={z.id === id}></i>{/each}
	</span>
	{#if lead}<p class="lead">{nb(lead)}</p>{/if}
</header>
