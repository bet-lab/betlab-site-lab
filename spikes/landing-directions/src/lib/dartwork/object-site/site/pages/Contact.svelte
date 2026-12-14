<script lang="ts">
	// How to write to the company.
	import { CLOSING, PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
</script>

<Meta title="Contact" description={PAGE.contact.lede} />

<PageHead
	title={CLOSING}
	lede={PAGE.contact.lede}
	plate="end"
	focus={{ x0: 0, x1: 0.8, y0: 0.3, y1: 0.95 }}
/>

<ContactBlock page />
