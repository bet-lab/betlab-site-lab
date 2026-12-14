<script lang="ts">
	// Notes from the work, newest first, each on its own plate of glass.
	import { POSTS } from '../../io.js';
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Exhibit from '../Exhibit.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import { getSite } from '../nav.js';

	const site = getSite();
	const items = POSTS.map((p) => ({
		slug: p.slug,
		href: site.to(`blog/${p.slug}/`),
		meta: [p.date, p.author],
		title: p.title,
		line: p.line
	}));
</script>

<Meta title="Blog" description={`${PAGE.blog.title} ${PAGE.blog.lede}`} />

<PageHead title={PAGE.blog.title} lede={PAGE.blog.lede} />

<div class="list">
	<Exhibit set="blog" {items} />
</div>

<ContactBlock />

<style>
	.list {
		padding: clamp(48px, 6vw, 88px) var(--gutter) clamp(48px, 6vw, 88px);
	}
</style>
