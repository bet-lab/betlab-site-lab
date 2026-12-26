<script lang="ts">
	// The courses one had before one comes in: those of the first round, some of which count, the core ones, which change what is
	// asked for, and the general ones. None of them comes onto the way again. Pressed, a course is hatched, as what stands already
	// is on a drawing.
	import CourseName from '../CourseName.svelte';
	import Phrases from '../Phrases.svelte';
	import type { Programme } from '../programme.js';
	import { asksBefore, choice, hadBefore, toggle } from './choice.svelte.js';
	import { MAP } from './copy.js';
	import { itemsOf } from './planner.js';

	let { plan }: { plan: Programme } = $props();
	const own = $derived(itemsOf(plan, choice.major));
	const rows = $derived((['base', 'general', 'core'] as const).map((kind) => ({ kind, of: own.filter((i) => i.kind === kind) })));
	const on = $derived(asksBefore());
</script>

<div class="fold" class:on inert={!on}>
	<fieldset>
		<legend><Phrases of={MAP.before} /></legend>
		{#each rows as { kind, of } (kind)}
			<div class="row {kind}" role="group" aria-labelledby="had-{kind}">
				<span class="kind" id="had-{kind}">{MAP.kinds[kind]}</span>
				<ul>
					{#each of as i (i.id)}
						<li>
							<label>
								<input type="checkbox" checked={hadBefore().has(i.id)} onchange={() => toggle(i.id)} />
								<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path class="box" d="M1.5 1.5h13v13h-13z" /><path class="v" pathLength="1" d="M4 8.4l3 3 5.4-6.6" /></svg>
								<span><CourseName of={i.name} /></span>
							</label>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</fieldset>
</div>

<style>
	.fold {
		display: grid;
		grid-template-rows: 0fr;
		visibility: hidden;
		transition:
			grid-template-rows 0.5s cubic-bezier(0.3, 0.1, 0.16, 1),
			visibility 0s 0.5s;
	}
	.fold.on {
		grid-template-rows: 1fr;
		visibility: visible;
		transition: grid-template-rows 0.5s cubic-bezier(0.3, 0.1, 0.16, 1);
	}
	fieldset {
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		padding: 0;
	}
	.row:last-child {
		margin-bottom: 18px;
	}
	.row {
		display: grid;
		grid-template-columns: 104px 1fr;
		margin-top: 3px;
		font-size: 15px;
		line-height: 1.32;
		letter-spacing: -0.012em;
	}
	.base {
		--c: #cfc8b9;
		--much: 46%;
		margin-top: 10px;
	}
	.general {
		--c: #e6bd93;
		--much: 42%;
	}
	.core {
		--c: var(--lamp-deep);
		--much: 22%;
	}
	/* on one line with the first of its courses */
	.kind {
		font-weight: var(--fw-item);
		line-height: 52px;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 3px;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	label {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		height: 100%;
		min-height: 52px;
		box-sizing: border-box;
		padding: 6px 10px 6px 12px;
		background-color: color-mix(in srgb, var(--c) var(--much), var(--paper));
		color: var(--paper-ink);
		cursor: pointer;
		transition: background-color 0.3s;
	}
	label:has(:checked) {
		background-color: var(--paper);
		background-image: repeating-linear-gradient(135deg, rgb(43 48 55 / 0.27) 0 1px, transparent 1px 6px);
	}
	label:has(:checked) span {
		font-weight: var(--fw-item);
	}
	label:has(:focus-visible) {
		outline: 2px solid var(--ring, currentColor);
		outline-offset: -2px;
	}
	input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
	svg {
		flex: none;
		fill: none;
		stroke: var(--paper-ink-2);
		stroke-width: 1.4;
	}
	.box {
		fill: var(--paper);
	}
	.v {
		stroke: var(--paper-ink);
		stroke-width: 2.2;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 0.22s;
	}
	:checked + svg .v {
		stroke-dashoffset: 0;
	}
	@media (hover: hover) {
		label:hover svg {
			stroke: var(--paper-ink);
		}
	}
	@media (max-width: 960px) {
		.row {
			display: block;
		}
		.row + .row {
			margin-top: 14px;
		}
		.kind {
			display: block;
			margin-bottom: 6px;
			line-height: inherit;
		}
		ul {
			grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.fold,
		.fold.on,
		label,
		.v {
			transition: none;
		}
	}
</style>
