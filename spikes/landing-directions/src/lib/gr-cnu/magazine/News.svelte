<script lang="ts">
	// The news: photograph articles. The first one and the four beside it are where the pieces cut
	// from their photographs land (flight.ts reads data-slot); the last runs the other way round.
	import { NEWS, day, type Story } from './copy.js';
	import { PHOTOS, media } from './media.js';

	const [first, ...rest] = NEWS.stories;
	const four = rest.slice(0, 4);
	const last = rest[4];
</script>

{#snippet shot(s: Story, sizes: string, eager: boolean)}
	{@const p = PHOTOS[s.photo]}
	{@const narrow = Number(p.small?.split('-')[1])}
	<span class="mz-frame" data-slot={eager ? s.photo : undefined} data-arrive style="aspect-ratio:{p.w}/{p.h}">
		<img
			src={media(`${p.small ?? s.photo}.webp`)}
			srcset="{media(`${p.small}.webp`)} {narrow}w, {media(`${s.photo}.webp`)} {p.w}w"
			{sizes}
			alt={p.alt}
			width={p.w}
			height={p.h}
			loading={eager ? 'eager' : 'lazy'}
			decoding="async"
		/>
	</span>
{/snippet}

{#snippet words(s: Story)}
	<p class="mz-meta"><b>{s.kind}</b><time datetime={s.date}>{day(s.date)}</time></p>
	<h3>{s.title}</h3>
	<p class="lede">{s.lede}</p>
{/snippet}

<section class="news" id="news" aria-labelledby="mz-news">
	<div class="mz-wrap">
		<h2 class="mz-h2 mz-ground" id="mz-news">{NEWS.title}</h2>
		<div class="top">
			<article class="big" id={first.id}>
				{@render shot(first, '(max-width: 760px) 100vw, (max-width: 1100px) 92vw, 56vw', true)}
				<div class="words" data-landing>{@render words(first)}</div>
			</article>
			<div class="four">
				{#each four as s (s.id)}
					<article class="small" id={s.id}>
						{@render shot(s, '(max-width: 760px) 46vw, (max-width: 1100px) 45vw, 19vw', true)}
						<div class="words" data-landing>{@render words(s)}</div>
					</article>
				{/each}
			</div>
		</div>
		<article class="big turn" id={last.id}>
			{@render shot(last, '(max-width: 760px) 100vw, 56vw', false)}
			<div class="words">{@render words(last)}</div>
		</article>
	</div>
</section>

<style>
	.news {
		padding: 0 0 112px;
	}

	.mz-h2 {
		padding-top: 26px;
		margin-bottom: 36px;
	}

	.top {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		column-gap: 40px;
		align-items: start;
	}

	.four {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 36px 24px;
	}

	.words {
		padding-top: 14px;
	}

	h3 {
		margin-top: 6px;
		font-family: var(--serif);
		font-weight: 700;
		letter-spacing: -0.03em;
	}

	.big h3 {
		font-size: clamp(24px, 2.2vw, 32px);
		line-height: 1.32;
	}

	.small h3 {
		font-size: 18px;
		line-height: 1.42;
	}

	.lede {
		margin-top: 10px;
		color: var(--ink-2);
	}

	.big .lede {
		max-width: 38em;
		font-size: 16px;
		line-height: 1.75;
	}

	.small .lede {
		font-size: 14px;
		line-height: 1.65;
	}

	/* The last article runs the other way: words on the left, the photograph on the right. */
	.turn {
		margin-top: 88px;
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		column-gap: 40px;
		align-items: end;
	}

	.turn .mz-frame {
		order: 2;
	}

	.turn .words {
		padding: 0 0 4px;
		border-top: 3px solid var(--ink);
		padding-top: 18px;
	}

	@media (max-width: 1100px) {
		.top {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 44px;
		}

		.four {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.small .lede {
			display: none;
		}
	}

	@media (max-width: 760px) {
		.news {
			padding: 0 0 72px;
		}

		.mz-h2 {
			padding-top: 20px;
			margin-bottom: 22px;
		}

		.top {
			row-gap: 36px;
		}

		.four {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 28px 14px;
		}

		.small h3 {
			font-size: 16px;
		}

		.turn {
			margin-top: 52px;
			grid-template-columns: minmax(0, 1fr);
		}

		.turn .mz-frame {
			order: 0;
		}

		.turn .words {
			border-top: 0;
			padding-top: 14px;
		}
	}
</style>
