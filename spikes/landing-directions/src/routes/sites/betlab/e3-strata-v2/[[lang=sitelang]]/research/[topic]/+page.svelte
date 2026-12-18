<script lang="ts">
	import Topic from '#lib/e3-strata-v2/pages/Topic.svelte';
	import { topicBySlug } from '#lib/site/topics.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const topic = $derived(topicBySlug(data.slug)!);
</script>

<!-- A new area is a new page: its card row starts from the first card again. -->
{#key topic.id}
	<Topic {topic} />
{/key}
