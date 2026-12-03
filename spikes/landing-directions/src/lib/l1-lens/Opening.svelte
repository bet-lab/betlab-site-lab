<script lang="ts">
	// Opening: the harbour city, untouched, and one lens that reads it as heat. The statement sits
	// in the quiet sky; the lens wanders the waterfront as you scroll, or follows the mouse.
	import Stage from './Stage.svelte';
	import Overlay from './Overlay.svelte';
	import LensTag from './LensTag.svelte';
	import { opening } from './scenes.js';
	import { smooth } from './geom.js';
	import { lab } from '#lib/content.js';

	let { reduced = false }: { reduced?: boolean } = $props();
	let T = $state(0);
	const first = $derived(reduced ? 1 : 1 - smooth(0.16, 0.25, T));
	const second = $derived(reduced ? 1 : smooth(0.26, 0.36, T));
	const out = $derived(reduced ? 0 : smooth(0.5, 0.85, T));
</script>

<section class="opening" class:reduced aria-labelledby="l1-statement">
	<div class="pin">
		<Stage config={opening} {reduced} label={opening.photo.alt} bind:t={T}>
			{#snippet overlay(v)}
				<Overlay view={v}>
					{#snippet outside()}
						{#if v.lenses[0]}
							<LensTag
								lens={v.lenses[0]}
								w={v.w}
								angle={-34}
								lines={['THERMAL · brightness read as heat', 'a reading of the photo, not a measurement']}
							/>
						{/if}
					{/snippet}
				</Overlay>
			{/snippet}
		</Stage>
		<div class="scrim" aria-hidden="true"></div>
		<div class="copy" style:opacity={1 - out} style:translate="0 {-out * 24}px">
			<h1 id="l1-statement">
				<span class="a" style:opacity={first} style:translate="0 {(first - 1) * 10}px">A building shows its surface. We read the energy behind it.</span>
				<span class="b" style:opacity={second} style:translate="0 {(1 - second) * 10}px" aria-hidden={!reduced && second < 0.5}
					>Each of our research themes is a different way of reading the same scene.</span
				>
			</h1>
			<p class="who">{lab.fullName} · {lab.school}, {lab.university}</p>
		</div>
		<p class="hint" style:opacity={1 - smooth(0.05, 0.25, T)}>
			<span class="fine">Move to read</span><span class="coarse">The lens reads as you scroll</span> · Scroll to continue
		</p>
		<p class="credit">Temporary stock · K. Trolle, CC BY 4.0, modified</p>
	</div>
</section>

<style>
	.opening {
		position: relative;
		height: 150svh;
		background: var(--stage);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to bottom, rgba(9, 10, 11, 0.7) 0%, rgba(9, 10, 11, 0.34) 30%, rgba(9, 10, 11, 0) 48%),
			linear-gradient(to top, rgba(9, 10, 11, 0.5) 0%, rgba(9, 10, 11, 0) 18%);
	}
	.copy {
		position: absolute;
		left: var(--gutter);
		top: clamp(112px, 17svh, 168px);
		width: min(760px, 62vw);
		color: var(--text);
		pointer-events: none;
	}
	h1 {
		display: grid;
		margin: 0;
		font: 300 clamp(34px, 3.6vw, 54px) / 1.1 var(--sans);
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	h1 span {
		grid-area: 1 / 1;
	}
	.who {
		margin: 22px 0 0;
		font: 400 12px/1.5 var(--mono);
		letter-spacing: 0.03em;
		color: rgba(236, 235, 230, 0.8);
	}
	.hint {
		position: absolute;
		left: var(--gutter);
		bottom: 26px;
		margin: 0;
		font: 400 12px/1 var(--mono);
		letter-spacing: 0.04em;
		color: rgba(236, 235, 230, 0.86);
		animation: fade 1s ease 1.2s backwards;
	}
	.coarse {
		display: none;
	}
	@media (pointer: coarse) {
		.fine {
			display: none;
		}
		.coarse {
			display: inline;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	.credit {
		position: absolute;
		right: var(--gutter);
		bottom: 26px;
		margin: 0;
		font: 400 10.5px/1 var(--mono);
		color: rgba(236, 235, 230, 0.72);
	}
	@media (max-width: 720px) {
		.copy {
			top: 92px;
			width: auto;
			right: var(--gutter);
		}
		h1 {
			font-size: 31px;
			line-height: 1.12;
		}
		.who {
			margin-top: 14px;
			font-size: 11px;
		}
		.credit {
			bottom: 50px;
			font-size: 9.5px;
		}
		.hint {
			font-size: 11px;
		}
	}
	.opening.reduced {
		height: 100svh;
	}
	.opening.reduced h1 span {
		grid-area: auto;
	}
	.opening.reduced h1 .b {
		margin-top: 14px;
		font-size: 0.62em;
		color: var(--text-2);
	}
	@media (prefers-reduced-motion: reduce) {
		.hint {
			animation: none;
		}
	}
</style>
