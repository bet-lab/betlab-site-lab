<script lang="ts">
	import Post from '#lib/e1-points-v2/pages/Post.svelte';
	import { postBySlug } from '#lib/site/copy.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const post = $derived(postBySlug(data.slug)!);
</script>

<Post {post} />
