<script lang="ts">
	// What has been built up, as one ribbon of years laid sideways on the paper: the research projects as
	// pencil lines across the years they ran, the seminars, lectures and prizes as cards in their year, and at
	// the far end what carries no year (the technology passed on, the patent, the advisory seats). On a tall
	// wide screen the ribbon is pinned and the page's scroll moves it sideways, the year at the middle of the
	// screen counting in the corner; elsewhere it is a strip the finger (or the two buttons) moves.
	import { onMount } from 'svelte';
	import type { Private } from '../../about/facts.js';
	import { RIBBON } from './copy.js';

	type P = Pick<Private, 'seminars' | 'awards' | 'research' | 'transfers' | 'patent' | 'track'>;
	let { data }: { data: P } = $props();

	const range = (s: string) => {
		const m = s.match(/(\d{4})\s*[–-]\s*(\d{4})/);
		return m ? ([Number(m[1]), Number(m[2])] as const) : null;
	};
	const firstYear = (s: string) => {
		const m = s.match(/\d{4}/);
		return m ? Number(m[0]) : null;
	};

	type Card =
		| { kind: 'seminar'; year: number; label: string; title: string; by: string; host?: string }
		| { kind: 'award'; year: number; label: string; title: string; by: string }
		| { kind: 'track'; year: number; label: string; title: string; by: string };
	type Bar = { from: number; to: number; title: string; meta: string; lane: number; track: boolean };

	const bars = $derived.by(() => {
		const research = data.research
			.map((r) => ({ r, span: range(r.period) }))
			.filter((x) => x.span)
			.map(({ r, span }) => ({ from: span![0], to: span![1], title: r.title, meta: [r.funder, r.period, r.role].join(' · '), track: false }))
			.sort((a, b) => a.from - b.from || b.to - a.to);
		// lay each project on the first lane free by the year it starts
		const ends: number[] = [];
		const laid: Bar[] = research.map((b) => {
			let lane = ends.findIndex((e) => e < b.from);
			if (lane < 0) lane = ends.push(b.to) - 1;
			else ends[lane] = b.to;
			return { ...b, lane };
		});
		const lanes = Math.max(1, ends.length);
		const ranged = data.track
			.map((t) => ({ t, span: range(t.year) }))
			.filter((x) => x.span)
			.map(({ t, span }, i) => ({ from: span![0], to: span![1], title: t.title, meta: [t.detail, t.year].join(' · '), lane: lanes + i, track: true }));
		return { list: [...laid, ...ranged], lanes, rows: lanes + ranged.length };
	});

	const cards = $derived.by(() => {
		const list: Card[] = [
			...data.seminars.map((s) => ({ kind: 'seminar' as const, year: s.year, label: s.kind, title: s.title, by: s.by, host: s.host })),
			...data.awards.map((a) => ({ kind: 'award' as const, year: a.year, label: RIBBON.award, title: a.title, by: a.theme })),
			...data.track
				.filter((t) => !range(t.year) && firstYear(t.year) !== null)
				.map((t) => ({ kind: 'track' as const, year: firstYear(t.year)!, label: t.year, title: t.title, by: t.detail }))
		];
		return list;
	});
	const unyeared = $derived(data.track.filter((t) => firstYear(t.year) === null));

	let narrow = $state(false);
	const LEAD = $derived(narrow ? 92 : 168);
	const BASE = $derived(narrow ? 104 : 150);
	const CARD = $derived(narrow ? 212 : 244);
	const GAP = 14;
	const ROWS = 2;
	const END = $derived(narrow ? 620 : 860);

	const cols = $derived.by(() => {
		const ys = [...bars.list.flatMap((b) => [b.from, b.to]), ...cards.map((c) => c.year)];
		if (!ys.length) return [];
		const lo = Math.min(...ys);
		const hi = Math.max(...ys);
		return Array.from({ length: hi - lo + 1 }, (_, i) => {
			const y = lo + i;
			const here = cards.filter((c) => c.year === y);
			const span = Math.ceil(here.length / ROWS);
			return { y, cards: here, w: Math.max(BASE, span * (CARD + GAP) + GAP) };
		});
	});
	const template = $derived(
		`[lead] ${LEAD}px ` + cols.map((c) => `[y${c.y}] ${c.w}px`).join(' ') + ` [end] ${END}px [stop]`
	);
	const rowsTemplate = $derived(
		'[axis] auto ' + Array.from({ length: bars.rows }, (_, i) => `[r${i}] auto`).join(' ') + ' [gap] 30px [ev] auto'
	);

	// pinned (scroll moves it sideways) or a strip to swipe
	let sec: HTMLElement;
	let strip: HTMLElement;
	let track: HTMLElement;
	let pinned = $state(false);
	let height = $state(0);
	let shift = $state(0);
	let year = $state<number | null>(null);

	function yearAt(x: number) {
		let at = LEAD;
		for (const c of cols) {
			if (x < at + c.w) return c.y;
			at += c.w;
		}
		return cols.at(-1)?.y ?? null;
	}

	onMount(() => {
		const small = matchMedia('(max-width: 720px)');
		const still = matchMedia('(prefers-reduced-motion: reduce)');
		let raf = 0;
		const place = () => {
			raf = 0;
			if (!pinned) return;
			const head = parseFloat(getComputedStyle(sec).getPropertyValue('--head-h')) || 72;
			const stage = innerHeight - head;
			const room = Math.max(0, track.scrollWidth - innerWidth);
			const run = Math.max(1, height - stage);
			const p = Math.min(1, Math.max(0, (head - sec.getBoundingClientRect().top) / run));
			shift = p * room;
			year = yearAt(shift + innerWidth / 2 - (parseFloat(getComputedStyle(track).paddingLeft) || 0));
		};
		const measure = () => {
			narrow = small.matches;
			const head = parseFloat(getComputedStyle(sec).getPropertyValue('--head-h')) || 72;
			const stage = innerHeight - head;
			const fits = track.offsetHeight <= stage - 64;
			pinned = !still.matches && innerWidth >= 1000 && fits;
			height = pinned ? track.scrollWidth - innerWidth + stage : 0;
			place();
			if (!pinned && !opened) open();
		};
		/** swiped, the strip first opens at the years the cards begin, the research lines running into them */
		let opened = false;
		const open = () => {
			const first = cols.findIndex((c) => c.cards.length);
			if (first < 0) return;
			opened = true;
			const x = cols.slice(0, first).reduce((a, c) => a + c.w, 0) - BASE * 0.6;
			strip.scrollLeft = Math.max(0, x);
			onStrip();
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(place);
		};
		measure();
		// measure again once the layout for this width has settled
		requestAnimationFrame(measure);
		const ro = new ResizeObserver(() => measure());
		ro.observe(track);
		addEventListener('resize', measure);
		addEventListener('scroll', onScroll, { passive: true });
		small.addEventListener('change', measure);
		return () => {
			ro.disconnect();
			removeEventListener('resize', measure);
			removeEventListener('scroll', onScroll);
			small.removeEventListener('change', measure);
			cancelAnimationFrame(raf);
		};
	});

	/** swiped, the year at the middle of the strip is lit */
	function onStrip() {
		if (!pinned) year = yearAt(strip.scrollLeft + strip.clientWidth / 2 - (parseFloat(getComputedStyle(track).paddingLeft) || 0));
	}

	const nudge = (dir: -1 | 1) => strip.scrollBy({ left: dir * strip.clientWidth * 0.8, behavior: 'smooth' });
