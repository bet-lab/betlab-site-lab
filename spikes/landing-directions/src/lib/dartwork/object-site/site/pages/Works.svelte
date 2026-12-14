<script lang="ts">
	// The open-source tools.
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import WorksList from '../WorksList.svelte';
</script>

<Meta title="Works" description={PAGE.works.lede} />

<PageHead
	title={PAGE.works.title}
	lede={PAGE.works.lede}
	plate="hero"
	focus={{ x0: 0.25, x1: 1, y0: 0.3, y1: 0.95 }}
/>

<div class="list">
	<WorksList />
</div>

<ContactBlock />

<style>
	.list {
		padding: clamp(56px, 7vw, 104px) var(--gutter) clamp(48px, 6vw, 88px);
	}
</style>
