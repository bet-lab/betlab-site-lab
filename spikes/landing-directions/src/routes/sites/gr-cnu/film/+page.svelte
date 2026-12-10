<script lang="ts">
	// One film of a building being repaired, and the site told in its order. See notes/gr-cnu/film.md.
	import 'wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.css';
	import '#lib/gr-cnu/film/film.css';
	import Bulletin from '#lib/gr-cnu/film/Bulletin.svelte';
	import Closing from '#lib/gr-cnu/film/Closing.svelte';
	import Course from '#lib/gr-cnu/film/Course.svelte';
	import Feed from '#lib/gr-cnu/film/Feed.svelte';
	import Film from '#lib/gr-cnu/film/Film.svelte';
	import Header from '#lib/gr-cnu/film/Header.svelte';
	import Strip from '#lib/gr-cnu/film/Strip.svelte';
	import { SITE } from '#lib/gr-cnu/film/copy.js';
	import { watch } from '#lib/gr-cnu/film/view.svelte.js';

	$effect(() => watch());
</script>

<svelte:head>
	<title>{SITE.title}</title>
	<meta name="description" content={SITE.description} />
</svelte:head>

<div class="gf">
	<Header />
	<main>
		<Film />
		<Course />
		<Strip />
		<Bulletin />
		<Feed />
		<Closing />
	</main>
</div>
