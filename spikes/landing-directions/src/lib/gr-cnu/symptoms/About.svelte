<script lang="ts">
	// What the programme does, short: the closing line said plainly in two paragraphs and the one door to
	// the curriculum, then the five symptoms again as an index — what is seen, and where it shows.
	import Lines from './Lines.svelte';
	import { ABOUT, INDEX } from './copy.js';
	import { media } from './media.js';

	// where each small picture holds its crop: on the symptom
	const FOCUS = ['50% 40%', '62% 40%', '42% 35%', '50% 60%', '50% 62%'];
</script>

<section class="about" id="about" aria-labelledby="about-title">
	<div class="head">
		<h2 id="about-title"><Lines lines={ABOUT.title} /></h2>
		<div class="body">
			{#each ABOUT.body as b (b)}<p>{b}</p>{/each}
			<a class="door under" href={ABOUT.door.href}>{ABOUT.door.label}</a>
		</div>
	</div>
	<div class="index">
		<h3>{ABOUT.indexTitle}</h3>
		<ul>
			{#each INDEX as s, i (s.name)}
				<li>
					<img src={media(s.pic)} alt="" loading="lazy" decoding="async" width="1600" height="1200" style:object-position={FOCUS[i]} />
					<span class="name">{s.name}</span>
					<span class="where">{s.where}</span>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.about {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(96px, 12vw, 168px) var(--pad) clamp(72px, 9vw, 120px);
	}
	.head {
		display: grid;
		grid-template-columns: clamp(300px, 31vw, 470px) 1fr;
		gap: clamp(32px, 4vw, 64px);
		align-items: start;
	}
	h2 {
		font-size: var(--fs-scene);
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 16px;
		color: var(--ink-2);
		max-width: 38rem;
	}
	.door {
		align-self: flex-start;
		margin-top: 10px;
		color: var(--ink);
		font-size: 17px;
		font-weight: var(--fw-item);
		min-height: 44px;
		display: inline-flex;
		align-items: center;
	}
	.index {
		margin-top: clamp(64px, 8vw, 112px);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--ink);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: grid;
		grid-template-columns: 120px clamp(240px, 24vw, 360px) 1fr;
		gap: clamp(20px, 3vw, 40px);
		align-items: center;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	img {
		width: 120px;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		display: block;
		background: var(--paper-2);
	}
	.name {
		font-size: 18px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
	}
	.where {
		color: var(--ink-3);
		font-size: var(--fs-small);
	}
	@media (max-width: 720px) {
		.head {
			grid-template-columns: 1fr;
			gap: 24px;
		}
		li {
			grid-template-columns: 96px 1fr;
			grid-template-rows: auto auto;
			column-gap: 16px;
			row-gap: 2px;
			align-items: end;
		}
		img {
			width: 96px;
			grid-row: 1 / 3;
			align-self: center;
		}
		.name {
			font-size: 16px;
		}
		.where {
			align-self: start;
			text-wrap: balance;
		}
	}
</style>
