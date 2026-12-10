<script lang="ts">
	// The end: the building of the cover built again, this time with every window and the roof
	// mended and its pieces in colour, beside the way to apply. Under it, the closing line.
	import type { Attachment } from 'svelte/attachments';
	import Building from './Building.svelte';
	import { AFFILIATION, APPLY, CLOSING, NAME, NAV } from './copy.js';

	let built = $state(false);

	// The building goes up once, when a third of it has come into view.
	const whenSeen: Attachment<HTMLElement> = (plot) => {
		const seen = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) built = true;
			},
			{ threshold: 0.12 }
		);
		seen.observe(plot);
		return () => seen.disconnect();
	};
</script>

<section class="closing" aria-labelledby="mz-closing">
	<div class="mz-wrap">
		<div class="pair">
			<div class="say">
				<h2 id="mz-closing">
					{#each CLOSING.title as line, i (line)}<span>{i ? ` ${line}` : line}</span>{/each}
				</h2>
				<p>{CLOSING.body}</p>
				<p class="acts">
					<a class="mz-act" href={CLOSING.actions[0].href}>{CLOSING.actions[0].label}</a>
					<a class="mz-link" href={CLOSING.actions[1].href}>{CLOSING.actions[1].label}</a>
				</p>
			</div>
			<div class="plot" class:mz-wait={!built} class:mz-built={built} {@attach whenSeen}>
				<Building
					mode="done"
					mended={10}
					panels={2}
					label="같은 건물의 입면. 창이 모두 분홍색 새 창으로 바뀌고 옥상에 패널이 올라가 있으며, 벽을 이룬 기록 사진 조각이 제 색을 띤다."
				/>
			</div>
		</div>
	</div>
</section>

<footer class="end">
	<div class="mz-wrap">
		<div class="mz-ground line">
			<p class="who"><b>{NAME}</b><span>{AFFILIATION}</span></p>
			<nav aria-label="끝 메뉴">
				{#each NAV as item (item.href)}
					<a href={item.href}>{item.label}</a>
				{/each}
				<a href={APPLY.href}>{APPLY.label}</a>
			</nav>
		</div>
	</div>
</footer>

<style>
	.closing {
		padding-top: 8px;
	}

	/* The words stand to the left and the building on the ground line the footer draws. */
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 6fr) minmax(0, 6fr);
		column-gap: 40px;
		align-items: end;
	}

	.say {
		padding-bottom: 56px;
	}

	h2 {
		font-family: var(--serif);
		font-weight: 700;
		font-size: clamp(34px, 3.5vw, 52px);
		line-height: 1.26;
		letter-spacing: -0.04em;
	}

	h2 span {
		display: block;
	}

	.say > p {
		margin-top: 22px;
		max-width: 30em;
		color: var(--ink-2);
	}

	.say .acts {
		margin-top: 30px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 22px;
		font-size: 15px;
		color: var(--ink);
	}

	.plot {
		--cell: min(6.2svh, 4.2vw, 58px);
		justify-self: end;
	}

	.line {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 10px 32px;
		padding: 20px 0 40px;
		font-size: 14px;
	}

	.who {
		display: flex;
		align-items: baseline;
		gap: 12px;
		color: var(--ink-2);
	}

	.who b {
		font-family: var(--serif);
		font-weight: 700;
		font-size: 16px;
		letter-spacing: -0.03em;
		color: var(--ink);
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 24px;
	}

	nav a {
		padding: 6px 0;
		text-decoration: none;
	}

	nav a:hover {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-decoration-color: var(--pink);
		text-underline-offset: 0.3em;
	}

	@media (max-width: 1100px) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 8px;
		}

		.say {
			padding-bottom: 40px;
		}

		.plot {
			--cell: min(6svh, 9vw, 64px);
			justify-self: center;
		}
	}

	@media (max-width: 760px) {
		h2 {
			font-size: clamp(28px, 8vw, 34px);
		}

		.say {
			padding-bottom: 36px;
		}

		.plot {
			--cell: min(4.2svh, 10.5vw, 42px);
		}

		.line {
			padding: 16px 0 32px;
		}

		.who {
			flex-direction: column;
			gap: 2px;
		}
	}
</style>
