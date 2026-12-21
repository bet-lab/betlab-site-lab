<script lang="ts">
	// What the school has built up, laid as the ground under the building: a band of years, and in it the
	// layers of work — research running across its years, the teaching and advising, the seminars and talks
	// of each year, the students' prizes. A year is pressed to open what was done in it. On a phone the years
	// run down the page instead, each opening in place.
	import type { Private } from '../../about/facts.js';
	import { E, bind } from './copy.js';

	let { data }: { data: Private } = $props();

	type Kind = 'research' | 'track' | 'seminar' | 'award';
	type Item = { kind: Kind; from: number; to: number; title: string; sub: string; lead?: boolean };

	const span = (s: string): [number, number] | null => {
		const r = s.match(/(\d{4})\s*[–-]\s*(\d{4})/);
		if (r) return [+r[1], +r[2]];
		const one = s.match(/^\s*(\d{4})\s*$/);
		return one ? [+one[1], +one[1]] : null;
	};

	const items: Item[] = (() => {
		const out: Item[] = [];
		for (const r of data.research) {
			const s = span(r.period);
			if (s) out.push({ kind: 'research', from: s[0], to: s[1], title: r.title, sub: `${r.funder} · ${r.role}`, lead: r.role === E.record.lead });
		}
		for (const t of data.track) {
			const s = span(t.year);
			if (s) out.push({ kind: 'track', from: s[0], to: s[1], title: t.title, sub: t.detail });
			else
				for (const y of t.year.match(/\d{4}/g) ?? [])
					out.push({ kind: 'track', from: +y, to: +y, title: t.title, sub: t.detail });
		}
		for (const s of data.seminars)
			out.push({ kind: 'seminar', from: s.year, to: s.year, title: s.title, sub: [s.kind, s.by, s.host].filter(Boolean).join(' · ') });
		for (const a of data.awards) out.push({ kind: 'award', from: a.year, to: a.year, title: a.title, sub: a.theme });
		return out;
	})();
	/** the advising with no year, listed with the transfers and the patent */
	const undated = $derived(data.track.filter((t) => !/\d{4}/.test(t.year)));

	const y0 = Math.min(...items.map((i) => i.from));
	const y1 = Math.max(...items.map((i) => i.to));
	const years = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
	/** the latest year with a seminar, a talk or a prize in it: the one open at first */
	const latest = Math.max(...items.filter((i) => i.kind === 'seminar' || i.kind === 'award').map((i) => i.to));
	let year = $state(latest);

	const inYear = (y: number) => items.filter((i) => i.from <= y && y <= i.to);
	const KINDS: Kind[] = ['research', 'track', 'seminar', 'award'];
	const byKind = (y: number) => KINDS.map((k) => ({ k, list: inYear(y).filter((i) => i.kind === k) })).filter((g) => g.list.length);
	const count = (y: number, k: Kind) => inYear(y).filter((i) => i.kind === k).length;

	/** research in lanes, so no two bands overlap */
	const lanes: Item[][] = (() => {
		const out: Item[][] = [];
		const sorted = items.filter((i) => i.kind === 'research').sort((a, b) => a.from - b.from || b.to - a.to);
		for (const it of sorted) {
			const lane = out.find((l) => l[l.length - 1].to < it.from);
			if (lane) lane.push(it);
			else out.push([it]);
		}
		return out;
	})();
	const trackBands = items.filter((i) => i.kind === 'track');
	const col = (y: number) => y - y0 + 1;

	/** the strata lines between the layers: soft waves, the ground's own */
	const waveD = (seed: number) => {
		let d = 'M0 6';
		for (let i = 0; i < 12; i++) {
			const x = ((i + 1) / 12) * 1000;
			const c = x - 1000 / 24;
			d += ` Q${c.toFixed(1)} ${(6 + (i % 2 ? 3.4 : -3.4) * (0.7 + ((seed * (i + 3)) % 5) / 10)).toFixed(1)} ${x.toFixed(1)} 6`;
		}
		return d;
	};

	let open = $state<number | null>(latest);
	/** the phone's list runs down from the latest year something began or happened; the years after it hold
	 *  only the tails of running projects, whose spans each entry already gives */
	const begun = Math.max(...items.map((i) => i.from));
	const down = years.filter((y) => y <= begun).reverse();
</script>

