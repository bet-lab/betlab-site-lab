<script lang="ts">
	// The five buildings of the landing's walk, before and after, one at a time: the picture after the
	// work laid over the picture before, cut at a line the visitor moves — by dragging the picture,
	// or with the slider under it (the keys move it too). The building's names above choose which.
	import { SCENES } from './walk/copy.js';
	import { walk } from './site.js';

	let at = $state(0);
	let cut = $state(50);
	let frame = $state<HTMLDivElement>();
	let width = $state(280);
	// Reserve the label, its inner padding and the inset from the edge of the photograph.
	const tagSpace = 96;
	/** the one pointer that holds the divider; a second finger does not take it */
	let holder: number | null = null;
	let tabs: HTMLButtonElement[] = $state([]);

	const s = $derived(SCENES[at]);
	const pic = (i: number, when: 'b' | 'a', dir: 'd' | 'p') => walk(`${dir}/h${i + 1}${when}.webp`);

	function pick(i: number) {
		at = i;
		cut = 50;
	}

	/** arrow keys move between the buildings, Home and End to the ends */
	function key(e: KeyboardEvent, i: number) {
		if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		const n = SCENES.length;
		const next = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 } as Record<string, number>)[e.key];
		if (next === undefined) return;
		e.preventDefault();
		const j = (next + n) % n;
		pick(j);
		tabs[j]?.focus();
	}

	function follow(e: PointerEvent) {
		if (!frame) return;
		const r = frame.getBoundingClientRect();
		cut = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
	}
</script>

<div class="cmp" id="compare">
	<div class="names" role="tablist" aria-label="건물">
		{#each SCENES as b, i (b.building)}
			<button
				type="button"
				role="tab"
				id="cmp-tab-{i}"
				aria-selected={i === at}
				aria-controls="cmp-frame"
				tabindex={i === at ? 0 : -1}
				bind:this={tabs[i]}
				onclick={() => pick(i)}
				onkeydown={(e) => key(e, i)}>{b.building}</button
			>
		{/each}
	</div>
	<div
		class="frame"
		id="cmp-frame"
		role="tabpanel"
		aria-labelledby="cmp-tab-{at}"
		tabindex="-1"
		bind:this={frame}
		bind:clientWidth={width}
		onpointerdown={(e) => {
			if (holder !== null) return;
			holder = e.pointerId;
			frame?.setPointerCapture(e.pointerId);
			follow(e);
		}}
		onpointermove={(e) => e.pointerId === holder && follow(e)}
		onpointerup={(e) => {
			if (e.pointerId === holder) holder = null;
		}}
		onpointercancel={(e) => {
			if (e.pointerId === holder) holder = null;
		}}
	>
		<!-- two pictures per moment, one for each screen: a <picture> holds on to a page left behind -->
		<img class="before wide" src={pic(at, 'b', 'd')} alt={s.alt} aria-hidden={cut === 100} draggable="false" decoding="async" loading="lazy" />
		<img class="before tall" src={pic(at, 'b', 'p')} alt={s.alt} aria-hidden={cut === 100} draggable="false" decoding="async" loading="lazy" />
		<img class="after wide" src={pic(at, 'a', 'd')} alt={s.altAfter} aria-hidden={cut === 0} draggable="false" decoding="async" loading="lazy" style:clip-path="inset(0 {100 - cut}% 0 0)" />
		<img class="after tall" src={pic(at, 'a', 'p')} alt={s.altAfter} aria-hidden={cut === 0} draggable="false" decoding="async" loading="lazy" style:clip-path="inset(0 {100 - cut}% 0 0)" />
		{#if cut > 0 && cut < 100}
			<span class="line" style:left="{cut}%" aria-hidden="true"></span>
		{/if}
		{#if (width * cut) / 100 >= tagSpace}
			<span class="tag a" aria-hidden="true">고친 뒤</span>
		{/if}
		{#if (width * (100 - cut)) / 100 >= tagSpace}
			<span class="tag b" aria-hidden="true">고치기 전</span>
		{/if}
	</div>
	<label class="slide">
		<span class="sr">고친 뒤의 모습이 보이는 만큼</span>
		<input type="range" min="0" max="100" step="1" bind:value={cut} aria-valuetext="고친 뒤 {cut}%" />
	</label>
	<div class="said">
		<h3>{s.building}</h3>
		<p>{s.change.d.join(' ')}</p>
	</div>
</div>

<style>
	.names {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 20px;
	}
	.names button {
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
		background: none;
		border: 1px solid var(--paper-rule);
		min-height: 38px;
		padding: 0 16px;
		cursor: pointer;
		transition: border-color 160ms ease, color 160ms ease;
	}
	.names button:hover {
		border-color: var(--paper-ink-3);
		color: var(--paper-ink);
	}
	.names button[aria-selected='true'] {
		background: var(--paper-ink);
		border-color: var(--paper-ink);
		color: var(--paper);
	}
	.frame {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--ground-2);
		cursor: ew-resize;
		touch-action: pan-y;
		user-select: none;
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.tall {
		display: none;
	}
	@media (max-width: 720px) {
		.wide {
			display: none;
		}
		.tall {
			display: block;
		}
	}
	.line {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 1px;
		background: var(--paper);
		box-shadow: 0 0 0 0.5px rgb(0 0 0 / 0.2);
		pointer-events: none;
	}
	.tag {
		position: absolute;
		top: 16px;
		padding: 4px 10px;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--ink);
		background: rgb(11 20 32 / 0.82);
		pointer-events: none;
	}
	.tag.a {
		left: 16px;
	}
	.tag.b {
		right: 16px;
	}
	.slide {
		display: block;
		margin-top: 14px;
	}
	input[type='range'] {
		width: 100%;
		accent-color: var(--lamp-deep);
		margin: 0;
		display: block;
		cursor: ew-resize;
		min-height: 44px;
	}
	.said {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: clamp(20px, 3vw, 48px);
		margin-top: 20px;
		align-items: baseline;
	}
	.said h3 {
		font-size: 20px;
	}
	.said p {
		color: var(--paper-ink-2);
		max-width: 36em;
	}
	@media (pointer: coarse) {
		.names button {
			min-height: 44px;
		}
	}
	@media (max-width: 720px) {
		.names {
			gap: 6px;
			margin-bottom: 14px;
		}
		.names button {
			min-height: 44px;
			padding-inline: 12px;
		}
		.frame {
			aspect-ratio: 4 / 5;
		}
		.said {
			grid-template-columns: minmax(0, 1fr);
			gap: 6px;
		}
	}
	@media (max-width: 500px) {
		.names {
			display: grid;
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
		.names button {
			grid-column: span 2;
			padding-inline: 3px;
		}
		.names button:nth-last-child(-n+2) {
			grid-column: span 3;
		}
	}
</style>
