<script lang="ts">
	import { directions } from '#lib/directions.js';
</script>

<svelte:head>
	<title>betlab · landing direction spike</title>
</svelte:head>

<main>
	<h1>betlab landing — four first-screen directions</h1>
	<p>Throwaway spike. Each page is one design direction, rendered in SvelteKit.</p>
	<ol>
		{#each directions as d (d.slug)}
			<li>
				<a href="./{d.slug}/"><b>{d.label}</b> {d.name} — {d.nameKo}</a>
				<small>primary reference: {d.primary}</small>
			</li>
		{/each}
	</ol>
</main>

<style>
	main {
		max-width: 720px;
		margin: 64px auto;
		padding: 0 16px;
		font: 16px/1.5 system-ui, sans-serif;
		color: #111;
	}
	li {
		margin: 12px 0;
	}
	small {
		display: block;
		color: #666;
	}
</style>
