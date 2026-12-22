<script lang="ts">
	// 사업단 소개 told by one building of the landing's neighbourhood, from one place in the street, three times:
	// old, with a sheet of tracing paper over its front on which it is already mended (what the programme is and
	// aims at); half stripped and half built, its parts traced in chalk down to the people who teach them; and
	// done, with one who drew it looking up at it (the person it raises). Between them, the hill the building
	// stands on under as much paper as the share of its homes that are old (why it was set up), and the building
	// on a desk, on a scaffold and on a board (the three kinds of education it aims at).
	import { ABOUT } from '#lib/gr-cnu/e1-drawn-v2/about/facts.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Opening from '#lib/gr-cnu/e1-drawn-v2/poc/about-j/Opening.svelte';
	import Why from '#lib/gr-cnu/e1-drawn-v2/poc/about-j/Why.svelte';
	import Teach from '#lib/gr-cnu/e1-drawn-v2/poc/about-j/Teach.svelte';
	import Faculty from '#lib/gr-cnu/e1-drawn-v2/poc/about-j/Faculty.svelte';
	import Person from '#lib/gr-cnu/e1-drawn-v2/poc/about-j/Person.svelte';
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT.lead} />
</svelte:head>

<Opening />
<Why />
<Teach />
<Faculty />
<Person />
