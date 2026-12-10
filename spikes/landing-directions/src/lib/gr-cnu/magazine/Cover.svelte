<script lang="ts">
	// The cover: the building of pieces on its ground line, the title to its left and what the
	// pieces are to its right. The scroll takes the wall apart (flight.ts); this file only sets it.
	import Building from './Building.svelte';
	import { COVER } from './copy.js';

	let picked = $state<string | null>(null);
</script>

<section class="cover" data-cover aria-labelledby="mz-title">
	<div class="stage" data-stage>
		<div class="mz-wrap spread">
			<h1 id="mz-title" data-fade>
				{#each COVER.title as line, i (line)}<span>{i ? ` ${line}` : line}</span>{/each}
			</h1>
			<div class="plot">
				<Building
					mode="cover"
					mended={6}
					panels={1}
					label="기록 사진 조각을 쌓아 올린 건물의 입면. 조각이 벽이고, 어두운 칸은 낡은 창과 출입구, 분홍색 칸은 새로 바꾼 창과 옥상 패널이다."
					onpick={(title) => (picked = title)}
				/>
				<span class="line" data-fade></span>
			</div>
			<div class="about" data-fade>
				<p class="side">
					{#each COVER.side as line, i (line)}<span>{i ? ` ${line}` : line}</span>{/each}
				</p>
				<p class="body">{COVER.body}</p>
				<p class="acts">
					<a class="mz-act" href={COVER.actions[0].href}>{COVER.actions[0].label}</a>
					<a class="mz-link" href={COVER.actions[1].href}>{COVER.actions[1].label}</a>
				</p>
			</div>
		</div>
		<div class="mz-wrap">
			<div class="mz-ground base" data-fade>
				<p class="hint">{picked ?? COVER.hint}</p>
			</div>
		</div>
	</div>
</section>

<style>
	.cover {
		position: relative;
		z-index: 2;
		height: calc(100svh + 45svh);
	}

	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		min-height: 620px;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding-top: var(--head);
	}

	.spread {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		column-gap: clamp(28px, 4vw, 64px);
		align-items: end;
	}

	.plot {
		--cell: min(7.4svh, 4.6vw, 76px);
	}

	/* The ground line of the narrow layouts; the wide one has it under all three parts (.base). */
	.line {
		display: none;
	}

	h1 {
		align-self: start;
		padding-top: calc(min(7.4svh, 4.6vw, 76px) + 4px);
		font-family: var(--serif);
		font-weight: 700;
		font-size: clamp(34px, 3.2vw, 46px);
		line-height: 1.3;
		letter-spacing: -0.04em;
	}

	h1 span,
	.side span {
		display: block;
	}

	.about {
		padding-bottom: 6px;
		max-width: 340px;
	}

	.side {
		font-family: var(--serif);
		font-weight: 600;
		font-size: clamp(20px, 1.7vw, 24px);
		line-height: 1.45;
		letter-spacing: -0.03em;
	}

	.body {
		margin-top: 18px;
		color: var(--ink-2);
		font-size: 15px;
		line-height: 1.75;
	}

	.acts {
		margin-top: 26px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 22px;
		font-size: 15px;
	}

	.base {
		min-height: 56px;
		padding-top: 14px;
	}

	.hint {
		font-size: 13px;
		color: var(--ink-2);
		text-align: center;
	}

	/* Between a wide desktop and a phone the three parts stack; the building stands on its own line. */
	@media (max-width: 1100px) {
		.stage {
			justify-content: flex-start;
			padding-top: calc(var(--head) + 28px);
		}

		.spread {
			grid-template-columns: minmax(0, 1fr);
			justify-items: center;
			row-gap: 28px;
			text-align: center;
		}

		.plot {
			--cell: min((100svh - 440px) / 8.5, 9vw, 64px);
			position: relative;
			width: 100%;
			display: flex;
			justify-content: center;
			padding-bottom: 3px;
		}

		.line {
			display: block;
			position: absolute;
			inset: auto 0 0;
			height: 3px;
			background: var(--ink);
		}

		h1 {
			align-self: auto;
			padding-top: 0;
			text-wrap: balance;
		}

		h1 span,
		.side span {
			display: inline;
		}

		.about {
			max-width: 520px;
			padding: 0;
		}

		.acts {
			justify-content: center;
		}

		.base {
			display: none;
		}
	}

	@media (max-width: 760px) {
		.cover {
			height: calc(100svh + 25svh);
		}

		.stage {
			min-height: 600px;
			padding-top: calc(var(--head) + 18px);
		}

		.spread {
			row-gap: 16px;
		}

		.plot {
			--cell: min(4.9svh, 11.4vw, 46px);
		}

		h1 {
			font-size: clamp(27px, 7.8vw, 32px);
			line-height: 1.3;
		}

		.side {
			font-size: 17px;
			text-wrap: balance;
		}

		.body {
			display: none;
		}

		.acts {
			margin-top: 14px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cover {
			height: auto;
		}

		.stage {
			position: static;
			height: auto;
			min-height: 100svh;
			padding-bottom: 40px;
		}
	}
</style>
