<script lang="ts">
	// People, as the lab's building in section: one room to each member, all of one size. A room is a
	// link to its person's page, and pressing it takes the eye into that room (camera.ts).
	import { afterNavigate, onNavigate } from '$app/navigation';
	import type { Attachment } from 'svelte/attachments';
	import { getSite } from '../context.js';
	import { arrive, leave, takeReturning, watchInput, where } from './camera.js';
	import { say } from './copy.js';
	import Building from './Building.svelte';
	import './camera.css';

	const site = getSite();
	const lang = $derived(site.lang);

	// coming back from a person's page, their room takes the travelling names and the drawing is
	// already standing; arriving from anywhere else, the building is drawn and its rooms light up
	const back = takeReturning();
	let figure: HTMLElement | undefined;
	const hold: Attachment<HTMLElement> = (el) => {
		figure = el;
		return () => (figure = undefined);
	};

	onNavigate(leave);
	afterNavigate((nav) => {
		if (back && where(nav.from?.url.pathname)?.kind === 'person')
			arrive(figure?.querySelector<HTMLElement>(`[data-pc-room="${back}"]`) ?? null, nav.type === 'popstate');
	});
	$effect(watchInput);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">People</h1>
	<p class="lead">{say.lead[lang]}</p>
</section>

<div {@attach hold}>
	<Building intro={!back} carry={back} />
</div>

<style>
	.opening {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px 40px;
		padding-top: calc(var(--head) + clamp(36px, 5.5vw, 72px));
		padding-bottom: 0;
	}
	.opening .lead {
		margin-top: 0;
		max-width: none;
		white-space: nowrap;
	}
	/* the sky of the drawing starts under the words */
	div {
		margin-top: clamp(-96px, -5vw, -24px);
	}
	@media (max-width: 640px) {
		.opening .lead {
			white-space: normal;
		}
		div {
			margin-top: 8px;
		}
	}
</style>
