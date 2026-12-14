<script lang="ts">
	// The software the company builds: libraries and tools, each on its own plate of glass with a line
	// on what it is.
	import { PRODUCTS } from '../../io.js';
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Exhibit from '../Exhibit.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import { getSite } from '../nav.js';

	const site = getSite();
	const items = PRODUCTS.map((p) => ({
		slug: p.slug,
		href: site.to(`products/${p.slug}/`),
		meta: [p.kind, p.license],
		title: p.name,
		line: p.line
	}));
</script>

<Meta title="Products" description={`${PAGE.products.title} ${PAGE.products.lede}`} />

<PageHead title={PAGE.products.title} lede={PAGE.products.lede} />

<div class="list"><Exhibit set="products" {items} columns={2} /></div>

<ContactBlock />

<style>
	.list {
		padding: clamp(56px, 7vw, 104px) var(--gutter) clamp(48px, 6vw, 88px);
	}
</style>
