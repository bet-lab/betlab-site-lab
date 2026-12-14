<script lang="ts">
	// A field's own page: its piece of glass, what it takes on and what a client receives, the three
	// steps the work goes through, and the other four fields.
	import { FIELDS, type Field } from '../../content.js';
	import ContactBlock from '../ContactBlock.svelte';
	import FieldBody from '../FieldBody.svelte';
	import FieldList from '../FieldList.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import Section from '../Section.svelte';
	import Steps from '../Steps.svelte';
	import { getSite } from '../nav.js';

	let { field }: { field: Field } = $props();

	const site = getSite();
	const others = $derived(FIELDS.filter((f) => f.slug !== field.slug));
</script>

<Meta title={field.name} description={field.line} />

<PageHead
	title={field.name}
	field
	lede={field.line}
	crumb={{ label: site.spec.fieldsHome.label, href: site.fieldsHref }}
	plate={field.plate}
/>

<div class="body">
	<FieldBody {field} />
</div>

<Section title="How the work runs" lede="The same three steps carry a problem in every field.">
	<Steps />
</Section>

<Section title="Other fields" stacked>
	<FieldList fields={others} layout="row" level={3} />
</Section>

<div class="end"></div>

<ContactBlock />

<style>
	.body {
		padding: clamp(56px, 7vw, 104px) var(--gutter) 0;
	}
	.end {
		height: clamp(48px, 6vw, 88px);
	}
</style>
