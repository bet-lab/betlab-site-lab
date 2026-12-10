<script lang="ts">
	// The landing page of the green remodelling programme at Chonnam National University, made as a
	// field magazine: the photographs of its classes and site visits, cut into squares, build one
	// building; the scroll takes it apart and sets the pieces down as the news and the activity
	// records; at the end it stands again, mended. See notes/gr-cnu/magazine.md.
	import '@fontsource-variable/noto-serif-kr/wght.css';
	import '@fontsource-variable/noto-sans-kr/wght.css';
	import '#lib/gr-cnu/magazine/page.css';
	import type { Attachment } from 'svelte/attachments';
	import Header from '#lib/gr-cnu/magazine/Header.svelte';
	import Cover from '#lib/gr-cnu/magazine/Cover.svelte';
	import News from '#lib/gr-cnu/magazine/News.svelte';
	import Feed from '#lib/gr-cnu/magazine/Feed.svelte';
	import Feature from '#lib/gr-cnu/magazine/Feature.svelte';
	import Notices from '#lib/gr-cnu/magazine/Notices.svelte';
	import Closing from '#lib/gr-cnu/magazine/Closing.svelte';
	import { AFFILIATION, DESCRIPTION, NAME } from '#lib/gr-cnu/magazine/copy.js';
	import { fly } from '#lib/gr-cnu/magazine/flight.js';

	const page: Attachment<HTMLElement> = (root) => fly(root);
</script>

<svelte:head>
	<title>{NAME} — {AFFILIATION}</title>
	<meta name="description" content={DESCRIPTION} />
</svelte:head>

<div class="mz" id="top" {@attach page}>
	<Header />
	<main>
		<Cover />
		<div class="sheet">
			<News />
			<Feed />
			<Feature />
			<Notices />
			<Closing />
		</div>
	</main>
	<div class="mz-flyers" data-flyers aria-hidden="true"></div>
</div>

<style>
	:global(html) {
		background: #ffffff;
	}

	:global(body) {
		margin: 0;
	}

	/* Everything after the cover is one sheet of the same paper: it slides up over the loose
	   pieces the cover leaves hanging on the screen. */
	.sheet {
		position: relative;
		z-index: 3;
		background: var(--paper);
	}
</style>
