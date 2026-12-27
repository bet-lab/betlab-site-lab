<script lang="ts">
	// ?ai=d told by the scroll (scenes/ai-tape.ts): what is written over the street, one sentence at a time, each there or not
	// there and coming or going in a moment of its own. Where the frame cannot be drawn its still stands there, and by it one
	// sentence says what it is.
	import { untrack } from 'svelte';
	import { getSite } from '../context.js';
	import { tapeHeard, tapeSays, tapeStill, watchTape, type Stage } from './scenes/ai-tape.js';

	let {
		stage,
		fade = 1,
		upright = false
	}: {
		stage: Stage;
		/** How far the frame's words have come. */
		fade?: number;
		/** The frame stands over its words. */
		upright?: boolean;
	} = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	let root: HTMLElement;
	let says = $state(0);
	let stands = $state(false);

	$effect(() => {
		// (from here on this stands for what the first paint was told, tapeEarly)
		root.parentElement!.querySelector('.pic')?.removeAttribute('data-tape');
	});
	$effect(() => {
		if (stage !== 'live') return;
		return watchTape((i) => untrack(() => (says = i)));
	});
	$effect(() => {
		if (stage !== 'still') return;
		// the picture that stands: the one of the two the window shows
		void upright;
		const img = [...root.closest('.scene')!.querySelectorAll<HTMLImageElement>('.frame > img')].find((i) => i.offsetWidth);
		if (!img) return;
		const come = () => (stands = img.naturalWidth > 0);
		if (img.complete) come();
		img.addEventListener('load', come);
		return () => img.removeEventListener('load', come);
	});
</script>

