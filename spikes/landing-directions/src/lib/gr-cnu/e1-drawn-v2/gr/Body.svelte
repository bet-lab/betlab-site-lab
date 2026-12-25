<script lang="ts">
	// What the works are, on the paper the stage has laid over the neighbourhood; then the ground floor of the mended
	// building with its lamps on, and the two ways on.
	import Lines from '../walk/Lines.svelte';
	import { to } from '../site.js';
	import { BODY } from './copy.js';
	import { media } from './pictures.js';
</script>

<section class="works body" aria-labelledby="gr-works">
	<h2 id="gr-works"><Lines lines={BODY.title} /></h2>
	{#each BODY.works as w (w.head)}
		<div>
			<h3>{w.head}</h3>
			<p>{w.line}</p>
		</div>
	{/each}
</section>

<section class="end" aria-label="이어서 보기">
	<div class="pic">
		<img class="d" src={media('d/end')} alt={BODY.alt} width="2560" height="1024" loading="lazy" decoding="async" />
		<img class="p" src={media('p/end')} alt={BODY.alt} width="1080" height="1296" loading="lazy" decoding="async" />
	</div>
	<p class="ways">
		{#each BODY.next as n (n.path)}<a class="under" href={to(n.path)}>{n.label}</a>{/each}
	</p>
</section>

<style>
	.works {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) minmax(0, 4fr);
		gap: 40px clamp(28px, 4.4vw, 72px);
	}
	/* over the measure every `.body` has, in whichever order the two sheets come */
	.works.body {
		padding-block: clamp(48px, 7vw, 104px) clamp(72px, 8.6vw, 128px);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
	}
	h3 {
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		line-height: 1.5;
	}
	.works p {
		margin-top: 12px;
		color: var(--paper-ink-2);
		text-wrap: pretty;
	}
	.end {
		position: relative;
		background: var(--ground);
		color: var(--ink);
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
	}
	.pic {
		position: relative;
		height: clamp(420px, 100vw * 1024 / 2560, 100svh - var(--head-h));
		overflow: hidden;
	}
	.pic::after {
		content: '';
		position: absolute;
		inset: 0;
		background:
			radial-gradient(46% 52% at 0% 100%, rgb(7 12 19 / 0.7), rgb(7 12 19 / 0.4) 46%, rgb(7 12 19 / 0) 84%),
			linear-gradient(to top, rgb(7 12 19 / 0.72), rgb(7 12 19 / 0.34) 15%, rgb(7 12 19 / 0) 36%);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 60%;
	}
	.p {
		display: none;
	}
	.ways {
		position: absolute;
		left: var(--side);
		bottom: clamp(36px, 7svh, 68px);
		display: flex;
		flex-wrap: wrap;
		gap: 12px 34px;
	}
	.ways .under {
		font-weight: var(--fw-item);
		text-decoration-color: var(--glow);
	}
	.end .under:hover {
		color: var(--glow);
		text-decoration-color: var(--glow);
	}
	@media (max-width: 1080px) {
		.works {
			grid-template-columns: 1fr 1fr;
			row-gap: 34px;
		}
		h2 {
			grid-column: 1 / -1;
		}
	}
	/* a screen nearer a square, or upright: the ways on stand on the ground under the picture */
	@media (max-aspect-ratio: 5/4) {
		.pic {
			height: auto;
			aspect-ratio: 5 / 2;
		}
		.pic::after {
			display: none;
		}
		.ways {
			position: static;
			padding: 28px var(--side) 44px;
		}
	}
	@media (max-width: 720px) {
		.works {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 30px;
		}
		.works p {
			margin-top: 8px;
		}
	}
	@media (max-width: 720px) and (orientation: portrait) {
		.pic {
			aspect-ratio: 5 / 6;
		}
		.d {
			display: none;
		}
		.p {
			display: block;
			object-position: 50% 50%;
		}
	}
</style>
