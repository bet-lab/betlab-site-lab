<script lang="ts">
	// Announcements and milestones: the newest few along the beam, newest on the left, over a list of
	// the rest.
	import { NEWS } from '../../io.js';
	import { PAGE } from '../copy.js';
	import ContactBlock from '../ContactBlock.svelte';
	import Meta from '../Meta.svelte';
	import PageHead from '../PageHead.svelte';
	import Rail from '../Rail.svelte';
	import Rows from '../Rows.svelte';
	import { getSite } from '../nav.js';

	const site = getSite();
	/** How many of the newest stand on the beam over the list of the rest. */
	const LATEST = 5;
	const latest = NEWS.slice(0, LATEST).map((n) => ({
		href: site.to(`news/${n.slug}/`),
		date: n.date,
		meta: [n.source],
		title: n.title,
		line: n.line
	}));
	const earlier = NEWS.slice(LATEST).map((n) => ({
		href: site.to(`news/${n.slug}/`),
		date: n.date,
		title: n.title,
		line: n.line,
		meta: [n.source]
	}));
</script>

<Meta title="News" description={`${PAGE.news.title} ${PAGE.news.lede}`} />

<PageHead title={PAGE.news.title} lede={PAGE.news.lede} />

<div class="list">
	<Rail items={latest} label="Latest news" />
	{#if earlier.length}
		<div class="earlier">
			<h2>Earlier</h2>
			<Rows rows={earlier} level={3} />
		</div>
	{/if}
</div>

<ContactBlock />

<style>
	.list {
		padding: clamp(64px, 8vw, 120px) var(--gutter);
	}
	.earlier {
		margin-top: clamp(72px, 8vw, 120px);
	}
	.earlier h2 {
		margin: 0 0 clamp(20px, 2.4vw, 32px);
		font-size: clamp(22px, 2vw, 28px);
		font-weight: 500;
		line-height: 1.2;
		letter-spacing: -0.015em;
	}
</style>
