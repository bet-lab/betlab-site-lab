<script lang="ts">
	import BookPage from '#lib/dartwork/object-site/site/pages/BookPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<BookPage item={data.item} />
