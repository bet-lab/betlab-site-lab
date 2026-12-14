<script lang="ts">
	import Field from '#lib/dartwork/object-site/site/pages/Field.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Field field={data.field} />
