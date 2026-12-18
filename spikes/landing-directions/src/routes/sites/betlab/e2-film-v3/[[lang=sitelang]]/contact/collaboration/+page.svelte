<script lang="ts">
	import Contact from '#lib/e2-film-v3/pages/Contact.svelte';
	import { ways } from '#lib/site/copy.js';

	const way = ways.find((w) => w.id === 'collaboration')!;
</script>

<Contact {way} />
