<script lang="ts">
	// The still composition: the same five photographs, one after another, each with its width
	// and its words. Shown when motion is not wanted or the moving picture cannot be drawn.
	import { MEDIA } from './media.js';
	import { opening, readout, scenes } from './score.js';

	const views = scenes.map((s) => ({ ...s, read: readout(Math.log10(s.width)) }));
</script>

{#each views as view, i (view.id)}
	<section class="view">
		<picture>
			<source media="(max-width: 720px)" srcset="{MEDIA}/{view.id}-m.webp" />
			<img src="{MEDIA}/{view.id}.webp" alt={view.alt} loading={i ? 'lazy' : 'eager'} />
		</picture>
		<div class="plate">
			<div class="words">
				{#if i === 0}
					<h1>{opening.title}</h1>
					<p class="lede">{opening.text}</p>
				{/if}
				<div class="line">
					<h2 class:small={i === 0}>{view.name}</h2>
					<p>{view.text}</p>
				</div>
			</div>
			<p class="value" aria-hidden="true">
				<span>{view.read.value}</span><span class="unit">{view.read.unit}</span>
			</p>
		</div>
	</section>
{/each}

<style>
	.view {
		position: relative;
		min-height: 100vh;
		min-height: 100svh;
		display: flex;
		align-items: flex-end;
		overflow: hidden;
		border-bottom: 1px solid rgb(238 241 246 / 0.12);
	}
	picture,
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	img {
		object-fit: cover;
		filter: brightness(0.86);
	}
	.view::after {
		content: '';
		position: absolute;
		inset: 0;
		background:
			linear-gradient(
				to top,
				rgb(4 6 11 / 0.92) 0%,
				rgb(4 6 11 / 0.66) 34%,
				rgb(4 6 11 / 0) 72%
			),
			linear-gradient(to bottom, rgb(4 6 11 / 0.5), rgb(4 6 11 / 0) 22%);
	}
	.plate {
		position: relative;
		z-index: 1;
		width: 100%;
		padding: 0 var(--sc-pad) 56px;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 40px;
	}
	.words {
		max-width: 36rem;
		display: grid;
		gap: 36px;
	}
	h1,
	h2 {
		margin: 0;
		font-size: var(--sc-title);
		font-weight: 500;
		line-height: 1.04;
		letter-spacing: -0.03em;
	}
	h2.small {
		font-size: calc(var(--sc-title) * 0.6);
	}
	p {
		margin: 14px 0 0;
		font-size: 18px;
		line-height: 1.5;
		color: var(--sc-soft);
		max-width: 29em;
	}
	.value {
		margin: 0;
		flex: none;
		font-family: var(--sc-mono);
		font-size: var(--sc-read);
		line-height: 0.9;
		letter-spacing: -0.05em;
		color: var(--sc-ink);
		white-space: pre;
	}
	.unit {
		margin-left: 0.22em;
	}
	@media (max-width: 720px) {
		.plate {
			flex-direction: column;
			align-items: flex-start;
			gap: 28px;
			padding-bottom: 40px;
		}
		p {
			font-size: 16px;
		}
	}
</style>
