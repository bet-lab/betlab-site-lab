<script lang="ts">
	// The books the company writes, chapter by chapter, each on its own plate of glass.
	import { BOOKS, chaptersOf } from '../../io.js';
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Exhibit from '../Exhibit.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import { getSite } from '../nav.js';

	const site = getSite();
	const items = BOOKS.map((b) => ({
		slug: b.slug,
		href: site.to(`books/${b.slug}/`),
		meta: [b.updated, `${chaptersOf(b).length} chapters`],
		title: b.title,
		line: b.line
	}));
</script>

<Meta title="Books" description={`${PAGE.books.title} ${PAGE.books.lede}`} />

<PageHead title={PAGE.books.title} lede={PAGE.books.lede} />

<div class="list"><Exhibit set="books" {items} columns={2} /></div>

<ContactBlock />

<style>
	.list {
		padding: clamp(48px, 6vw, 88px) var(--gutter) clamp(48px, 6vw, 88px);
	}
</style>
