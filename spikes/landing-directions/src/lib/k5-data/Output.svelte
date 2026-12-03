<script lang="ts">
	// Output: perspective plates (Rerun's stacked panes). The four open-source packages start as a
	// tilted stack and assemble into a flat 2×2 as you scroll; the project plates stay as outlined
	// panes in the stack: they are placeholders until something is public.
	import { onMount } from 'svelte';
	import { software } from '#lib/content.js';
	import TopicGlyph from './TopicGlyph.svelte';
	import type { TopicId } from '#lib/content.js';

	let { mode = 'motion' }: { mode?: 'motion' | 'static' } = $props();

	let section: HTMLElement | undefined = $state();
	let q = $state(0);
	let wide = $state(true);
	let sceneW = $state(800);
	let vh = $state(900);
	let plateT: number[] = $state(software.map(() => 1));

	const glyphOf: (TopicId | null)[] = ['network', 'ml', 'exergy', null];
	const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
	const smooth = (a: number, b: number, v: number) => {
		const t = clamp01((v - a) / (b - a));
		return t * t * (3 - 2 * t);
	};

	const pinned = $derived(mode === 'motion' && wide);
	const pw = $derived(Math.min(340, sceneW * 0.42));
	const ph = $derived(pw * 0.64);

	function plateStyle(i: number) {
		if (!pinned) {
			const t = mode === 'static' ? 1 : plateT[i];
			return `transform: perspective(1400px) rotateX(${(1 - t) * 48}deg) translateY(${(1 - t) * 50}px); opacity:${0.25 + 0.75 * t}`;
		}
		const t = smooth(0.08 + i * 0.07, 0.46 + i * 0.07, q);
		const cx = sceneW / 2,
			cy = vh * 0.4;
		const gx = cx + (i % 2 === 0 ? -1 : 1) * (pw / 2 + 12) - pw / 2;
		const gy = cy + (i < 2 ? -1 : 1) * (ph / 2 + 12) - ph / 2;
		const sx = cx - pw / 2,
			sy = cy - ph / 2 + 30;
		const x = sx + (gx - sx) * t,
			y = sy + (gy - sy) * t;
		const z = (1.5 - i) * 86 * (1 - t);
		return `transform: translate3d(${x}px, ${y}px, 0) rotateX(${(1 - t) * 58}deg) rotateZ(${(1 - t) * -40}deg) translateZ(${z}px); --lift:${t}`;
	}
	function projStyle(i: number) {
		if (!pinned) return '';
		const cx = sceneW * 0.5,
			cy = vh * 0.8;
		const spread = 40 + 46 * smooth(0.5, 1, q);
		const w = pw * 0.78,
			h = w * 0.6;
		return `width:${w}px;height:${h}px;transform: translate3d(${cx - w / 2}px, ${cy - h / 2}px, 0) rotateX(60deg) rotateZ(-40deg) translateZ(${(1 - i) * spread}px); opacity:${smooth(0.42, 0.62, q)}`;
	}

	onMount(() => {
		const mq = matchMedia('(min-width: 900px)');
		let raf = 0;
		const update = () => {
			raf = 0;
			if (!section) return;
			wide = mq.matches;
			vh = innerHeight;
			const scene = section.querySelector<HTMLElement>('.scene');
			sceneW = scene?.clientWidth ?? 800;
			const r = section.getBoundingClientRect();
			q = clamp01(-r.top / Math.max(1, section.offsetHeight - vh));
			if (!wide) {
				plateT = Array.from(section.querySelectorAll<HTMLElement>('.sw')).map((el) => {
					const b = el.getBoundingClientRect();
					return smooth(vh * 1.0, vh * 0.62, b.top);
				});
			}
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	});
</script>

<section class="output" class:pinned bind:this={section} aria-labelledby="k5-out-title">
	<span class="anchor" id="projects"></span>
	<div class="pin">
		<div class="text">
			<p class="mark" id="software"><span class="n">08</span><span class="rule" aria-hidden="true"></span>Output · Software</p>
			<h2 id="k5-out-title">Open tools, assembled in public.</h2>
			<p class="lede">
				Four open-source packages from the lab. Each one has its documentation at bet-lab.github.io.
			</p>
			<div class="proj-note" style:opacity={pinned ? smooth(0.45, 0.65, q) : 1}>
				<p class="mark"><span class="n">09</span><span class="rule" aria-hidden="true"></span>Output · Projects</p>
				<p class="proj-line">Research projects stay as outlines until they are public.</p>
				<p class="tag">Placeholder</p>
			</div>
		</div>

		<div class="scene">
			<ul class="plates" aria-label="Open-source software">
				{#each software as name, i (name)}
					<li class="sw" style={plateStyle(i)} style:width={pinned ? `${pw}px` : undefined} style:height={pinned ? `${ph}px` : undefined}>
						<a href="https://bet-lab.github.io/{name}/">
							<span class="top"><span class="pill">Open source</span><span class="idx">0{i + 1}</span></span>
							<span class="art" aria-hidden="true">
								{#if glyphOf[i]}
									<TopicGlyph topic={glyphOf[i] as TopicId} tone="dark" size={132} />
								{:else}
									<svg width="132" height="87" viewBox="0 0 64 42">
										{#each Array.from({ length: 60 }, (_, k) => k) as k (k)}
											<circle
												cx={4 + (k % 12) * 5}
												cy={6 + Math.floor(k / 12) * 7}
												r="1.4"
												fill={k % 7 === 3 ? '#ff5a2a' : '#ece8dc'}
												opacity={k % 7 === 3 ? 1 : 0.6}
											/>
										{/each}
									</svg>
								{/if}
							</span>
							<span class="name">{name}</span>
							<span class="url">bet-lab.github.io/{name} ↗</span>
						</a>
					</li>
				{/each}
			</ul>
			<ul class="projects" aria-label="Projects (placeholder)">
				{#each [0, 1, 2] as i (i)}
					<li class="proj" style={projStyle(i)}>
						<span>Project 0{i + 1}</span>
						<span class="tag">Placeholder</span>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<style>
	.output {
		position: relative;
		background: var(--k5-ink);
		color: var(--k5-chalk);
		padding: 120px var(--k5-gutter) 120px;
	}
	.output.pinned {
		height: 220vh;
		padding: 0;
	}
	.anchor {
		position: absolute;
		top: 0;
	}
	.pinned .pin {
		position: sticky;
		top: 0;
		height: 100vh;
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		overflow: hidden;
	}
	.text {
		position: relative;
		z-index: 2;
		align-self: center;
		padding-left: var(--k5-gutter);
		max-width: 560px;
	}
	.mark {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 20px;
		font: 400 11px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-mute);
		scroll-margin-top: 100px;
	}
	.mark .n {
		color: var(--k5-chalk);
	}
	.mark .rule {
		width: 32px;
		height: 1px;
		background: var(--k5-rule-strong);
	}
	h2 {
		margin: 0;
		font: 400 clamp(32px, 3.9vw, 56px) / 1.08 var(--k5-sans);
		letter-spacing: -0.02em;
	}
	.lede {
		margin: 20px 0 0;
		max-width: 38ch;
		font: 400 16px/1.55 var(--k5-sans);
		color: var(--k5-mute);
	}
	.proj-note {
		margin-top: 56px;
		padding-top: 22px;
		border-top: 1px solid var(--k5-rule);
	}
	.proj-line {
		margin: 0 0 12px;
		max-width: 30ch;
		font: 400 clamp(18px, 1.5vw, 22px) / 1.3 var(--k5-sans);
	}
	.tag {
		display: inline-block;
		margin: 0;
		padding: 4px 9px;
		border: 1px dashed currentColor;
		border-radius: 999px;
		font: 400 10px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}

	.scene {
		position: relative;
		perspective: 1800px;
		perspective-origin: 50% 40%;
	}
	.plates,
	.projects {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.pinned .plates,
	.pinned .projects {
		position: absolute;
		inset: 0;
		transform-style: preserve-3d;
	}
	.sw {
		background: linear-gradient(180deg, #171a1c, #121416);
		border: 1px solid rgba(236, 232, 220, 0.14);
		border-radius: 10px;
		box-shadow:
			inset 0 1px 0 rgba(236, 232, 220, 0.06),
			0 30px 60px -30px rgba(0, 0, 0, 0.9);
		transform-origin: 50% 50%;
	}
	.pinned .sw {
		position: absolute;
		left: 0;
		top: 0;
		backface-visibility: hidden;
		will-change: transform;
	}
	.sw a {
		display: grid;
		grid-template-rows: auto 1fr auto auto;
		height: 100%;
		padding: 16px 18px;
		box-sizing: border-box;
		color: inherit;
		text-decoration: none;
	}
	.sw a:hover .name {
		color: var(--k5-amber);
	}
	.sw a:focus-visible {
		outline: 2px solid var(--k5-amber);
		outline-offset: 4px;
		border-radius: 10px;
	}
	.top {
		display: flex;
		justify-content: space-between;
		font: 400 10px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.pill {
		padding: 4px 8px;
		border: 1px solid var(--k5-rule);
		border-radius: 999px;
	}
	.art {
		display: grid;
		place-items: center;
		min-height: 80px;
	}
	.name {
		font: 500 clamp(17px, 1.3vw, 20px) / 1.1 var(--k5-sans);
		letter-spacing: -0.005em;
		transition: color 0.2s;
	}
	.url {
		margin-top: 6px;
		font: 400 11px/1.2 var(--k5-mono);
		color: var(--k5-mute);
	}
	.proj {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 14px;
		box-sizing: border-box;
		border: 1px dashed rgba(236, 232, 220, 0.4);
		border-radius: 10px;
		background: repeating-linear-gradient(135deg, transparent 0 9px, rgba(236, 232, 220, 0.07) 9px 10px);
		font: 400 10.5px/1 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.pinned .proj {
		position: absolute;
		left: 0;
		top: 0;
		transform-origin: 50% 50%;
	}
	.proj .tag {
		align-self: flex-start;
	}

	/* Flow layout: phones, reduced motion */
	.output:not(.pinned) .text {
		padding-left: 0;
		margin-bottom: 48px;
	}
	.output:not(.pinned) .plates {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 16px;
	}
	.output:not(.pinned) .sw {
		height: 230px;
		transform-origin: 50% 100%;
	}
	.output:not(.pinned) .projects {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 10px;
		margin-top: 28px;
	}
	.output:not(.pinned) .proj {
		height: 96px;
		transform: perspective(600px) rotateX(38deg);
		transform-origin: 50% 100%;
	}
	.output:not(.pinned) .proj-note {
		margin-top: 36px;
	}
	@media (prefers-reduced-motion: reduce) {
		.output:not(.pinned) .proj {
			transform: none;
		}
	}
</style>
