<script lang="ts">
	// The person the programme means to raise, before the building once it is done: the same place as the print
	// above, the scaffold gone and the lamps on, and one who drew it standing there with the roll of tracing
	// paper. The picture turns from the one to the other once, slowly.
	import Lines from '../walk/Lines.svelte';
	import { to } from '../site.js';
	import Plate from './Plate.svelte';
	import { PERSON, mine } from './copy.js';
	import { drawn } from './drawn.js';
</script>

<section class="person" aria-labelledby="about-person">
	<div class="stage" use:drawn={0.5}>
		<Plate fx={0.8} fy={0.42} cut={330} top={46}>
			<img class="whole" src={mine('work-d')} alt="" width="2560" height="1440" loading="lazy" decoding="async" />
			<img class="cut" src={mine('work-p')} alt="" width="1080" height="1350" loading="lazy" decoding="async" />
			<img class="whole done" src={mine('done-d')} alt={PERSON.alt} width="2560" height="1440" loading="lazy" decoding="async" />
			<img class="cut done" src={mine('done-p')} alt={PERSON.alt} width="1080" height="1350" loading="lazy" decoding="async" />
		</Plate>
		<div class="shade"></div>
	</div>
	<div class="say">
		<h2 id="about-person"><span class="key">{PERSON.head}</span><Lines lines={PERSON.line} /></h2>
		<p>
			{#each PERSON.next as n (n.path)}<a class="under" href={to(n.path)}>{n.label}</a>{/each}
		</p>
	</div>
</section>

<style>
	.person {
		position: relative;
		display: grid;
		background: var(--ground);
		color: var(--ink);
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
	}
	.person > * {
		grid-area: 1 / 1;
	}
	.stage {
		position: relative;
		height: calc(100svh - var(--head-h));
		min-height: max(580px, 100vw / 2.3);
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(70% 92% at 2% 94%, rgb(7 12 19 / 0.9), rgb(7 12 19 / 0.7) 40%, rgb(7 12 19 / 0) 76%);
	}
	.say {
		position: relative;
		z-index: 1;
		align-self: end;
		padding: 0 0 clamp(40px, 8svh, 76px) var(--side);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	.key {
		display: block;
		margin-bottom: 14px;
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.5;
		color: rgb(238 240 242 / 0.86);
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
	}
	p {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 32px;
		margin-top: 26px;
	}
	.say .under {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		text-decoration-color: var(--glow);
	}
	.person .say .under:hover {
		color: var(--glow);
		text-decoration-color: var(--glow);
	}
	:global(.about-wait) :global(.done) {
		opacity: 0;
	}
	:global(.about-in) :global(.done) {
		opacity: 1;
		transition: opacity 3600ms ease-in-out 500ms;
	}
	@media (max-aspect-ratio: 3/2) {
		.stage {
			height: auto;
			min-height: 0;
			aspect-ratio: 16 / 9;
		}
		.shade {
			display: none;
		}
		.say {
			grid-area: 2 / 1;
			padding: 28px var(--side) 64px;
			text-shadow: none;
		}
		.key {
			color: var(--ink-3);
		}
	}
	@media (max-width: 720px) and (orientation: portrait) {
		.stage {
			aspect-ratio: 1 / 1.1;
		}
	}
</style>
