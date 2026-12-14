<script lang="ts">
	// The lab's mail link with the address out of the prerendered page. Before the page runs, the
	// link has no target and the @ between the two halves is drawn by the style sheet, not written:
	// a harvester that reads the HTML, with or without its tags, finds two pieces and no address,
	// and a reader sees the address as it is. Once the page runs, the @ is text and the link opens a
	// message (with the subject, when one is given). With `label`, the link reads that instead. With
	// `before` (a place on the page, `#id`), the link goes there until the page runs — where the page
	// shows the address — so that a link drawn as a button is not a dead one.
	import { onMount } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { mailHost, mailUser } from './mail.js';

	let {
		subject,
		label,
		before,
		...rest
	}: { subject?: string; label?: string; before?: `#${string}` } & Omit<HTMLAnchorAttributes, 'href' | 'children'> =
		$props();

	let live = $state(false);
	onMount(() => {
		live = true;
	});

	const href = $derived(
		live ? `mailto:${mailUser()}@${mailHost()}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}` : before
	);
</script>

<!-- once live, the address is one piece of text, so the underline runs through it unbroken -->
<a {...rest} {href}
	>{#if label}{label}{:else if live}{`${mailUser()}@${mailHost()}`}{:else}{mailUser()}<span class="at"></span>{mailHost()}{/if}</a
>

<style>
	.at::before {
		content: '@';
	}
</style>
