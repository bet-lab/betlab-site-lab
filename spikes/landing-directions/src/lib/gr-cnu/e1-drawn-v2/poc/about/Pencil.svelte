<script lang="ts">
	// The hand's pencil line under a title: the lamp's orange on the dusk ground, its deeper orange on the paper.
	import './poc.css';

	let { deep = false }: { deep?: boolean } = $props();
</script>

<svg class="pa-pencil" class:deep viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
	<path d="M1 6.2 C 60 4.6, 120 5.8, 180 4.9 S 280 5.6, 319 4.4" pathLength="1" />
</svg>
