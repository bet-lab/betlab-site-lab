<script lang="ts">
	// The title and description of an inner page. A description may be built from a title that marks
	// where it breaks ("|", Phrase.svelte); the marks are not part of its words.
	let { title, description }: { title: string; description: string } = $props();
</script>

<svelte:head>
	<title>{title} — dartwork</title>
	<meta name="description" content={description.replaceAll('|', ' ').replace(/ {2,}/g, ' ')} />
</svelte:head>
