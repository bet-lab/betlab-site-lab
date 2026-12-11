<script lang="ts">
	import Profile from '#lib/e1-points-v2/people-i/Profile.svelte';
	import { personBySlug } from '#lib/site/people.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const person = $derived(personBySlug(data.slug)!);
</script>

<!-- Another member is another page: it is made anew. -->
{#key person.slug}
	<Profile {person} />
{/key}
