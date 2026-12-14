<script lang="ts">
	import NewsPage from '#lib/dartwork/object-site/site/pages/NewsPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<NewsPage item={data.item} />
