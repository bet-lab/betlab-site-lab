<script lang="ts">
	// Activity: a contact sheet. The frames keep their own shapes and fill each row to its ends; the
	// only warm tones on the page are in these photographs.
	import Detail from './Detail.svelte';
	import { activity } from './copy.js';
	import { pr } from './kit.js';
	import { PAR } from './model.js';

	const media = '/sites/gr-cnu/section/media';
	const roof = pr([9.6, 4.2, PAR + 0.4]);
	// the rows of a wide sheet; a narrow one lets the same frames wrap where they will
	const rows = [activity.frames.slice(0, 4), activity.frames.slice(4, 7), activity.frames.slice(7)];
</script>

<section id="activity" aria-labelledby="sx-activity">
	<div class="head">
		<div>
			<h2 id="sx-activity">{activity.h2}</h2>
			<p>{activity.body}</p>
		</div>
		<div class="detail"><Detail at={[roof[0], roof[1]]} span={124} ratio={2} label="고친 건물의 옥상에 놓인 태양광 패널" /></div>
	</div>
	<div class="sheet">
		{#each rows as row, i (i)}
			<div class="row">
				{#each row as f (f.img)}
					<figure style:--r={f.w / f.h}>
						<img src="{media}/{f.img}.webp" alt={f.alt} width={f.w * 240} height={f.h * 240} loading="lazy" decoding="async" />
						<figcaption><span>{f.text}</span><time datetime={f.date.replace('.', '-')}>{f.date}</time></figcaption>
					</figure>
				{/each}
			</div>
		{/each}
	</div>
</section>

<style>
	section {
		padding: 112px var(--sx-edge) 120px;
		color: var(--sx-paper);
		background: var(--sx-ink);
		scroll-margin-top: var(--sx-bar);
	}
	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 48px;
		margin-bottom: 56px;
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 2.6vw, 40px);
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: -0.02em;
	}
	p {
		margin: 14px 0 0;
		font-size: 18px;
		line-height: 1.7;
		color: #b4bcc2;
	}
	.detail {
		flex: none;
		width: min(40vw, 420px);
		padding: 0;
		background: var(--sx-paper);
	}

	.sheet {
		display: flex;
		flex-direction: column;
		gap: 36px;
	}
	.row {
		display: flex;
		gap: 12px;
	}
	figure {
		flex: var(--r) 1 0;
		min-width: 0;
		margin: 0;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: var(--r);
		object-fit: cover;
		background: #2b3136;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 2px 12px;
		margin-top: 12px;
		font-size: 15px;
		line-height: 1.5;
	}
	time {
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		color: #b4bcc2;
	}

	@media (max-width: 899px) {
		section {
			padding: 64px var(--sx-edge) 72px;
		}
		.head {
			gap: 20px;
			margin-bottom: 32px;
		}
		p {
			margin-top: 8px;
			font-size: 15px;
		}
		.detail {
			width: 132px;
		}
		.sheet {
			flex-flow: row wrap;
			gap: 26px 8px;
		}
		.row {
			display: contents;
		}
		figure {
			flex: var(--r) 1 calc(var(--r) * 27vw);
		}
		figcaption {
			display: block;
			margin-top: 8px;
			font-size: 13px;
		}
		time {
			display: block;
			font-size: 12px;
		}
	}
</style>
