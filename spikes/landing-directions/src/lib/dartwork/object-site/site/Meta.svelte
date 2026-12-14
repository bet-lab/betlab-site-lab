<script lang="ts">
	// The title and description of an inner page.
	let { title, description }: { title: string; description: string } = $props();
</script>

<svelte:head>
	<title>{title} — dartwork</title>
	<meta name="description" content={description} />
</svelte:head>
