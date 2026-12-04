<script lang="ts">
	// Still version of the specimen room, for reduced motion and for browsers without WebGL:
	// the same four steps read top to bottom, nothing pinned, nothing moving.
	import { lab } from '#lib/content.js';
	import { explode, inspected, no, specimens, sprite } from './specimens.js';

	const measured = inspected.map((i) => ({ i, ...specimens[i] }));
</script>

<section class="s-hero">
	<picture>
		<source media="(max-width: 719px)" srcset="media/poster-phone.webp" />
		<img src="media/poster-wide.webp" alt="White scale models of building parts floating in a grey studio" loading="lazy" decoding="async" />
	</picture>
	<div class="words">
		<p class="mono dim">{lab.fullName}</p>
		<h1>The energy of buildings, studied one piece at a&nbsp;time.</h1>
		<p class="dim">{lab.school}, {lab.university}</p>
	</div>
</section>

<section class="s-block">
	<h2>Each one is measured,</h2>
	<ul class="four">
		{#each measured as m (m.id)}
			<li>
				<img src={sprite(m.id)} alt="White scale model: {m.name}" width="1024" height="1024" loading="lazy" decoding="async" />
				<span class="mono">{no(m.i)} · {m.name}</span>
				<span class="mono dim">{m.kind}</span>
			</li>
		{/each}
	</ul>
</section>

<section class="s-block">
	<h2>kept side by side,</h2>
	<ul class="all">
		{#each specimens as s, i (s.id)}
			<li>
				<img src={sprite(s.id)} alt="White scale model: {s.name}" width="1024" height="1024" loading="lazy" decoding="async" />
				<span class="mono"><b>{no(i)}</b> {s.name}</span>
			</li>
		{/each}
	</ul>
</section>

<section class="s-block s-open">
	<h2>and opened, to see where the energy goes.</h2>
	<img
		class="exploded"
		src={explode.end}
		alt="Exploded view of the white heat pump model: casing, coil, fan and an amber compressor"
		width="1600"
		height="1600"
		loading="lazy"
		decoding="async"
	/>
	<p class="mono dim">Generated images</p>
</section>

<style>
	section {
		background: var(--o1-stage);
		color: var(--o1-ink);
	}
	.mono {
		font-family: var(--o1-mono);
		font-size: 11px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-weight: 450;
	}
	.dim {
		color: var(--o1-ink-2);
	}
	.s-hero {
		position: relative;
		min-height: 100vh;
		min-height: 100svh;
		display: grid;
		align-items: end;
	}
	.s-hero picture,
	.s-hero picture img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.words {
		position: relative;
		padding: 0 var(--o1-gut) clamp(44px, 7vh, 72px);
		max-width: 40rem;
	}
	.words p {
		margin: 0;
	}
	h1 {
		margin: 16px 0 18px;
		font-size: clamp(30px, 3.55vw, 54px);
		font-weight: 400;
		line-height: 1.05;
		letter-spacing: -0.026em;
		text-wrap: balance;
	}
	.s-block {
		padding: clamp(72px, 12vh, 128px) var(--o1-gut);
		border-top: 1px solid var(--o1-line);
	}
	h2 {
		margin: 0 0 clamp(32px, 6vh, 64px);
		font-size: clamp(24px, 2.5vw, 38px);
		font-weight: 400;
		line-height: 1.08;
		letter-spacing: -0.022em;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 8px;
	}
	.four {
		grid-template-columns: repeat(4, 1fr);
	}
	.all {
		grid-template-columns: repeat(5, 1fr);
	}
	li {
		display: grid;
		gap: 6px;
		justify-items: center;
		padding-bottom: 14px;
	}
	li img {
		width: 100%;
		height: auto;
	}
	b {
		font-weight: 500;
	}
	.exploded {
		display: block;
		width: min(100%, 78vh);
		height: auto;
		margin: 0 auto 20px;
		-webkit-mask-image: radial-gradient(closest-side, #000 82%, transparent 100%);
		mask-image: radial-gradient(closest-side, #000 82%, transparent 100%);
	}
	.s-open p {
		margin: 0;
		text-align: right;
	}
	@media (max-width: 719px) {
		.four {
			grid-template-columns: repeat(2, 1fr);
		}
		.all {
			grid-template-columns: repeat(3, 1fr);
		}
		.all .mono {
			font-size: 9px;
			letter-spacing: 0.03em;
			text-align: center;
		}
	}
</style>
