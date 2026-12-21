<script lang="ts">
	// One post of the part, to be read.
	import Article from '#lib/gr-cnu/e1-drawn-v2/news/Article.svelte';
	import { byId } from '#lib/gr-cnu/e1-drawn-v2/news/feed.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(byId(data.id)!);
</script>

<Article {item} />
