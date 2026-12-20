<script lang="ts">
	// One notice, story or photo of the part, opened from a feed of squares.
	import Post from '#lib/gr-cnu/e1-drawn-v2/poc/news/a/Post.svelte';
	import { byId } from '#lib/gr-cnu/e1-drawn-v2/poc/news/feed.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(byId(data.id)!);
</script>

<Post {item} />
