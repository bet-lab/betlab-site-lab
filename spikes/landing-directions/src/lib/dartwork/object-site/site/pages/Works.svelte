<script lang="ts">
	// The company's works: papers (and projects, when there are any), newest first, as a gallery of
	// their glass.
	import { WORKS } from '../../io.js';
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Exhibit from '../Exhibit.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import Section from '../Section.svelte';
	import { getSite } from '../nav.js';

	const site = getSite();
	const items = WORKS.map((w) => ({
		slug: w.slug,
		href: site.to(`works/${w.slug}/`),
		meta: [w.date, w.venue],
		title: w.title,
		line: w.line
	}));
</script>

<Meta title="Works" description={`${PAGE.works.title} ${PAGE.works.lede}`} />

<PageHead title={PAGE.works.title} lede={PAGE.works.lede} />

<Section id="papers" title="Papers" stacked>
	<Exhibit set="works" {items} />
</Section>

<div class="end"></div>

<ContactBlock />

<style>
	.end {
		height: clamp(48px, 6vw, 88px);
	}
</style>
