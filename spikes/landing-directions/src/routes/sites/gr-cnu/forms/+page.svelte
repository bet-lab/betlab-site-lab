<script lang="ts">
	// One old building in plaster, and the problems it holds: the model becomes, in turn, the form of
	// each problem — heat leaking, a room uneven, equipment worn, sun and ground unused, the alley hot —
	// and the five forms stand in a row under the line that says who the programme raises.
	// See notes/gr-cnu/forms.md.
	import type { Attachment } from 'svelte/attachments';
	import '#lib/gr-cnu/forms/forms.css';
	import Footer from '#lib/gr-cnu/forms/Footer.svelte';
	import Header from '#lib/gr-cnu/forms/Header.svelte';
	import News from '#lib/gr-cnu/forms/News.svelte';
	import Plain from '#lib/gr-cnu/forms/Plain.svelte';
	import Program from '#lib/gr-cnu/forms/Program.svelte';
	import Stage from '#lib/gr-cnu/forms/Stage.svelte';
	import { SITE } from '#lib/gr-cnu/forms/copy.js';

	let reduced = $state(false);
	let undrawable = $state(false);

	const page: Attachment<HTMLElement> = () => {
		// The page is Korean; the shared hook does not list this study yet (see the notes)
		const root = document.documentElement;
		const was = root.lang;
		root.lang = 'ko';
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		const on = () => (reduced = mq.matches);
		on();
		mq.addEventListener('change', on);
		return () => {
			mq.removeEventListener('change', on);
			root.lang = was;
			root.style.removeProperty('--fm-ground');
			root.style.removeProperty('--fm-ink');
		};
	};

	// Without the stage the header sits on the plaster
	$effect(() => {
		if (!(reduced || undrawable)) return;
		const root = document.documentElement;
		root.style.setProperty('--fm-ground', '#ebe7e1');
		root.style.setProperty('--fm-ink', '#23211f');
	});
</script>

<svelte:head>
	<title>{SITE.title}</title>
	<meta name="description" content={SITE.description} />
	<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin="anonymous" />
	<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/fonts-archive/Paperlogy/Paperlogy.css" />
</svelte:head>

<div class="fm" id="top" lang="ko" {@attach page}>
	<Header />
	<main>
		{#if reduced || undrawable}
			<Plain />
		{:else}
			<Stage onfail={() => (undrawable = true)} />
		{/if}
		<Program />
		<News />
	</main>
	<Footer />
</div>
