<script lang="ts">
	// The small sign of a research area on this site: its photographed scene, as the area's cards show it, cut to
	// a small window about the scene's own focus (the page around it says the area's name, or the sign carries it).
	// Its size is the place's: the sign fills whatever box it is given. It loads with the page, not when it comes
	// near: see people-kit/photos.ts on the signs.
	import type { TopicId } from '#lib/site/topics.js';
	import { focus, media, sceneOf } from '../scenes.js';

	let { area }: { area: TopicId } = $props();
	const scene = $derived(sceneOf[area]);
	const [fx, fy] = $derived(focus[scene].L);
</script>

<span class="sign" data-area={area} aria-hidden="true"
	><img
		src={media(`${scene}-photo-800.webp`)}
		alt=""
		decoding="async"
		style:object-position="{fx * 100}% {fy * 100}%"
	/></span
>

<style>
	.sign {
		flex: none;
		display: block;
		overflow: hidden;
		border-radius: 2px;
		background: var(--sky);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
