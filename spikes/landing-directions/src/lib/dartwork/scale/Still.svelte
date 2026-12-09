<script lang="ts">
	// The still composition: the same three widths of view, one after another, with the same
	// words. Shown when motion is not wanted or the moving picture cannot be drawn.
	import { MEDIA } from './media.js';
	import { lines, opening } from './score.js';

	const by = (id: string) => lines.find((l) => l.id === id)!;
	const views = [
		{ img: 'pore', value: '1.0', unit: 'nm', at: '50% 50%', lines: [by('molecules'), by('learning')] },
		{ img: 'crystal', value: '500', unit: 'µm', at: '66% 50%', lines: [by('inference')] },
		{ img: 'city', value: '10', unit: 'km', at: '47% 50%', lines: [by('heat'), by('control')] }
	];
</script>

{#each views as view, i (view.img)}
	<section class="view">
		<picture>
			<source media="(max-width: 720px)" srcset="{MEDIA}/{view.img}-m.webp" />
			<img
				src="{MEDIA}/{view.img}.webp"
				alt=""
				style:object-position={view.at}
				loading={i ? 'lazy' : 'eager'}
			/>
		</picture>
		<div class="plate">
			<div class="words">
				{#if i === 0}
					<h1>{opening.title}</h1>
					<p class="lede">{opening.text}</p>
				{/if}
				{#each view.lines as line (line.id)}
					<div class="line">
						<h2>{line.name}</h2>
						<p>{line.text}</p>
					</div>
				{/each}
			</div>
			<p class="value" aria-hidden="true">
				<span>{view.value}</span><span class="unit">{view.unit}</span>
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
		filter: brightness(0.78);
	}
	.view::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, rgb(4 6 11 / 0.9) 0%, rgb(4 6 11 / 0.55) 38%, rgb(4 6 11 / 0) 70%),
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
		max-width: 34rem;
		display: grid;
		gap: 28px;
	}
	h1,
	h2 {
		margin: 0;
		font-size: var(--sc-title);
		font-weight: 500;
		line-height: 1.04;
		letter-spacing: -0.03em;
	}
	.line h2 {
		font-size: calc(var(--sc-title) * 0.62);
	}
	p {
		margin: 12px 0 0;
		font-size: 17px;
		line-height: 1.5;
		color: var(--sc-soft);
		max-width: 30em;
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
	}
</style>
