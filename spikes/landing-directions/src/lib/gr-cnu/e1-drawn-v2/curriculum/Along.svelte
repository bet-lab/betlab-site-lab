<script lang="ts">
	// The street before the mended building, on from the foot of the stage's last view and into the evening, and on it what
	// it takes to complete the programme. Without the stage's last view (`end`) the words stand on the page's own ground.
	import Phrases from '../Phrases.svelte';
	import { to } from '../site.js';
	import { NEED } from './copy.js';
	import { media, type End } from './pictures.js';
	import { LIES, STREET } from './space.js';

	let { end }: { end?: End } = $props();
	/** Where a low stage ends above the street, the whole photograph goes on: the stage has it already. */
	const whole = $derived(!!end && end.foot < STREET[end.cut].y);
	const lies = $derived(end && (whole ? LIES : STREET)[end.cut]);
	/** How much of the photograph is left under the stage, in px. */
	const left = $derived(end && lies ? (lies.y + lies.h - end.foot) * end.cam.k : 0);
</script>

<section class="along" class:street={end} aria-labelledby={NEED.id}>
	{#if end && lies}
		<img
			src={media(`${end.cut}/${whole ? 'new' : 'street'}`)}
			alt=""
			loading="lazy"
			decoding="async"
			style:left="{(lies.x - end.cam.x) * end.cam.k}px"
			style:top="{(lies.y - end.foot) * end.cam.k}px"
			style:width="{lies.w * end.cam.k}px"
			style:height="{lies.h * end.cam.k}px"
		/>
		<div class="shade" style:height="{left + 1}px"></div>
	{/if}
	<div class="say" style:--street="{left}px">
		<h2 id={NEED.id}><Phrases of={NEED.title} /></h2>
		<ul>
			{#each NEED.items as n (n.name)}
				<li>
					<h3>{n.name}</h3>
					<p>{#each n.line as s (s[0])}<span class="ln"><Phrases of={s} /></span>{/each}</p>
					{#if n.link}<a class="more under" href={to(n.link.path)}>{n.link.label}</a>{/if}
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.along {
		position: relative;
		overflow: hidden;
		background: var(--ground);
		color: var(--ink);
	}
	img {
		position: absolute;
		max-width: none;
	}
	.shade {
		position: absolute;
		inset: 0 0 auto 0;
		background: linear-gradient(180deg, rgb(11 20 32 / 0), rgb(11 20 32 / 0.62) 56%, var(--ground));
	}
	.say {
		position: relative;
		padding: clamp(64px, 8vw, 112px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(72px, 9vw, 128px);
	}
	.street .say {
		padding-top: calc(var(--street) + clamp(28px, 3vw, 44px));
	}
	h2 {
		scroll-margin-top: calc(var(--head-h) + clamp(24px, 6svh, 64px));
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px clamp(24px, 4vw, 64px);
		list-style: none;
		margin: clamp(22px, 2.4vw, 34px) 0 0;
		padding: 0;
	}
	h3 {
		font-size: clamp(20px, calc(14px + 0.75vw), 25px);
		font-weight: var(--fw-item);
		letter-spacing: -0.016em;
		line-height: 1.4;
	}
	.along .under {
		text-decoration-color: var(--glow);
	}
	.along .under:hover {
		color: var(--glow);
		text-decoration-color: var(--glow);
	}
	p {
		margin-top: 10px;
		color: var(--ink-2);
	}
	@media (max-width: 720px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
