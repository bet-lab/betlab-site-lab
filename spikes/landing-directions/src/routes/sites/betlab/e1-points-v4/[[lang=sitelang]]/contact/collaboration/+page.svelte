<script lang="ts">
	import Contact from '#lib/e1-points-v4/pages/Contact.svelte';
	import { ways } from '#lib/site/copy.js';

	const way = ways.find((w) => w.id === 'collaboration')!;
</script>

<Contact {way} />
