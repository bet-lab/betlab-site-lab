<script lang="ts">
	// What stays while the reader goes from the list to a profile and back, or from one profile to the
	// next: the band of dots (it slides from the row to the head of the profile instead of starting
	// over), and the moves between the pages.
	//
	// The site's frame (Shell) already turns every change of page into a short cross-fade when the
	// browser can. These pages add what travels in it: the name that was pressed grows into the title
	// of the profile (and goes back into its row on the way back, with the list where it was left), the
	// role goes with it, and from one profile to the next the name and the role turn like a page.
	import type { Snippet } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import './people-b.css';
	import Field from './Field.svelte';
	import { Band, indexOf, moves, pageOf, setBand } from './state.svelte.js';

	let { children }: { children: Snippet } = $props();

	const band = new Band();
	setBand(band);

	// Each move sets what travels in it before the browser takes its picture of the page that leaves,
	// and leaves it so until the next move: the names only matter while a transition runs.
	onNavigate((navigation) => {
		const from = pageOf(navigation.from?.url.pathname);
		const to = pageOf(navigation.to?.url.pathname);
		const root = document.documentElement;
		if (from.kind === 'list') moves.listY = scrollY;
		// between the list and a profile, that person's name and role in the list are the ones that travel
		moves.travel =
			from.kind === 'list' && to.kind === 'profile' ? to.slug : from.kind === 'profile' && to.kind === 'list' ? from.slug : null;
		// from one profile to another, the name and the role turn like a page, forward or back
		if (from.kind === 'profile' && to.kind === 'profile' && from.slug !== to.slug)
			root.dataset.pbTurn = indexOf(to.slug) > indexOf(from.slug) ? 'next' : 'prev';
		else delete root.dataset.pbTurn;
	});
	$effect(() => {
		const key = () => (moves.byKey = true);
		const pointer = () => (moves.byKey = false);
		addEventListener('keydown', key, true);
		addEventListener('pointerdown', pointer, true);
		return () => {
			removeEventListener('keydown', key, true);
			removeEventListener('pointerdown', pointer, true);
		};
	});
	$effect(() => () => {
		delete document.documentElement.dataset.pbTurn;
		moves.travel = null;
	});
</script>

<div class="pb">
	<Field {band} />
	<div class="page">
		{@render children()}
	</div>
</div>

<style>
	.pb {
		position: relative;
		isolation: isolate;
	}
	.page {
		position: relative;
		z-index: 1;
	}
</style>
