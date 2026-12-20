<script lang="ts">
	// One notice, story or photo of the part, opened from a blog: one lead post, then the rest by month.
	import Article from '#lib/gr-cnu/e1-drawn-v2/poc/news/b/Article.svelte';
	import { byId } from '#lib/gr-cnu/e1-drawn-v2/poc/news/feed.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(byId(data.id)!);
</script>

<Article {item} />
