<script lang="ts">
	import PostPage from '#lib/dartwork/object-site/site/pages/PostPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PostPage item={data.item} />
