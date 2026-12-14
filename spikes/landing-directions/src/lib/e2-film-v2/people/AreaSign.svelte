<script lang="ts">
	// The small sign of a research area on this site: its frame of the film, as the head line's Research
	// panel shows it, cut to a small window (the page around it says the area's name, or the sign carries
	// it). Its size is the place's: the sign fills whatever box it is given. Its address is made whole if the
	// language changes before it has come in (the page keeps it, and it loads only when it comes near).
	import { pinBeforeMoving } from '#lib/people-kit/photos.js';
	import type { TopicId } from '#lib/site/topics.js';
	import { media } from '../context.js';
	import { sceneOf, still } from '../film/index.js';

	let { area }: { area: TopicId } = $props();
	let img: HTMLImageElement | undefined = $state();
	pinBeforeMoving(() => img);
</script>

<span class="sign" data-area={area} aria-hidden="true"
	><img src={media(still(sceneOf(area), 's'))} alt="" loading="lazy" decoding="async" bind:this={img} /></span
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