<div class="strata" style:--n={years.length}>
	<!-- wide: the band of years, laid as the ground -->
	<div class="band" role="group" aria-label={E.record.yearHint}>
		<p class="hint">{E.record.yearHint}</p>
		<div class="grid">
			<div class="axis">
				{#each years as y (y)}
					<button
						type="button"
						class="yr num"
						class:on={year === y}
						aria-pressed={year === y}
						style:grid-column={col(y) + 1}
						onclick={() => (year = y)}>{y}</button
					>
				{/each}
			</div>
			<div class="cursor" style:--c={col(year) - 0.5} aria-hidden="true"></div>

			<div class="layer">
				<span class="lname">{E.record.research}</span>
				{#each lanes as lane, li (li)}
					<div class="lane">
						{#each lane as it (it.title)}
							<button
								type="button"
								class="res"
								class:lead={it.lead}
								class:on={it.from <= year && year <= it.to}
								style:grid-column="{col(it.from)} / {col(it.to) + 1}"
								title={it.title}
								aria-label="{it.title} {it.from}–{it.to}"
								onclick={() => (year = Math.min(Math.max(year, it.from), it.to))}
							></button>
						{/each}
					</div>
				{/each}
			</div>
			<svg class="wave" viewBox="0 0 1000 12" preserveAspectRatio="none" aria-hidden="true"><path d={waveD(3)} /></svg>

			<div class="layer">
				<span class="lname">{E.record.track}</span>
				<div class="lane">
					{#each trackBands as it, ti (ti)}
						<span class="trk" class:on={it.from <= year && year <= it.to} style:grid-column="{col(it.from)} / {col(it.to) + 1}"></span>
					{/each}
				</div>
			</div>
			<svg class="wave" viewBox="0 0 1000 12" preserveAspectRatio="none" aria-hidden="true"><path d={waveD(7)} /></svg>

			<div class="layer">
				<span class="lname">{E.record.seminar}</span>
				<div class="lane dots">
					{#each years as y (y)}
						{#if count(y, 'seminar')}
							<span class="pile" class:on={year === y} style:grid-column={col(y)}>
								{#each Array(count(y, 'seminar')) as _, i (i)}<i></i>{/each}
							</span>
						{/if}
					{/each}
				</div>
			</div>
			<svg class="wave" viewBox="0 0 1000 12" preserveAspectRatio="none" aria-hidden="true"><path d={waveD(11)} /></svg>

			<div class="layer">
				<span class="lname">{E.record.award}</span>
				<div class="lane dots">
					{#each years as y (y)}
						{#if count(y, 'award')}
							<span class="pile marks" class:on={year === y} style:grid-column={col(y)}>
								{#each Array(count(y, 'award')) as _, i (i)}<i></i>{/each}
							</span>
						{/if}
					{/each}
				</div>
			</div>
		</div>

		<div class="year" aria-live="polite">
			<p class="ynum num">{year}<span class="ys">{E.record.yearSuffix}</span></p>
			<div class="groups">
				{#each byKind(year) as g (g.k)}
					<section>
						<h3>{E.record[g.k]}</h3>
						<ul>
							{#each g.list as it (it.title + it.from)}
								<li>
									<span class="t">{bind(it.title)}</span>
									<span class="s">{bind(it.sub)}{#if it.from !== it.to}<span class="num">{`\u00a0· ${it.from}–${it.to}`}</span>{/if}</span>
								</li>
							{/each}
						</ul>
					</section>
				{/each}
			</div>
		</div>
	</div>

	<!-- phone: the years down the page, each opening in place -->
	<ol class="acc">
		{#each down as y (y)}
			{@const groups = byKind(y)}
			<li class:open={open === y}>
				<button type="button" aria-expanded={open === y} onclick={() => (open = open === y ? null : y)}>
					<span class="ay num">{y}</span>
					<span class="counts">
						{#each groups as g (g.k)}<span class="c c-{g.k}">{E.record[g.k]} <span class="num">{g.list.length}</span></span>{/each}
					</span>
				</button>
				{#if open === y}
					<div class="ain">
						{#each groups as g (g.k)}
							<section>
								<h3>{E.record[g.k]}</h3>
								<ul>
									{#each g.list as it (it.title + it.from)}
										<li>
											<span class="t">{bind(it.title)}</span>
											<span class="s">{bind(it.sub)}{#if it.from !== it.to}<span class="num">{`\u00a0· ${it.from}–${it.to}`}</span>{/if}</span>
										</li>
									{/each}
								</ul>
							</section>
						{/each}
					</div>
				{/if}
			</li>
		{/each}
	</ol>

	<!-- what has no year: the transfers, the patent, the advising -->
	<div class="rest">
		{#if data.transfers.length}
			<section>
				<h3>{E.record.transfer}</h3>
				<ul>
					{#each data.transfers as t (t.title)}
						<li><span class="t">{bind(t.title)}</span><span class="s">{t.to}</span></li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if data.patent}
			<section>
				<h3>{E.record.patent}</h3>
				<ul>
					<li><span class="t">{bind(data.patent.title)}</span><span class="s num">{data.patent.no}</span></li>
				</ul>
			</section>
		{/if}
		{#if undated.length}
			<section>
				<h3>{E.record.track}</h3>
				<ul>
					{#each undated as t (t.title)}
						<li><span class="t">{bind(t.title)}</span><span class="s">{t.detail}</span></li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
</div>

<style>
	.strata {
		--lab: 108px;
		--ink-r: #2d4b70;
	}
	button {
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
	}
	.hint {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		margin-bottom: 16px;
	}
	.grid {
		position: relative;
	}
	.axis {
		display: grid;
		grid-template-columns: var(--lab) repeat(var(--n), minmax(0, 1fr));
		border-bottom: 1.4px solid var(--pencil);
	}
	.yr {
		min-height: 40px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
		text-align: center;
		transition: color 160ms ease;
	}
	.yr:hover,
	.yr.on {
		color: var(--paper-ink);
	}
	.yr.on {
		font-weight: var(--fw-item);
	}
	/* the year in hand: a lamp-coloured line down through every layer */
	.cursor {
		position: absolute;
		top: 41px;
		bottom: 0;
		left: calc(var(--lab) + (100% - var(--lab)) * var(--c) / var(--n));
		border-left: 1.4px solid var(--lamp-deep);
		pointer-events: none;
		z-index: 1;
		transition: left 260ms cubic-bezier(0.3, 0.1, 0.2, 1);
	}
	.layer {
		position: relative;
		display: grid;
		row-gap: 6px;
		padding: 14px 0 14px var(--lab);
	}
	.lname {
		position: absolute;
		left: 0;
		top: 50%;
		transform: translateY(-50%);
		width: var(--lab);
		box-sizing: border-box;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		line-height: 1.4;
		color: var(--paper-ink-3);
		padding-right: 12px;
		word-break: keep-all;
	}
	.lane {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		min-height: 14px;
	}
	/* a research project: a hatched band across its years, solid edge where the school led it */
	.res {
		height: 14px;
		margin: 0 2px;
		border: 1.2px dashed var(--paper-ink-3);
		background: repeating-linear-gradient(-55deg, rgb(43 48 55 / 0.32) 0 1px, transparent 1px 5px);
		transition: background-color 200ms ease;
	}
	.res.lead {
		border-style: solid;
		border-color: var(--pencil);
	}
	.res.on {
		border-color: var(--ink-r);
		background: repeating-linear-gradient(-55deg, var(--ink-r) 0 1.2px, transparent 1.2px 4px);
	}
	.trk {
		height: 10px;
		margin: 2px 2px;
		background: var(--paper-ink-3);
		opacity: 0.5;
	}
	.trk.on {
		background: var(--lamp-deep);
		opacity: 1;
	}
	.dots {
		min-height: 22px;
		align-items: end;
	}
	.pile {
		display: flex;
		flex-wrap: wrap-reverse;
		justify-content: center;
		gap: 3px;
		padding: 0 4px;
	}
	.pile i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		border: 1.2px solid var(--pencil);
	}
	.pile.on i {
		background: var(--lamp-deep);
		border-color: var(--lamp-deep);
	}
	.marks i {
		border-radius: 0;
		transform: rotate(45deg) scale(0.86);
	}
	.wave {
		width: 100%;
		height: 12px;
		display: block;
	}
	.wave path {
		fill: none;
		stroke: var(--paper-ink-3);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.year {
		display: grid;
		grid-template-columns: minmax(var(--lab), auto) minmax(0, 1fr);
		column-gap: clamp(20px, 2.4vw, 40px);
		margin-top: 28px;
		min-height: 14em;
	}
	.ynum {
		white-space: nowrap;
		font-size: clamp(34px, 3.4vw, 52px);
		font-weight: 300;
		line-height: 1;
		color: var(--paper-ink);
	}
	.ys {
		font-size: 0.36em;
		margin-left: 3px;
		color: var(--paper-ink-3);
	}
	.groups {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 20px clamp(20px, 2.4vw, 36px);
	}
	h3 {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		line-height: 1.5;
		margin-bottom: 6px;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.t {
		display: block;
		font-size: var(--fs-small);
		line-height: 1.55;
		color: var(--paper-ink);
		word-break: keep-all;
		text-wrap: pretty;
	}
	.s {
		display: block;
		font-size: var(--fs-tiny);
		line-height: 1.5;
		color: var(--paper-ink-3);
		word-break: keep-all;
	}
	.rest {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px clamp(20px, 2.4vw, 36px);
		margin-top: clamp(40px, 4vw, 64px);
		padding-top: 20px;
		border-top: 1px solid var(--paper-rule);
	}

	.acc {
		display: none;
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1.4px solid var(--pencil);
	}
	.acc > li {
		border-bottom: 1px solid var(--paper-rule);
	}
	.acc button {
		display: flex;
		align-items: baseline;
		gap: 14px;
		width: 100%;
		padding: 12px 0;
		min-height: 48px;
		text-align: left;
	}
	.ay {
		flex: 0 0 auto;
		font-size: 22px;
		font-weight: 300;
		color: var(--paper-ink);
	}
	.open .ay {
		color: var(--lamp-deep);
	}
	.counts {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 12px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.ain {
		display: grid;
		gap: 16px;
		padding: 0 0 18px;
	}

	@media (prefers-reduced-motion: reduce) {
		.cursor {
			transition: none;
		}
	}
	@media (max-width: 819px) {
		.band {
			display: none;
		}
		.acc {
			display: block;
		}
		.rest {
			grid-template-columns: 1fr;
		}
	}
</style>
