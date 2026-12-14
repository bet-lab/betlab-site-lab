<script lang="ts">
	// The five fields at a glance, each a way to its own page.
	import { PAGE } from '../copy.js';
	import FieldList from '../FieldList.svelte';
	import PageHead from '../PageHead.svelte';
	import ContactBlock from '../ContactBlock.svelte';
	import Meta from '../Meta.svelte';
</script>

<Meta title="Fields" description={PAGE.fields.lede} />

<PageHead title={PAGE.fields.title} lede={PAGE.fields.lede} strip />

<div class="list">
	<FieldList />
</div>

<ContactBlock />

<style>
	.list {
		padding: clamp(72px, 9vw, 128px) var(--gutter) clamp(48px, 6vw, 88px);
	}
</style>
