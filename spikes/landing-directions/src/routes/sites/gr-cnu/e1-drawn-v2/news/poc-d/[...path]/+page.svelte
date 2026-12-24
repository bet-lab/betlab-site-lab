<script lang="ts">
	// 소식 with its pictures made again: the lists, the albums and the posts, all under this one address.
	import Article from '#lib/gr-cnu/e1-drawn-v2/news/Article.svelte';
	import Index from '#lib/gr-cnu/e1-drawn-v2/news/Index.svelte';
	import { byId } from '#lib/gr-cnu/e1-drawn-v2/news/feed.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(data.id ? byId(data.id, true) : undefined);
</script>

{#key data.path}
	{#if item}<Article {item} poc />{:else}<Index on={data.on} view={data.view} poc />{/if}
{/key}
