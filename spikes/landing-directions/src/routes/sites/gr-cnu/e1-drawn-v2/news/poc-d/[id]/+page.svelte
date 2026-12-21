<script lang="ts">
	// One notice, story or photo of the part, opened from the blog that can also be seen as an album.
	import Article from '#lib/gr-cnu/e1-drawn-v2/poc/news/b/Article.svelte';
	import { byId } from '#lib/gr-cnu/e1-drawn-v2/poc/news/feed.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(byId(data.id)!);
</script>

<Article {item} way="d" />
