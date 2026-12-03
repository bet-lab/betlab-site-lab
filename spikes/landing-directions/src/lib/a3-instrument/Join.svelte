<script lang="ts">
	// Join and footer. One luminous trace runs across the section and settles into a reticle around
	// the invitation; below it the footer holds the remaining menu targets.
	import { lab, nav, join } from '#lib/content.js';
	import { inview } from './inview.js';

	let { reduced }: { reduced: boolean } = $props();
	let seen = $state(false);
	const on = $derived(seen || reduced);
	const later = nav.filter((n) => ['people', 'news', 'blog'].includes(n.id));

	// A trace that wanders a little, then runs flat into the reticle (viewBox 1200 × 160).
	const trace = Array.from({ length: 121 }, (_, i) => {
		const x = i * 10;
		const t = x / 1200;
		const amp = 26 * (1 - t) ** 1.6;
		const y = 80 - amp * Math.sin(t * 22) * Math.cos(t * 7 + 0.4);
		return `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
	}).join(' ');
</script>

<section id="join" class="join" class:on aria-labelledby="join-title" {@attach inview(() => (seen = true))}>
	<div class="inner">
		<svg class="trace" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
			<path class="halo" d={trace} pathLength="1" />
			<path class="core" d={trace} pathLength="1" />
		</svg>
		<div class="invite">
			<span class="ret" aria-hidden="true"></span>
			<p class="eyebrow"><span class="num">07</span> {join.en}</p>
			<h2 id="join-title">Work on these questions with us.</h2>
			<p class="support">
				Students and researchers who want to model, forecast and control the energy of buildings and cities are welcome
				to get in touch.
			</p>
			<div class="actions">
				<a class="btn primary" href="#join" aria-describedby="join-ph">Get in touch</a>
				<a class="btn secondary" href="#research">Read the research</a>
			</div>
			<p id="join-ph" class="ph">Contact details · placeholder</p>
		</div>
	</div>
</section>

<footer class="foot">
	<div class="finner">
		<div class="id">
			<p class="wordmark">{lab.name}</p>
			<p class="line">{lab.fullName}</p>
			<p class="line">{lab.school}, {lab.university}</p>
			<p class="line">{lab.city}</p>
			<p class="line ko" id="ko" lang="ko">{lab.nameKo} · {lab.universityKo}</p>
		</div>
		<div class="dest">
			<p class="note">Not built in this study</p>
			<ul>
				{#each later as item (item.id)}
					<li id={item.id}>{item.en}</li>
				{/each}
			</ul>
		</div>
	</div>
</footer>

<style>
	.join {
		position: relative;
		z-index: 2;
		background: radial-gradient(60% 70% at 50% 60%, rgba(22, 30, 40, 0.7), rgba(5, 8, 11, 0)), var(--a-canvas);
		border-top: 1px solid var(--a-rule);
		overflow: hidden;
	}
	.inner {
		position: relative;
		box-sizing: border-box;
		max-width: 1546px;
		min-height: 88svh;
		margin: 0 auto;
		padding: 120px 64px;
		display: grid;
		place-items: center;
	}
	.trace {
		position: absolute;
		left: 0;
		right: 0;
		top: 50%;
		width: 100%;
		height: 160px;
		transform: translateY(-50%);
	}
	path {
		fill: none;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 2.2s cubic-bezier(0.22, 0.61, 0.36, 1);
	}
	.on path {
		stroke-dashoffset: 0;
	}
	.core {
		stroke: #a9c4ff;
		stroke-width: 1.25;
		vector-effect: non-scaling-stroke;
	}
	.halo {
		stroke: #a9c4ff;
		stroke-width: 7;
		opacity: 0.1;
		vector-effect: non-scaling-stroke;
	}
	.invite {
		position: relative;
		max-width: 520px;
		padding: 40px 44px 36px;
		text-align: center;
		background: rgba(5, 8, 11, 0.86);
		border: 1px solid var(--a-rule);
		border-radius: 7px;
		opacity: 0;
		transform: translateY(12px);
		transition:
			opacity 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) 0.9s,
			transform 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) 0.9s;
	}
	.on .invite {
		opacity: 1;
		transform: none;
	}
	.ret {
		position: absolute;
		left: 50%;
		top: -9px;
		width: 18px;
		height: 18px;
		margin-left: -9px;
		box-sizing: border-box;
		border: 1px dashed rgba(226, 230, 233, 0.7);
		border-radius: 50%;
		background: var(--a-canvas);
	}
	.ret::after {
		content: '';
		position: absolute;
		left: 7px;
		top: 7px;
		width: 2px;
		height: 2px;
		border-radius: 50%;
		background: var(--a-heat);
	}
	.eyebrow {
		margin: 0 0 14px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	.num {
		color: var(--a-heat);
		margin-right: 8px;
	}
	h2 {
		margin: 0;
		font: 400 36px/42px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
	}
	.support {
		margin: 14px auto 0;
		max-width: 403px;
		font: 400 16px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	.actions {
		display: flex;
		justify-content: center;
		gap: 8px;
		margin-top: 28px;
	}
	.btn {
		display: inline-flex;
		align-items: center;
		height: 36px;
		box-sizing: border-box;
		padding: 6px 16px;
		font: 400 14px/24px var(--a-sans);
		border-radius: 48px;
		text-decoration: none;
		transition: background 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.btn.primary {
		font-weight: 500;
		color: var(--a-canvas);
		background: var(--a-text);
	}
	.btn.primary:hover {
		background: #fff;
	}
	.btn.secondary {
		color: var(--a-text);
		background: rgba(255, 255, 255, 0.05);
		box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07);
	}
	.btn.secondary:hover {
		background: rgba(255, 255, 255, 0.1);
	}
	.ph {
		margin: 12px 0 0;
		font: 400 11px/16px var(--a-mono);
		letter-spacing: 0.04em;
		color: var(--a-muted);
	}

	.foot {
		position: relative;
		z-index: 2;
		border-top: 1px solid var(--a-rule);
		background: var(--a-canvas);
	}
	.finner {
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 64px 64px 96px;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 48px;
	}
	.foot p {
		margin: 0;
	}
	.wordmark {
		margin-bottom: 16px !important;
		font: 500 19px/1 var(--a-sans);
		color: var(--a-text);
	}
	.line {
		font: 400 14px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	.ko {
		margin-top: 8px !important;
		color: var(--a-muted);
	}
	.note {
		margin-bottom: 12px !important;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	ul {
		display: flex;
		gap: 24px;
		margin: 0;
		padding: 0;
		list-style: none;
		font: 400 14px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	@media (max-width: 719px) {
		.inner {
			padding: 88px 16px;
			min-height: 80svh;
		}
		.invite {
			padding: 32px 20px 28px;
		}
		h2 {
			font-size: 28px;
			line-height: 34px;
		}
		.finner {
			grid-template-columns: 1fr;
			padding: 56px 16px 96px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		path,
		.invite {
			transition: none;
		}
	}
</style>