</script>

<div class="ribbon" class:pinned bind:this={sec} style:height={pinned ? `${height}px` : undefined}>
	<div class="pin">
		<div class="strip" bind:this={strip} role="region" aria-label={RIBBON.label} onscroll={onStrip}>
			<div
				class="track"
				bind:this={track}
				style:grid-template-columns={template}
				style:grid-template-rows={rowsTemplate}
				style:transform={pinned ? `translate3d(${-shift}px, 0, 0)` : undefined}
			>
				<!-- the years, each a column with a hairline down its left -->
				{#each cols as c (c.y)}
					<div class="rule" class:busy={c.cards.length > 0} class:now={year === c.y} style:grid-column="y{c.y}" style:grid-row="1 / -1"></div>
					<span class="yr num" class:now={year === c.y} style:grid-column="y{c.y}" style:grid-row="axis">{c.y}</span>
				{/each}

				<p class="lane" style:grid-column="lead" style:grid-row="r0 / span {bars.rows}" style:transform={pinned ? `translate3d(${shift}px, 0, 0)` : undefined}>
					{RIBBON.research}
				</p>
				<p class="lane" style:grid-column="lead" style:grid-row="ev" style:transform={pinned ? `translate3d(${shift}px, 0, 0)` : undefined}>
					{RIBBON.events}
				</p>

				{#each bars.list as b (b.title)}
					<div class="bar" class:track={b.track} style:grid-column="y{b.from} / span {b.to - b.from + 1}" style:grid-row="r{b.lane}">
						<p class="bt">{b.title}</p>
						<p class="bm">{b.meta}</p>
						<span class="rail" aria-hidden="true"></span>
					</div>
				{/each}

				{#each cols.filter((c) => c.cards.length) as c (c.y)}
					<ul class="cards" style:grid-column="y{c.y}" style:grid-row="ev" style:grid-auto-columns="{CARD}px">
						{#each c.cards as k, i (i)}
							<li class="card {k.kind}">
								<p class="ck">{k.label}</p>
								<p class="ct">{k.title}</p>
								<p class="cb">{k.by}</p>
								{#if k.kind === 'seminar' && k.host}<p class="ch">{k.host}</p>{/if}
							</li>
						{/each}
					</ul>
				{/each}

				<div class="end" style:grid-column="end" style:grid-row="1 / -1">
					{#if data.transfers.length}
						<div class="grp">
							<h3>{RIBBON.transfers}</h3>
							<ul>
								{#each data.transfers as t (t.title)}
									<li><span class="et">{t.title}</span><span class="eb">{t.to}</span></li>
								{/each}
							</ul>
						</div>
					{/if}
					<div class="grp">
						<h3>{RIBBON.patent}</h3>
						<ul>
							<li><span class="et">{data.patent.title}</span><span class="eb num">{data.patent.no}</span></li>
						</ul>
					</div>
					{#if unyeared.length}
						<div class="grp">
							<h3>{RIBBON.more}</h3>
							<ul>
								{#each unyeared as t (t.title)}
									<li><span class="et">{t.title}</span><span class="eb">{t.detail}</span></li>
								{/each}
							</ul>
						</div>
					{/if}
				</div>
			</div>
		</div>
		{#if !pinned}
			<div class="nudge">
				<button type="button" aria-label="이전" onclick={() => nudge(-1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg></button>
				<button type="button" aria-label="다음" onclick={() => nudge(1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg></button>
			</div>
		{/if}
	</div>
</div>

<style>
	.ribbon {
		position: relative;
	}
	.pin {
		position: relative;
	}
	/* pinned, the ribbon sits in the screen above the bar of chapters at its foot */
	.pinned .pin {
		position: sticky;
		top: var(--head-h);
		height: calc(100svh - var(--head-h));
		box-sizing: border-box;
		padding-bottom: 44px;
		overflow: hidden;
		display: flex;
		align-items: center;
	}
	.strip {
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scrollbar-width: thin;
		scrollbar-color: var(--paper-rule) transparent;
	}
	.pinned .strip {
		overflow: visible;
		width: 100%;
	}
	.strip:focus-visible {
		outline: 2px solid var(--lamp-deep);
		outline-offset: -2px;
	}
	.track {
		display: grid;
		width: max-content;
		padding: 8px var(--pad) 28px;
		will-change: transform;
	}
	.rule {
		border-left: 1px solid var(--paper-rule);
		margin-top: 30px;
	}
	.rule.busy {
		background: rgb(29 34 40 / 0.025);
	}
	.yr {
		align-self: end;
		padding: 0 0 12px 10px;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		position: relative;
		z-index: 1;
	}
	/* the lanes' names stay at the left edge as the years pass under them */
	.lane {
		position: sticky;
		left: 0;
		z-index: 3;
		align-self: stretch;
		background: linear-gradient(90deg, var(--paper) 82%, rgb(239 236 229 / 0));
		margin-left: calc(-1 * var(--pad));
		padding: 14px 20px 0 var(--pad);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
		word-break: keep-all;
		text-wrap: balance;
	}
	.bar {
		position: relative;
		z-index: 1;
		padding: 14px 12px 16px;
		align-self: start;
	}
	.bt {
		font-size: 13px;
		line-height: 1.42;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		word-break: keep-all;
		text-wrap: pretty;
	}
	.bm {
		margin-top: 3px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
		line-height: 1.4;
		word-break: keep-all;
	}
	.rail {
		position: absolute;
		left: 12px;
		right: 12px;
		top: 4px;
		height: 2px;
		background: var(--pencil);
		transition: background-color 160ms ease;
	}
	.rail::before,
	.rail::after {
		content: '';
		position: absolute;
		top: -3px;
		width: 2px;
		height: 8px;
		background: inherit;
	}
	.rail::before {
		left: 0;
	}
	.rail::after {
		right: 0;
	}
	.bar.track .rail {
		background: repeating-linear-gradient(90deg, var(--lamp-deep) 0 8px, transparent 8px 13px);
	}
	.bar.track .rail::before,
	.bar.track .rail::after {
		background: var(--lamp-deep);
	}
	.bar:hover .rail {
		background: var(--lamp-deep);
	}
	.cards {
		list-style: none;
		padding: 0 0 0 14px;
		margin: 0;
		display: grid;
		grid-auto-flow: column;
		grid-template-rows: repeat(2, auto);
		gap: 14px;
		position: relative;
		z-index: 1;
		align-self: start;
	}
	.card {
		box-sizing: border-box;
		background: var(--paper);
		border-top: 1px solid var(--paper-ink-3);
		padding: 10px 12px 12px 0;
	}
	.ck {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.ct {
		margin-top: 5px;
		font-size: var(--fs-small);
		line-height: 1.45;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
		word-break: keep-all;
		overflow-wrap: anywhere;
		text-wrap: pretty;
	}
	.cb {
		margin-top: 6px;
		font-size: 13px;
		line-height: 1.45;
		color: var(--paper-ink-2);
		word-break: keep-all;
	}
	.ch {
		margin-top: 2px;
		font-size: var(--fs-tiny);
		line-height: 1.45;
		color: var(--paper-ink-3);
		word-break: keep-all;
	}
	.end {
		margin-left: 32px;
		padding: 30px 0 0 32px;
		border-left: 1px solid var(--paper-ink-3);
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 28px;
		align-content: start;
	}
	.grp h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		letter-spacing: 0;
		padding-bottom: 10px;
		border-bottom: 1px solid var(--paper-rule);
	}
	.grp ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}
	.grp li {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.et {
		font-size: var(--fs-small);
		line-height: 1.45;
		color: var(--paper-ink);
		word-break: keep-all;
		text-wrap: pretty;
	}
	.eb {
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
		word-break: keep-all;
	}
	/* the year at the middle of the screen, lit as the ribbon passes it */
	.yr.now {
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
	}
	.rule.now {
		border-left-color: var(--lamp-deep);
	}
	.yr,
	.rule {
		transition:
			color 200ms ease,
			border-color 200ms ease;
	}
	.nudge {
		display: flex;
		justify-content: flex-end;
		gap: 6px;
		padding: 10px var(--pad) 0;
	}
	.nudge button {
		appearance: none;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border: 1px solid var(--paper-rule);
		background: none;
		color: var(--paper-ink-2);
		cursor: pointer;
	}
	.nudge button:hover {
		color: var(--paper-ink);
		border-color: var(--paper-ink-3);
	}
	.nudge svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}
	@media (max-width: 720px) {
		.end {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 20px;
			margin-left: 20px;
			padding-left: 20px;
		}
		.lane {
			padding-right: 12px;
			font-size: 13px;
		}
	}
</style>
