<script lang="ts">
	import Person from '#lib/e3-strata/pages/Person.svelte';
	import { personBySlug } from '#lib/site/people.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const person = $derived(personBySlug(data.slug)!);
</script>

{#key person.slug}
	<Person {person} />
{/key}
