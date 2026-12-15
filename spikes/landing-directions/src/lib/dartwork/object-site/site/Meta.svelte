<script lang="ts">
	// The title and description of an inner page. A description may be built from a title that marks
	// where it breaks ("|", Phrase.svelte); the marks are not part of its words.
	let { title, description }: { title: string; description: string } = $props();

	const full = $derived(`${title} — Dartwork`);
	const words = $derived(description.replaceAll('|', ' ').replace(/ {2,}/g, ' '));
</script>

<!-- The card a link to the page makes in a message or a post takes the same title and words; its
     picture and the site's name come from the frame (Shell.svelte). -->
<svelte:head>
	<title>{full}</title>
	<meta name="description" content={words} />
	<meta property="og:title" content={full} />
	<meta property="og:description" content={words} />
	<meta name="twitter:title" content={full} />
	<meta name="twitter:description" content={words} />
</svelte:head>