{#snippet parts(text: string)}
	{#each text.split('|') as part, i (i)}{i ? ' ' : ''}<span class="part">{part}</span>{/each}
{/snippet}

<div bind:this={root} class="tape" class:upright class:ko={lang === 'ko'} style:opacity={fade < 1 ? fade.toFixed(3) : undefined}>
	<p class="heard">{tapeHeard[lang]}</p>
	{#if stage === 'live'}
		{#each tapeSays as { line, under }, i (i)}
			<div class="says" class:on={says === i} aria-hidden="true">
				<p class="line">{@render parts(line[lang])}</p>
				<p class="under">{@render parts(under[lang])}</p>
			</div>
		{/each}
	{:else if stage === 'still'}
		<div class="says" class:on={stands} aria-hidden="true">
			<p class="line">{@render parts(tapeStill.line[lang])}</p>
			<p class="under">{@render parts(tapeStill.under[lang])}</p>
		</div>
	{/if}
</div>

<style>
	.tape {
		position: absolute;
		inset: 0;
		pointer-events: none;
		color: #fff;
	}
	.says {
		position: absolute;
		left: var(--gut);
		right: var(--gut);
		top: 74px;
		opacity: 0;
		transition: opacity 0.22s ease;
		text-shadow:
			0 0 1px rgb(8 11 14 / 0.4),
			0 1px 4px rgb(8 11 14 / 0.45),
			0 0 26px rgb(8 11 14 / 0.55);
	}
	.says.on {
		opacity: 1;
		transition: opacity 0.26s ease 0.08s;
	}
	.line {
		font-size: clamp(26px, 2.5vw, 40px);
		line-height: 1.16;
		font-weight: 470;
		font-stretch: 90%;
		letter-spacing: -0.014em;
		text-wrap: balance;
	}
	.under {
		margin-top: 8px;
		font-size: clamp(17px, 1.4vw, 20.5px);
		line-height: 1.4;
		color: rgb(255 255 255 / 0.94);
		text-wrap: balance;
	}
	.part {
		display: inline-block;
	}
	.ko .line {
		font-stretch: 100%;
		letter-spacing: -0.02em;
		line-height: 1.26;
		word-break: keep-all;
	}
	.ko .under {
		word-break: keep-all;
	}
	/* The film's shade darkens a frame toward its whole foot, and here the new building's own paper hangs there: only the
	   corners the words and the panel stand in are darkened, and the sky a little behind the sentences. */
	/* (a look, ?tone=, has a shade of its own for every frame, which would leave these words without any) */
	:global(.scene:has(> .pic[data-tape], > .tape) > .shade),
	:global(:root[data-e2-tone] .e2v3 .scene:has(> .pic[data-tape], > .tape) > .shade) {
		background: var(--by-words, none), var(--by-panel, none), var(--by-says, none), var(--by-head);
	}
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(.scene:has(> .pic[data-tape], > .tape)) {
			--by-words: radial-gradient(ellipse 52% 50% at 0% 100%, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.64) 40%, rgb(11 15 19 / 0.26) 74%, rgb(11 15 19 / 0));
			--by-panel: radial-gradient(ellipse 36% 44% at 100% 100%, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.7) 50%, rgb(11 15 19 / 0.3) 78%, rgb(11 15 19 / 0));
			--by-says: radial-gradient(ellipse 66% 24% at 14% 8%, rgb(11 15 19 / 0.46), rgb(11 15 19 / 0.4) 52%, rgb(11 15 19 / 0));
			--by-head: linear-gradient(to bottom, rgb(11 15 19 / 0.52), rgb(11 15 19 / 0.32) 9%, rgb(11 15 19 / 0.12) 18%, rgb(11 15 19 / 0) 26%);
		}
	}
	/* (its panel is small: the frame takes the height the words and the panel leave) */
	@media (max-width: 900px) and (orientation: portrait) {
		:global(.scene > .pic:is([data-tape], :has(~ .tape))) {
			flex-grow: 1;
		}
		:global(.scene:has(> .pic[data-tape], > .tape)) {
			--by-head: linear-gradient(to bottom, rgb(11 15 19 / 0.62), rgb(11 15 19 / 0.5) calc(var(--head) + 4.1vw + 60px), rgb(11 15 19 / 0.3) calc(var(--head) + 4.1vw + 96px), rgb(11 15 19 / 0) calc(var(--head) + 4.1vw + 170px));
		}
	}
	/* (a window that is low, or very wide: the white paper runs behind the area's name) */
	@media (max-height: 720px) and (orientation: landscape), (min-aspect-ratio: 9/5) {
		:global(.scene:has(> .pic[data-tape], > .tape)) {
			--by-words: radial-gradient(ellipse 60% 80% at 0% 100%, rgb(11 15 19 / 0.88), rgb(11 15 19 / 0.8) 46%, rgb(11 15 19 / 0.36) 76%, rgb(11 15 19 / 0));
			--by-panel: radial-gradient(ellipse 40% 56% at 100% 100%, rgb(11 15 19 / 0.82), rgb(11 15 19 / 0.74) 52%, rgb(11 15 19 / 0.3) 78%, rgb(11 15 19 / 0));
		}
	}
	/* (the Korean page sets the area's name wider and higher) */
	@media (min-aspect-ratio: 17/10) and (min-height: 720.02px) {
		:global(.scene:lang(ko):has(> .pic[data-tape], > .tape)) {
			--by-words: radial-gradient(ellipse 60% 80% at 0% 100%, rgb(11 15 19 / 0.88), rgb(11 15 19 / 0.8) 46%, rgb(11 15 19 / 0.36) 76%, rgb(11 15 19 / 0));
		}
	}
	/* (where the panel lies in one line along the foot, the new building's own paper hangs down behind it) */
	@media (width < 1200px) and (width > 900px), (width < 1200px) and (orientation: landscape) {
		:global(.scene:has(> .pic[data-tape], > .tape)) {
			--by-panel: linear-gradient(to top, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.76) 46px, rgb(11 15 19 / 0.42) 70px, rgb(11 15 19 / 0) 120px);
		}
	}
	@media (max-height: 720px) and (orientation: landscape) {
		.says {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			column-gap: 22px;
			top: 68px;
		}
		.line {
			font-size: clamp(24px, 2.3vw, 32px);
		}
		.under {
			margin-top: 0;
		}
	}
	/* (the area's name on one line would run on over all the papers to the terrace, and on a large window held upright to
	   the new building's own, which comes down the street) */
	@media (max-height: 720px) and (orientation: landscape), (min-width: 900.02px) and (orientation: portrait) {
		:global(.scene:has(> .pic[data-tape], > .tape) .words h2) {
			max-width: 10em;
		}
	}
	/* (the smallest phone on its side has no room for a second line of it, nor has a window lower still: it would rise under
	   the sentence and into the head line, where words thin out) */
	@media (max-height: 340px) and (max-width: 640px) and (orientation: landscape), (max-height: 308px) and (orientation: landscape) {
		:global(.scene:has(> .pic[data-tape], > .tape) .words h2) {
			max-width: none;
		}
	}
	@media (max-height: 520px) and (orientation: landscape) {
		.says {
			display: block;
			top: 51px;
		}
		.line {
			font-size: 17.5px;
			line-height: 1.15;
		}
		.under {
			margin-top: 1px;
			font-size: 14px;
			line-height: 1.25;
		}
		/* (a phone on its side: the papers pass right under the sentence. The words are as large on every such window, and
		   so are their shades) */
		:global(.scene:has(> .pic[data-tape], > .tape)) {
			--by-words: radial-gradient(ellipse 508px 344px at 0% 100%, rgb(11 15 19 / 0.9), rgb(11 15 19 / 0.82) 50%, rgb(11 15 19 / 0.56) 76%, rgb(11 15 19 / 0));
			--by-says: radial-gradient(ellipse 490px 134px at 66px 39px, rgb(11 15 19 / 0.66), rgb(11 15 19 / 0.62) 50%, rgb(11 15 19 / 0.34) 76%, rgb(11 15 19 / 0));
		}
	}
	:global(.scene:has(> .tape) .words h2) {
		text-shadow: 0 0 22px rgb(8 11 14 / 0.5);
	}
	.upright .says {
		top: calc(var(--head) + 6px);
	}
	.upright .line {
		font-size: clamp(18px, 5.35vw, 36px);
		line-height: 1.2;
	}
	.upright .under {
		margin-top: 4px;
		font-size: clamp(14px, 4.1vw, 21px);
		line-height: 1.32;
	}
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
