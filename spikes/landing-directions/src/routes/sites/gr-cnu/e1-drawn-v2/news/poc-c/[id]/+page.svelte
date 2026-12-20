<script lang="ts">
	// One notice, story or photo of the part, opened from a catalogue of like cards.
	import Detail from '#lib/gr-cnu/e1-drawn-v2/poc/news/c/Detail.svelte';
	import { byId } from '#lib/gr-cnu/e1-drawn-v2/poc/news/feed.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(byId(data.id)!);
</script>

<Detail {item} />
