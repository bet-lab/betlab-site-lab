<script lang="ts">
	// The key plan of a drawing sheet: the whole building small, the room of this sheet lit. Every room
	// of it is a link to its person's page.
	import { people } from '#lib/site/people.js';
	import { getSite } from '../context.js';
	import { say } from './copy.js';
	import { css, hash, lightOf } from './light.js';

	let { current }: { current: string } = $props();
	const site = getSite();
	const lang = $derived(site.lang);

	// a bay of 8 × 5 dots, each in one of its person's colours
	const bays = people.map((p, i) => {
		const light = lightOf(p);
		const dots = [];
		for (let y = 0; y < 5; y++)
			for (let x = 0; x < 8; x++)
				dots.push({ x: 2.5 + x * 4, y: 2.5 + y * 4, fill: css(light[Math.min(light.length - 1, Math.floor(hash(x, y, 40 + i) * light.length))]) });
		return { p, dots };
	});
	let peek: string | null = $state(null);
</script>

<nav class="plan" aria-label={say.plan[lang]}>
	<span class="roof" aria-hidden="true"></span>
	<ol>
		{#each bays as { p, dots } (p.slug)}
			<li>
				<a
					href={site.to(`people-c/${p.slug}/`)}
					aria-label={p.name}
					aria-current={p.slug === current ? 'page' : undefined}
					onpointerenter={() => (peek = p.name)}
					onpointerleave={() => (peek = null)}
					onfocus={() => (peek = p.name)}
					onblur={() => (peek = null)}
				>
					<svg viewBox="0 0 32 20" aria-hidden="true">
						{#each dots as d, k (k)}
							<circle cx={d.x} cy={d.y} r="1.05" fill={d.fill} />
						{/each}
					</svg>
				</a>
			</li>
		{/each}
	</ol>
	<span class="peek" aria-hidden="true" lang="en">{peek ?? ''}</span>
</nav>

<style>
	.plan {
		position: relative;
		display: grid;
		justify-items: end;
		/* the same dots as the drawing's walls */
		--poche: radial-gradient(circle, rgb(235 230 220 / 0.6) 0.75px, transparent 1px) 0 0 / 2.6px 2.6px;
	}
	.roof {
		width: 100%;
		height: 9px;
		background: var(--poche);
		clip-path: polygon(0 100%, 25% 0, 25% 100%, 50% 0, 50% 100%, 75% 0, 75% 100%, 100% 0, 100% 100%);
	}
	.plan ol {
		display: flex;
		gap: 3px;
		padding: 3px;
		background: var(--poche);
	}
	a {
		display: block;
		width: 40px;
		height: 26px;
		background: var(--bg);
		outline-offset: 2px;
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0.38;
		transition: opacity 0.25s;
	}
	a:hover svg,
	a:focus-visible svg,
	a[aria-current='page'] svg {
		opacity: 1;
	}
	.peek {
		position: absolute;
		top: 100%;
		right: 0;
		margin-top: 8px;
		font-size: 13.5px;
		line-height: 1.3;
		white-space: nowrap;
		color: var(--ink-2);
	}
	@media (max-width: 640px) {
		a {
			width: 32px;
			height: 24px;
		}
	}
</style>
