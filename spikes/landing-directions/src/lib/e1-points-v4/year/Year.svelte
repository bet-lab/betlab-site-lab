<script lang="ts" module>
	/** the reader's own hand moved the mouse (not the page under a mouse at rest) */
	export const moved = (e: PointerEvent) => e.pointerType === 'mouse' && (e.movementX !== 0 || e.movementY !== 0);
	export type Entry = { id: string; date: string; until?: string; title: string; kind: 'conference' | 'activity' | 'award' | 'blog' };
</script>

<script lang="ts">
	// The light of a year over the lab, all of its days across and all of a day's hours down, in the site's dots: the
	// sun's and the moon's own times at Gwangju (sun.ts). The page opens with it. As the reader goes down into the list
	// the year grows shallow and stays as a line under the head line, and the day of the entry being read is lit in it.
	// The picture is as tall as the opening all along and stands with its foot at the line's (a sticky box whose top is
	// above the window): its foot goes up with the page as anything does, while its hours are drawn into what is left.
	import type { Snippet } from 'svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { day as dateOf } from '#lib/site/dates.js';
	import type { Lang } from '#lib/site/topics.js';
	import Field from '../dots/Field.svelte';
	import type { Field as Dots, FieldSpec, Numbers } from '../dots/field.js';
	import { back, ink, ramp, tables } from './sky.js';
	import { still } from './still.js';
	import { daylight, dayOf, daysIn, monthsOf, now } from './sun.js';

	let {
		entries,
		shown,
		lang,
		over = $bindable(null),
		reading = $bindable(null),
		words,
		children
	}: {
		/** every entry, newest first */
		entries: Entry[];
		/** those the list shows */
		shown: Entry[];
		lang: Lang;
		/** the entry pointed at, here or in the list */
		over?: string | null;
		/** the entry whose row is at the reading line, once the year is the line under the head */
		reading?: string | null;
		words: Snippet;
		children: Snippet;
	} = $props();

	const DAYS = { en: 'The days of the news', ko: '소식이 있는 날' } as const;
	const KINDS = ['activity', 'conference', 'award', 'blog'] as const;
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const yearOf = (e: Entry) => Number(e.date.slice(0, 4));
	// svelte-ignore state_referenced_locally
	const years = [...new Set(entries.map(yearOf))];
	/** the days an entry takes, first and last */
	const span = (e: Entry): [number, number] => {
		const a = dayOf(e.date);
		// (one that goes on into the next year takes what is left of its own)
		return [a, !e.until ? a : e.until.startsWith(e.date.slice(0, 4)) ? dayOf(e.until) : daysIn(yearOf(e)) - 1];
	};
	const middle = (e: Entry) => (span(e)[0] + span(e)[1] + 1) / 2;

	let year = $state(years[0]);
	const days = $derived(daysIn(year));
	const inYear = $derived(shown.filter((e) => yearOf(e) === year));
	/** the hours the picture opens with: it starts on the last of the night before, where the words stand */
	const OPEN = -2, SHUT = 22.6;
	const picture = still(years[0]);
	const marks = $derived(
		shown
			.filter((e) => yearOf(e) === years[0])
			.map((e) => {
				const [a, b] = span(e), [rise, set] = daylight(years[0], a);
				return { id: e.id, a, n: b - a + 1, rise, set };
			})
	);

	let box = $state<HTMLElement>();
	let text = $state<HTMLElement>();
	let row = $state<HTMLElement>();
	let label = $state<HTMLElement>();
	/** the dots are drawn (else the drawing of lines stays, and the year does not follow the reader down) */
	let on = $state(false), bare = $state(false);
	/** the entry was pointed at here, not in the list: its title is told too */
	let mine = $state(false);
	const told = $derived(entries.find((e) => e.id === (over ?? reading)) ?? null);

	// ---- what the drawing reads ----
	const at = { w: 0, h: 0, head: 64, line: 80, foot: 0, end: 0, gone: 0, k: 0 };
	const lit = new Float32Array(366 * years.length * 4), want = new Float32Array(366 * years.length * 4);
	const sheet: Numbers = { w: 366, h: years.length, data: lit, per: 4 };
	const v = { dawn: 0, mark: 0, speed: 0, glow: 0, from: 0, mix: 0, now: 0, text: [0, 0, 0, 0] as [number, number, number, number] };
	let here = { year: 0, day: 0, hour: 0 };
	const smooth = (x: number) => x * x * (3 - 2 * x);

	const spec: FieldSpec = {
		ink,
		back,
		glow: 0.42,
		knee: 0.72,
		loose: 0.62,
		pictures: { uSun: tables(years), uRamp: ramp(), uDays: sheet },
		values: () => {
			const k = at.k;
			return {
				uBand: [at.gone + at.head * smooth(k), at.h - (at.foot + 3) * k, OPEN + 5.8 * smooth(k), SHUT - 1.2 * k],
				uFoot: at.h - at.foot - 8 * (1 - k) + 1,
				uYear: [years.indexOf(year), v.from, v.mix, days],
				uDawn: v.dawn,
				uAir: 1,
				uTop: at.gone + at.head,
				uWhole: 0.42,
				uText: v.text,
				uClear: Math.max(0, 1 - at.gone / 160),
				uMark: [v.mark, v.glow, 2.6, 0],
				uNow: [here.day + 0.5, here.hour, v.now]
			};
		}
	};

	let field: Dots | null = null, wake = () => {};
	let settled = false;
	/** the year has just changed: its light comes in from its end */
	let turned = false;
	/** where the words stand in the page (px) */
	let wordsTop = 0;
	/** where the rows stand in the page, top to bottom (measured when the page is laid out anew, not while it moves) */
	let rows: { id: string; y: number; stop: number }[] = [];

	const aim = () => {
		want.fill(0);
		for (const e of shown) {
			const [a, b] = span(e), y = years.indexOf(yearOf(e));
			// a stay of some weeks swells and ebbs, so that it does not stand as a slab
			const n = b - a + 1, tall = n > 3 ? 0.62 : 0.9;
			for (let d = a; d <= b; d++) {
				const i = (y * 366 + d) * 4, k = KINDS.indexOf(e.kind);
				// an award or a post keeps its colour on a day it shares
				if (!want[i] || k > want[i + 2]) want[i + 2] = k;
				want[i] = Math.max(want[i], n > 3 ? tall * Math.sin((Math.PI * (d - a + 0.8)) / (n + 0.6)) ** 0.8 : tall);
				if (e.id === (over ?? reading)) want[i + 1] = n > 3 ? 0.7 * Math.sin((Math.PI * (d - a + 0.8)) / (n + 0.6)) ** 0.8 : 1;
			}
		}
		settled = false;
		wake();
	};
	$effect(aim);

	const measure = () => {
		if (!box || !row) return;
		const css = getComputedStyle(box);
		at.w = box.clientWidth;
		at.h = box.clientHeight;
		at.head = parseFloat(css.getPropertyValue('--head')) || 64;
		at.line = parseFloat(css.getPropertyValue('--line')) || 80;
		at.foot = row.offsetHeight;
		// the line stays to the foot of the page: its box reaches down behind what follows the list (drawn in while it is
		// measured, so that a page that has grown shorter is not held open by it)
		const whole = box.parentElement!;
		whole.style.setProperty('--after', '0px');
		const tall = document.documentElement.scrollHeight, after = tall - whole.getBoundingClientRect().bottom - scrollY;
		whole.style.setProperty('--after', `${Math.max(0, after)}px`);
		at.end = tall - innerHeight;
		if (text) {
			const r = text.getBoundingClientRect();
			v.text = [r.left, r.top + scrollY, r.width, r.height];
			wordsTop = r.top + scrollY;
		}
		rows = shown.flatMap((e) => {
			const el = document.getElementById(e.id);
			if (!el) return [];
			const r = el.getBoundingClientRect();
			return [{ id: e.id, y: r.top + scrollY + r.height / 2, stop: r.top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) }];
		});
		wake();
	};

	/** where the page stands: how shallow the year is, and what is being read */
	const follow = () => {
		const full = at.h - at.head - at.line;
		at.gone = Math.min(full, Math.max(0, scrollY));
		at.k = full > 0 ? at.gone / full : 0;
		let id: string | null = null;
		if (at.k > 0.82 && rows.length) {
			// the reading line stands a third of the way down the window; where the page ends before the last row comes
			// to it, it goes down to that row on the way
			const from = full * 0.82, line = at.head + at.line + (innerHeight - at.head - at.line) * 0.24;
			const short = Math.max(0, rows[rows.length - 1].y - at.end - line + 4);
			const y = scrollY + line + short * Math.min(1, Math.max(0, (scrollY - from) / Math.max(1, at.end - from)));
			id = rows.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a)).id;
		}
		// an entry that was asked for is the one being read until the reader goes on from it
		if (held) {
			const y = rows.find((r) => r.id === held)?.stop ?? 0, off = Math.abs(scrollY - Math.min(y, at.end));
			if (off < 6) there = true;
			else if (there && off > 60) held = null;
			if (held && at.k > 0.82) id = held;
		}
		if (id !== reading) reading = id;
	};
	/** the entry the reader asked for by its day or its address, and whether the page has come to it */
	let held: string | null = null, there = false;
	const hold = (id: string | null) => {
		held = id && rows.some((r) => r.id === id) ? id : null;
		there = false;
		wake();
	};
	// The year shown is that of the entry told; with none it is the newest.
	$effect(() => {
		const y = told ? yearOf(told) : years[0];
		untrack(() => y !== year && turn(y));
	});
	/** another year takes the line: its moon and its days come in, and the light starts again from the year's far end */
	const turn = (y: number) => {
		const later = y > year;
		v.from = years.indexOf(year);
		v.mix = 1;
		year = y;
		v.mark = later ? -8 : daysIn(y) + 8;
		v.speed = 0;
		v.glow = 0;
		turned = true;
	};

	const step = (_time: number, dt: number, calm: boolean) => {
		follow();
		let more = false;
		const ease = (from: number, to: number, rate: number) => {
			if (calm) return to;
			const x = from + (to - from) * (1 - Math.exp(-dt * rate));
			if (Math.abs(to - x) < 0.004) return to;
			more = true;
			return x;
		};
		v.dawn = calm || v.dawn >= 1 ? 1 : Math.min(1, v.dawn + dt / 2.6);
		v.mix = ease(v.mix, 0, 7);
		v.now = v.dawn < 1 ? 0 : ease(v.now, at.k < 0.4 && here.year === year ? 1 : 0, 2.4);
		const e = told, x = e && yearOf(e) === year ? middle(e) : v.mark;
		// (the first day read lights up where it is; from there the light goes on to the next)
		const fresh = v.glow === 0 && Math.abs(v.mark - x) > 0 && !turned;
		if (e) turned = false;
		v.glow = ease(v.glow, e && at.k > 0.5 ? 1 : 0, 6);
		if (calm || at.k < 0.5 || fresh) {
			v.mark = x;
			v.speed = 0;
		} else {
			// a spring without overshoot, in steps short enough to hold on a slow screen
			const pull = 90, n = Math.ceil(dt / 0.012), d = dt / n;
			for (let i = 0; i < n; i++) {
				v.speed += (pull * (x - v.mark) - 2 * Math.sqrt(pull) * v.speed) * d;
				v.mark += v.speed * d;
			}
			if (Math.abs(x - v.mark) + Math.abs(v.speed) > 0.05) more = true;
			else v.mark = x;
		}
		// (the days of the news come on when the light has passed over them)
		if (!settled && v.dawn > 0.62) {
			let done = true;
			for (let i = 0; i < lit.length; i++) {
				if (lit[i] === want[i]) continue;
				if (i % 4 === 2) {
					// a day's colour changes only for one that comes
					if (want[i - 2]) lit[i] = want[i];
					continue;
				}
				lit[i] = ease(lit[i], want[i], i % 4 ? 9 : 5);
				if (lit[i] !== want[i]) done = false;
			}
			field?.picture('uDays', sheet);
			settled = done;
		}
		tell();
		// the line over the picture is clear: the words that go up with the page are gone before they reach it
		if (text && at.gone < 480) {
			text.style.setProperty('--y', `${(scrollY + at.head + 4 - wordsTop).toFixed(1)}px`);
			text.classList.toggle('thin', scrollY > 1);
		}
		return more || (!calm && at.k < 1);
	};

	/** The words of the line at the foot: the months, and the date told over them, which they make room for. */
	const tell = () => {
		if (!row || !label) return;
		const w = at.w, e = told;
		let from = 0, to = 0;
		if (e) {
			const x = ((yearOf(e) === year && at.k > 0.5 ? Math.min(days, Math.max(0, v.mark)) : middle(e)) / days) * w;
			const half = label.offsetWidth / 2, left = Math.min(w - half - 12, Math.max(half + 12, x));
			label.style.transform = `translateX(${(left - half).toFixed(1)}px)`;
			from = left - half - 10;
			to = left + half + 10;
		}
		for (const m of row.children as HTMLCollectionOf<HTMLElement>) {
			if (m === label || !m.dataset.at) continue;
			const x = (Number(m.dataset.at) / 366) * w, gap = Math.max(from - x, x - to) - 16;
			m.style.opacity = !e || gap > 14 ? '' : String(Math.max(0, gap / 14).toFixed(2));
		}
	};

	onMount(() => {
		here = now();
		// (a frame later: measuring draws the page in for a moment, which would count as another change of size)
		let raf = 0;
		const ro = new ResizeObserver(() => (raf ||= requestAnimationFrame(() => ((raf = 0), measure()))));
		if (box) ro.observe(box);
		const list = document.getElementById('content');
		if (list) ro.observe(list);
		const ask = () => wake();
		addEventListener('scroll', ask, { passive: true });
		const go = () => hold(location.hash.slice(1) || null), leaves = () => held && !there && (held = null);
		addEventListener('hashchange', go);
		addEventListener('wheel', leaves, { passive: true });
		addEventListener('touchmove', leaves, { passive: true });
		const clock = setInterval(() => (here = now()), 60000);
		measure();
		if (location.hash) go();
		// a reader who comes back to a place in the list finds the year awake
		if (scrollY > 80) v.dawn = 1;
		return () => {
			ro.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', ask);
			removeEventListener('hashchange', go);
			removeEventListener('wheel', leaves);
			removeEventListener('touchmove', leaves);
			clearInterval(clock);
		};
	});

	/** the entry nearest a place across the picture, within a finger's reach */
	const near = (x: number) => {
		let best: Entry | null = null, gap = 22;
		for (const e of inYear) {
			const [a, b] = span(e), l = (a / days) * at.w, r = ((b + 1) / days) * at.w;
			const g = Math.max(l - x, x - r, 0);
			if (g < gap) {
				gap = g;
				best = e;
			}
		}
		return best;
	};
	const point = (e: PointerEvent) => {
		if (!moved(e)) return;
		over = near(e.clientX)?.id ?? null;
		mine = !!over;
	};
	const leave = () => {
		over = null;
		mine = false;
	};
	// By the keyboard the days are one stop: the arrows go from day to day (and on into the year before), Enter to
	// the entry.
	let stop = $state<string | null>(null), moving = false;
	const first = $derived(inYear.some((e) => e.id === stop) ? stop : inYear[0]?.id);
	const move = async (e: KeyboardEvent) => {
		const list = e.currentTarget as HTMLElement, n = shown.length, i = shown.findIndex((x) => x.id === first);
		const to = { ArrowLeft: i + 1, ArrowRight: i - 1, Home: n - 1, End: 0 }[e.key];
		if (to === undefined || !n) return;
		e.preventDefault();
		const next = shown[Math.min(n - 1, Math.max(0, to))];
		moving = true;
		stop = over = next.id;
		mine = true;
		if (yearOf(next) !== year) turn(yearOf(next));
		await tick();
		list.querySelector<HTMLElement>(`[href="#${next.id}"]`)?.focus({ preventScroll: true });
		moving = false;
	};
	const press = (e: MouseEvent) => {
		// (Enter on a day is the link's own)
		if ((e.target as Element).closest('a')) return;
		const to = near(e.clientX);
		if (!to) return;
		hold(to.id);
		document.getElementById(to.id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
	};
</script>

<div class="almanac" class:on>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="sky" data-sky="night" data-e1v4-under bind:this={box} onpointermove={point} onpointerleave={leave} onclick={press}>
		<Field
			class="light"
			{spec}
			still={4}
			live={false}
			{step}
			ready={(f, w) => {
				field = f;
				wake = w;
				on = !!f;
				bare = !f;
				settled = false;
			}}
		/>
		<svg class="lines" class:gone={on} class:bare viewBox="0 {OPEN * 10} {daysIn(years[0])} {(SHUT - OPEN) * 10}" preserveAspectRatio="none" aria-hidden="true">
			{#each picture as p, i (i)}<path d={p.d} fill={p.fill} />{/each}
			{#each marks as m (m.id)}<rect x={m.a} y={m.rise * 10} width={m.n} height={(m.set - m.rise) * 10} fill="#cfe9ff" fill-opacity={m.n > 3 ? 0.22 : 0.5} />{/each}
		</svg>
		<!-- svelte-ignore a11y_interactive_supports_focus -->
		<div class="days" role="toolbar" aria-label={DAYS[lang]} onkeydown={move}>
			{#each inYear as e (e.id)}
				<a
					href="#{e.id}"
					tabindex={e.id === first ? 0 : -1}
					style:left="{(middle(e) / days) * 100}%"
					onclick={() => hold(e.id)}
					onfocus={() => {
						stop = over = e.id;
						mine = true;
					}}
					onblur={() => moving || leave()}><span>{dateOf(e.date, lang, e.until)}, <span lang="en">{e.title}</span></span></a
				>
			{/each}
		</div>
		<div class="foot" aria-hidden="true" bind:this={row}>
			{#each monthsOf(year) as d, m (m)}
				<span class="month" data-at={d + 15} style:left="{((d + 15) / 366) * 100}%">{lang === 'ko' ? `${m + 1}월` : MONTHS[m]}</span>
			{/each}
			<p class="told" class:show={!!told} bind:this={label}>
				{#if told}<span>{dateOf(told.date, lang, told.until)}</span>{#if over && mine}<b lang="en">{told.title}</b>{/if}{/if}
			</p>
		</div>
	</div>
	<div class="words" data-sky="night">
		<div class="ink" bind:this={text}>{@render words()}</div>
	</div>
	<div class="below">{@render children()}</div>
</div>

<style>
	.almanac {
		--sky: max(560px, 88svh);
		--line: 86px;
		position: relative;
		pointer-events: none;
	}
	.sky,
	.below {
		pointer-events: auto;
	}
	/* as far as the foot of the page, and taking no room for it (what sticks is held by the box's inside, not its padding) */
	.on {
		margin-bottom: calc(-1 * var(--after, 0px));
	}
	.on::after {
		content: '';
		display: block;
		height: var(--after, 0px);
	}
	.sky {
		position: relative;
		z-index: 20;
		height: var(--sky);
		overflow: hidden;
		background: var(--bg);
	}
	/* its foot comes to rest as the line under the head line */
	.on .sky {
		position: sticky;
		top: calc(var(--head) + var(--line) - var(--sky));
	}
	/* (a drawing that stays goes up with the page: nothing waits under the head line) */
	.almanac:not(.on) .below {
		--line: 2px;
	}
	.sky :global(.light) {
		position: absolute;
		inset: 0;
	}
	.lines {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		transition: opacity 0.3s;
		-webkit-mask-image: radial-gradient(circle at 50% 50%, #000 1.2px, transparent 1.7px);
		mask-image: radial-gradient(circle at 50% 50%, #000 1.2px, transparent 1.7px);
		-webkit-mask-size: 3.3px 3.3px;
		mask-size: 3.3px 3.3px;
	}
	/* where there is a script the dots are on their way: the year waits for them as they will find it, still faint */
	:global(html[data-e1v4-theme]) .lines:not(.bare) {
		opacity: 0.16;
	}
	:global(html[data-e1v4-theme]) .lines.gone {
		opacity: 0;
	}
	.days a {
		position: absolute;
		bottom: 6px;
		width: 24px;
		height: calc(var(--line) - 10px);
		margin-left: -12px;
		pointer-events: none;
	}
	/* (the day itself lights up; the ring stands at its foot) */
	.days a:focus-visible {
		outline: none;
	}
	.days a:focus-visible::after {
		content: '';
		position: absolute;
		left: 3px;
		bottom: 18px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		box-shadow: 0 0 0 2px var(--amber);
	}
	.days a > span {
		position: absolute;
		overflow: hidden;
		width: 1px;
		height: 1px;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.foot {
		position: absolute;
		inset: auto 0 0;
		height: 30px;
		font-size: 12.5px;
		line-height: 30px;
		color: var(--ink-3);
		pointer-events: none;
	}
	.month {
		position: absolute;
		top: 0;
		transform: translateX(-50%);
		white-space: nowrap;
	}
	.told {
		position: absolute;
		left: 0;
		top: 0;
		display: flex;
		gap: 12px;
		max-width: calc(100vw - 24px);
		white-space: nowrap;
		color: var(--ink);
		font-weight: 520;
		font-variant-numeric: tabular-nums;
		opacity: 0;
		transition: opacity 0.2s;
	}
	.told.show {
		opacity: 1;
	}
	.told b {
		overflow: hidden;
		text-overflow: ellipsis;
		font-weight: 440;
	}
	.words {
		position: absolute;
		z-index: 21;
		left: var(--pad);
		top: calc(var(--head) + clamp(10px, 2.4svh, 40px));
		pointer-events: none;
	}
	.ink {
		width: max-content;
		max-width: calc(100vw - 2 * var(--pad));
	}
	.ink:global(.thin) {
		-webkit-mask-image: linear-gradient(180deg, transparent var(--y), rgb(0 0 0 / 0.4) calc(var(--y) + 20px), #000 calc(var(--y) + 44px));
		mask-image: linear-gradient(180deg, transparent var(--y), rgb(0 0 0 / 0.4) calc(var(--y) + 20px), #000 calc(var(--y) + 44px));
	}
	@media (max-width: 599px) {
		.almanac {
			--sky: max(500px, 82svh);
			--line: 58px;
		}
		.foot {
			height: 21px;
			font-size: 11.5px;
			line-height: 19px;
		}
	}
</style>
