<script lang="ts">
	// The faculty, by major, paired with the parts of the building. On a wide screen the two majors stand side
	// by side and a line under them reads out the person or the part in hand; on a phone the cards run
	// sideways under the drawing, each with its own courses.
	import type { Member } from '../../about/facts.js';
	import { zoneOf, zonesOf, type ZoneKey } from './building.js';
	import { E, bind } from './copy.js';

	let {
		faculty,
		role,
		hint,
		phone = false,
		member = null,
		pinned = null,
		zone = null,
		onhover,
		onpin,
		onclear
	}: {
		faculty: Member[];
		/** the director's role, put after their name */
		role: string;
		/** how to use the list, read out while nothing is in hand */
		hint: string;
		phone?: boolean;
		/** the person whose parts are lit (hovered or pinned) */
		member?: number | null;
		pinned?: number | null;
		/** the part pressed on the drawing */
		zone?: ZoneKey | null;
		onhover?: (i: number | null) => void;
		onpin?: (i: number) => void;
		onclear?: () => void;
	} = $props();

	const majors = $derived([...new Set(faculty.map((m) => m.major))]);
	const zones = $derived(faculty.map((m) => zonesOf(m)));
	const lit = (i: number) => (member !== null ? member === i : zone !== null ? zones[i].includes(zone) : false);
	const any = $derived(member !== null || zone !== null);
	/** one item held on one line */
	const hold = (s: string) => s.replaceAll(' ', '\u00a0');
	/** items each held on one line, the line free to break after the dots between them */
	const list = (items: string[]) => items.map(hold).join('\u00a0· ');
	const partsOf = (i: number) => zones[i].map((k) => hold(zoneOf(k).label)).join(', ');
	/** a major's name with its dot spaced, as the page writes it */
	const majorName = (m: string) => m.replace(/\s*·\s*/g, ' · ');
	const fieldsOf = (m: Member) => list(m.fields);

	/** what the line under the list reads out */
	const readout = $derived.by(() => {
		if (member !== null) {
			const m = faculty[member];
			return { head: `${m.name} ${m.title}`, parts: partsOf(member), teaches: m.teaches ?? [] };
		}
		if (zone !== null) {
			const names = faculty.filter((_, i) => zones[i].includes(zone!)).map((m) => m.name);
			return { head: zoneOf(zone).label, parts: names.join(', '), teaches: [] };
		}
		return null;
	});
</script>

