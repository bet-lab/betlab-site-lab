<script lang="ts">
	// The small sign of a research area on this site: its frame of the film, as the head line's Research
	// panel shows it, cut to a small window (the page around it says the area's name, or the sign carries
	// it). Its size is the place's: the sign fills whatever box it is given. It loads with the page, not when it
	// comes near: see people-kit/photos.ts on the signs.
	import type { TopicId } from '#lib/site/topics.js';
	import { getSite, media } from '../context.js';
	import { sceneOf, still } from '../film/index.js';

	let { area }: { area: TopicId } = $props();

	const site = getSite();
	/** The still. A trial version (TRIALS) may have one of its own, and the page is written out without the query: a new
	 *  object once the browser has read it, so the picture is named again (the same words twice would not be). */
	const pic = $derived.by(() => {
		void site.search;
		return { src: media(still(sceneOf(area), 's')) };
	});
</script>

<span class="sign" data-area={area} aria-hidden="true"
	><img src={pic.src} alt="" decoding="async" /></span
>

<style>
	.sign {
		flex: none;
		display: block;
		overflow: hidden;
		border-radius: 2px;
		background: var(--film-2);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
