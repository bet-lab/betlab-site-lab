<script lang="ts">
	import WorkPage from '#lib/dartwork/object-site/site/pages/WorkPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<WorkPage item={data.item} />