<div class="fac" class:phone class:any>
	{#if phone}
		<p class="hint">{hint}</p>
		<ul class="cards">
			{#each faculty as m, i (m.name)}
				<li class:lit={lit(i)} class={majors.indexOf(m.major) === 0 ? 'tech' : 'space'}>
					<button type="button" aria-pressed={pinned === i} onclick={() => onpin?.(i)}>
						<span class="major">{bind(majorName(m.major))}</span>
						<span class="who"><span class="name">{m.name}</span><span class="title">{m.title}</span></span>
						{#if m.director}<span class="role">{role}</span>{/if}
						<span class="fields">{fieldsOf(m)}</span>
						<span class="parts">{partsOf(i)}</span>
						{#if m.teaches?.length}
							<span class="teaches"><span class="tl">{E.teaches}</span>{list(m.teaches)}</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="readout" aria-live="polite">
			{#if !readout}
				<p class="hint">{hint}</p>
			{:else}
				<p class="rh">
					<span>{readout.head}</span>
					{#if pinned !== null || zone !== null}
						<button type="button" class="clear under" onclick={() => onclear?.()}>{E.facultyAll}</button>
					{/if}
				</p>
				<p class="rp">{readout.parts}</p>
				{#if readout.teaches.length}
					<p class="rt"><span class="tl">{E.teaches}</span>{list(readout.teaches)}</p>
				{/if}
			{/if}
		</div>
		<div class="cols">
			{#each majors as mj, k (mj)}
				<section class={k === 0 ? 'tech' : 'space'}>
					<h3>{bind(majorName(mj))}</h3>
					<ul>
						{#each faculty as m, i (m.name)}
							{#if m.major === mj}
								<li class:lit={lit(i)}>
									<button
										type="button"
										aria-pressed={pinned === i}
										onpointerenter={(e) => e.pointerType === 'mouse' && onhover?.(i)}
										onpointerleave={(e) => e.pointerType === 'mouse' && onhover?.(null)}
										onfocus={() => onhover?.(i)}
										onblur={() => onhover?.(null)}
										onclick={() => onpin?.(i)}
									>
										<span class="who">
											<span class="name">{m.name}</span><span class="title">{m.title}</span>
											{#if m.director}<span class="role">{role}</span>{/if}
										</span>
										<span class="fields">{fieldsOf(m)}</span>
									</button>
								</li>
							{/if}
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	{/if}
</div>

<style>
	.fac {
		--c-tech: #2d4b70;
		--c-space: #8d4f27;
	}
	button {
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		text-align: left;
		cursor: pointer;
	}
	.cols {
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: clamp(16px, 2vw, 28px);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		line-height: 1.5;
		padding-bottom: 8px;
		margin-bottom: 4px;
		border-bottom: 2px solid currentColor;
	}
	.tech h3 {
		color: var(--c-tech);
	}
	.space h3 {
		color: var(--c-space);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.cols li button {
		display: block;
		width: 100%;
		padding: 7px 0 8px;
		border-bottom: 1px solid var(--paper-rule);
		transition: opacity 200ms ease;
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 6px;
	}
	.name {
		font-size: 15px;
		font-weight: var(--fw-item);
		color: var(--paper-ink);
	}
	.title {
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.role {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.fields {
		display: block;
		margin-top: 2px;
		font-size: 13px;
		line-height: 1.5;
		color: var(--paper-ink-2);
		word-break: keep-all;
		text-wrap: pretty;
	}
	.any .cols li:not(.lit) button {
		opacity: 0.38;
	}
	.cols .tech li.lit .name {
		color: var(--c-tech);
	}
	.cols .space li.lit .name {
		color: var(--c-space);
	}
	.cols li.lit button {
		border-bottom-color: currentColor;
	}
	.readout {
		min-height: 6.6em;
		margin: 4px 0 18px;
		font-size: var(--fs-small);
		line-height: 1.6;
	}
	.hint {
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--paper-ink-3);
		margin-bottom: 12px;
	}
	.rh {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		font-weight: var(--fw-item);
		color: var(--paper-ink);
	}
	.rp {
		color: var(--paper-ink-2);
	}
	.rt,
	.teaches {
		color: var(--paper-ink-2);
	}
	.tl {
		display: block;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.clear {
		padding: 2px 0;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}

	/* the phone: cards running sideways under the drawing */
	.cards {
		display: flex;
		gap: 10px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		overscroll-behavior-x: contain;
		margin-inline: calc(-1 * var(--pad));
		padding: 4px var(--pad) 14px;
		scroll-padding-inline: var(--pad);
		scrollbar-width: thin;
	}
	.cards li {
		flex: 0 0 min(76vw, 280px);
		scroll-snap-align: start;
	}
	.cards button {
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
		height: 100%;
		box-sizing: border-box;
		padding: 14px 16px 16px;
		background: #f6f4ef;
		border: 1px solid var(--paper-rule);
		border-top: 3px solid currentColor;
		font-size: 13px;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.cards .tech button {
		color: var(--c-tech);
	}
	.cards .space button {
		color: var(--c-space);
	}
	.cards .major {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
	}
	.cards .fields,
	.cards .teaches {
		font-size: 13px;
	}
	.cards .parts {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
	}
	.cards li.lit button {
		background: #fff;
		border-color: currentColor;
	}
	.any .cards li:not(.lit) button {
		opacity: 0.55;
	}
</style>
