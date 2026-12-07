<script lang="ts">
	// One kind of work and its projects.
	import HubFrame from '#lib/hub/HubFrame.svelte';
	import KindList from '#lib/hub/KindList.svelte';
	import { kindById } from '#lib/hub/projects.js';

	const kind = kindById('sites')!;
</script>

<HubFrame base="../" title={kind.name} lead={kind.about} trail={[['제작 허브', '../']]}>
	<KindList {kind} href="./" />
</HubFrame>
