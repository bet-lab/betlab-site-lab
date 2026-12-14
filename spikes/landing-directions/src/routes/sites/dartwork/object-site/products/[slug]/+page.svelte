<script lang="ts">
	import ProductPage from '#lib/dartwork/object-site/site/pages/ProductPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ProductPage item={data.item} />
