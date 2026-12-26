<script lang="ts">
	// A few sentences a visitor says of themselves, with blanks to fill (./Blank.svelte), and right under them what it comes to.
	// Whatever follows from that follows under it. Without a script nothing is asked, and where that is all there is, nothing
	// stands here.
	import type { Snippet } from 'svelte';
	import Phrases from '../Phrases.svelte';

	type Props = { id: string; title: string; ask: Snippet; /** a sentence each */ says: readonly (readonly string[])[]; /** it is only a word of help so far */ soft?: boolean; /** there is something to read without a script too */ plain?: boolean; children: Snippet };
	let { id, title, ask, says, soft = false, plain = false, children }: Props = $props();
</script>

<section class="ask" class:plain aria-labelledby={id}>
	<h2 {id}>{title}</h2>
	<form autocomplete="off" onsubmit={(e) => e.preventDefault()}>{@render ask()}</form>
	<p class:soft role="status">{#each says as s, i (i)}{i ? ' ' : ''}<span><Phrases of={s} /></span>{/each}</p>
	{@render children()}
</section>

<style>
	.ask {
		padding: clamp(56px, 6.5vw, 96px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) 0;
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
		scroll-margin-top: calc(var(--head-h) - 24px);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	form,
	p {
		font-size: clamp(18px, calc(14px + 0.56vw), 22px);
		letter-spacing: -0.014em;
	}
	form {
		margin-top: clamp(12px, 1.3vw, 18px);
		line-height: 1.8;
	}
	p {
		margin-top: 10px;
		font-weight: var(--fw-item);
		line-height: 1.5;
	}
	.soft {
		margin-top: 12px;
		font-size: var(--fs-body);
		font-weight: var(--fw-body);
		letter-spacing: 0;
		line-height: 1.7;
		color: var(--paper-ink-2);
	}
	@media (max-width: 720px) {
		p:not(.soft) > span {
			display: block;
		}
	}
	@media (scripting: none) {
		.ask:not(.plain),
		form {
			display: none;
		}
	}
</style>
