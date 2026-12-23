<script lang="ts">
	// The end of the page: the street before the mended building, on from the foot of the stage's last view and into the
	// evening, and on it what goes along with the courses. Without the stage's last view (`end`) the words stand on the
	// page's own ground.
	import Phrases from '../gr/Phrases.svelte';
	import { to } from '../site.js';
	import { ALONG } from './copy.js';
	import { media, type End } from './pictures.js';
	import { LIES, STREET } from './space.js';

	let { end }: { end?: End } = $props();
	/** Where a low stage ends above the street, the whole photograph goes on: the stage has it already. */
	const whole = $derived(!!end && end.foot < STREET[end.cut].y);
	const lies = $derived(end && (whole ? LIES : STREET)[end.cut]);
	/** How much of the photograph is left under the stage, in px. */
	const left = $derived(end && lies ? (lies.y + lies.h - end.foot) * end.cam.k : 0);
</script>

<section class="along" class:street={end} aria-labelledby="curriculum-along">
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
		<h2 id="curriculum-along"><Phrases of={ALONG.title} /></h2>
		<ul>
			{#each ALONG.items as a (a.path)}
				<li>
					<h3><a class="under" href={to(a.path)}>{a.name}</a></h3>
					<p><Phrases of={a.line} /></p>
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
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: 28px clamp(24px, 4vw, 64px);
		padding: clamp(64px, 8vw, 112px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(72px, 9vw, 128px);
	}
	.street .say {
		padding-top: calc(var(--street) + clamp(28px, 3vw, 44px));
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px clamp(24px, 4vw, 64px);
		list-style: none;
		margin: 0;
		padding: 0;
	}
	h3 {
		font-size: clamp(17px, calc(12px + 0.42vw), 20px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.5;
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
	@media (max-width: 900px) {
		.say {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 560px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
