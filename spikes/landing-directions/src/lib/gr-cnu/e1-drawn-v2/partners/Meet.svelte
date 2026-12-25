<script lang="ts">
	// The end of the page: the pavement and the street before the finished building, on from the foot of the stage's last
	// view, and on the street, where the four names stood, what they came together in. Without the stage's last view (`end`)
	// the words stand on the page's own ground. Where to read on stands here when no list of names follows (Names.svelte).
	import Lines from '../walk/Lines.svelte';
	import type { Cam } from '../walk/cam.js';
	import { to } from '../site.js';
	import { LAST } from './copy.js';
	import { NAMED } from './names.js';
	import { STREET, media, type Cut } from './pictures.js';

	let { end }: { end?: { cam: Cam; cut: Cut } } = $props();
	const lies = $derived(end && STREET[end.cut]);
</script>

<section class="meet" class:street={end} aria-labelledby="partners-end">
	{#if end && lies}
		<img
			src={media(`${end.cut}/street`)}
			alt=""
			loading="lazy"
			decoding="async"
			style:left="{(lies.x - end.cam.x) * end.cam.k}px"
			style:width="{lies.w * end.cam.k}px"
			style:height="{lies.h * end.cam.k}px"
		/>
		<div class="shade" style:height="{lies.h * end.cam.k + 1}px"></div>
	{/if}
	<div class="say" style:--curb="{end ? 48 * end.cam.k : 0}px">
		<h2 id="partners-end"><Lines lines={LAST.title} /></h2>
		{#if !NAMED.length}
			<p>
				{#each LAST.next as n (n.path)}<a class="under" href={to(n.path)}>{n.label}</a>{/each}
			</p>
		{/if}
	</div>
</section>

<style>
	.meet {
		position: relative;
		overflow: hidden;
		background: var(--ground);
		color: var(--ink);
	}
	img {
		position: absolute;
		top: 0;
		max-width: none;
	}
	.shade {
		position: absolute;
		inset: 0 0 auto 0;
		background: linear-gradient(180deg, rgb(11 20 32 / 0) 12%, rgb(11 20 32 / 0.5) 52%, var(--ground));
	}
	.say {
		position: relative;
		padding: clamp(64px, 8vw, 112px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(72px, 9vw, 128px);
	}
	/* on the street: past the curb */
	.street .say {
		padding-top: calc(var(--curb) + clamp(28px, 3vw, 44px));
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	p {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 32px;
		margin-top: 24px;
	}
	.say .under {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		text-decoration-color: var(--glow);
	}
	.meet .say .under:hover {
		color: var(--glow);
		text-decoration-color: var(--glow);
	}
</style>
