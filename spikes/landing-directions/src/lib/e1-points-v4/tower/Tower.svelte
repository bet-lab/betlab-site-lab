<script lang="ts">
	// The building beside the list, on a wide window. The page opens before it: the photographed facade, and windows
	// that come on one by one until they write the latest year. As the page moves on the camera draws back, the
	// photograph comes apart into dots, and the building becomes a slim tower at the window's edge. While the list is
	// read its storeys pass, and the year being read is written in its windows. A year on it is a link to that year.
	//
	// Before the page has moved on, an area pointed at or chosen has its sign drawn in the windows in place of the year.
	//
	// It stands in the page's own box (`.house`), which it fills; the list keeps clear of it (--tower). Without WebGL
	// or a script the opening shows the facade as a still, and the years stand as words in the tower's place.
	import { onMount, tick } from 'svelte';
	import { on } from 'svelte/events';
	import { MediaQuery } from 'svelte/reactivity';
	import Field from '../dots/Field.svelte';
	import type { Field as Drawn } from '../dots/field.js';
	import { media } from '../context.js';
	import type { TopicId } from '#lib/site/topics.js';
	import { theme } from '../theme.svelte.js';
	import LitYear from './LitYear.svelte';
	import { BAND, FOOT, placeAt, Ride, type Stop } from './ride.js';
	import { CORNER, hang, STOREY, wallSpec, type View } from './wall.js';
	import { Lamps, late, own, RING, signOf, writes, YEAR } from './windows.js';

	type Part = { id: string; years: { year: number }[] };
	let {
		parts,
		choice,
		cover,
		label,
		over = null,
		sign = null,
		leave,
		up
	}: {
		/** the kinds of publication in the list, each with its years */
		parts: Part[];
		/** what the list was narrowed to */
		choice: string;
		/** how much of the window's top is covered while the list is read (px) */
		cover: number;
		/** what a screen reader calls the years */
		label: string;
		/** the paper under the pointer or the focus: a window comes on for it */
		over?: string | null;
		/** the area whose sign the building shows as the page opens */
		sign?: TopicId | null;
		/** told how far the camera has drawn back from the opening (0…1), whenever that changes; −1 where the still stands
		    in its place, which does not draw back */
		leave?: (back: number) => void;
		/** told once, when the first year stands in its windows as the page opens */
		up?: () => void;
	} = $props();

	/** bays of the building, and those left dark before the year */
	const COLS = 27, LEFT = 2;
	const wide = new MediaQuery('(min-width: 1101px)', false);

	const lamps = new Lamps(COLS);
	const view: View = { pitch: [32, 28.7], at: [0, 0], pos: 0, photo: 1, dots: 0, fine: 1, net: 3, times: 3, high: 900, ground: Infinity, pass: 0, lean: [0, 0], side: 0, eye: 400 };
	const spec = wallSpec(view, lamps);
	const ride = new Ride();

	let root = $state<HTMLElement>();
	let pane = $state<HTMLElement>();
	/** the drawing has taken the still's place */
	let live = $state(false);
	/** it cannot */
	let failed = $state(false);
	/** the page has come alive, and may draw */
	let alive = $state(false);
	/** the kind whose years stand on the tower */
	let kind = $state('');
	const shown = $derived(parts.find((k) => k.id === kind) ?? parts[0]);
	const latest = $derived(parts[0]?.years[0]?.year);

	let field: Drawn | null = null;
	let wake = () => {};
	// where things are on the page (px), measured when they change
	let stops: Stop[] = [];
	let win = { w: 0, h: 0 }, box = { w: 0, h: 0, top: 0, end: 0 };
	/** the tower far off: a bay's width, the dots in it, and what is seen of the other side (the page's CSS says) */
	let slim = 10, net = 4, beside = 36;

	const measure = () => {
		if (!root || !pane) return;
		const y = scrollY, r = root.getBoundingClientRect();
		win = { w: innerWidth, h: innerHeight };
		box = { w: pane.clientWidth, h: pane.clientHeight, top: parseFloat(getComputedStyle(pane).top) || 0, end: r.bottom + y };
		const css = getComputedStyle(root), of = (name: string) => parseFloat(css.getPropertyValue(name));
		slim = of('--pitch') || 10;
		net = of('--net') || 4;
		beside = of('--side') || 0;
		const next: Stop[] = [];
		for (const k of parts)
			k.years.forEach((g, i) => {
				const e = document.getElementById(`${k.id}-${g.year}`)?.getBoundingClientRect();
				// a kind begins with its heading, where a link to it comes to rest
				const top = i ? e?.top : document.getElementById(k.id)?.getBoundingClientRect().top;
				if (e && top !== undefined) next.push({ kind: k.id, year: g.year, i, top: top + y, end: e.bottom + y });
			});
		// between two years there is no gap: one lasts until the next begins
		next.forEach((s, n) => next[n + 1] && (s.end = next[n + 1].top));
		stops = next;
		wake();
	};

	const smooth = (a: number, b: number, x: number) => {
		const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
		return t * t * (3 - 2 * t);
	};
	const mix = (a: number, b: number, t: number) => a + (b - a) * t;

	// how far the camera has drawn back (0 the opening … 1 the tower), and the moment the first window came on
	let back = 0, told = 0, began = -1, first = true, stood = false, mark = '';
	let lean = [0, 0], hand = [0, 0];
	/** the year under the pointer, and the one the keyboard is on: the tower goes to look at that one */
	let point = $state<number | null>(null);
	let held = $state<number | null>(null);
	/** the links of the years, one under another */
	let list = $state<HTMLElement>();

	const step = (time: number, dt: number, calm: boolean) => {
		if (!box.h || !pane) return 'same';
		const y = scrollY, fresh = first;
		// The way from the photograph to the tower takes half a window. With less motion there is no way
		// between them: the one, then the other
		const to = calm ? (y > 0.1 * win.h ? 1 : 0) : Math.min(1, Math.max(0, y / (0.52 * win.h)));
		back = fresh || calm ? to : back + (to - back) * (1 - Math.exp(-dt * 16));
		if (Math.abs(back - to) < 0.0004) back = to;
		if (back !== told && !failed) leave?.((told = back));
		const e = 1 - (1 - back) ** 2.1;

		const near = Math.min(52, (0.6 * win.w) / COLS);
		const bay = near * (slim / near) ** e, storey = bay * mix(STOREY, 1, smooth(0.55, 1, e));
		// the year stands level with the list's own, which stays under the bar
		const rest = cover + 48;

		// the line the list is read at; near the page's end it goes down to the last row, which cannot come up to it
		const left = box.end - (y + win.h), end = 1 - Math.min(1, Math.max(0, left / win.h - 0.06) / 0.58);
		const last = stops.at(-1);
		// a little below that, so that the tower has the next year up as its heading comes to rest
		const read = y + rest + 24, line = read + (last ? end * Math.max(0, last.end - 12 - read) : 0);
		const at = placeAt(stops, line);
		const down = smooth(0.42, 0.98, end);
		const focus = mix(mix(0.36 * win.h, rest, e), 0.67 * win.h - FOOT * slim, down) - box.top;
		if (at) {
			const order = parts.findIndex((k) => k.id === at.stop.kind);
			if (order >= 0) {
				if (kind !== at.stop.kind) kind = at.stop.kind;
				const years = parts[order].years.map((g) => g.year);
				ride.aim(`${at.stop.kind}/${choice}`, order, order === parts.length - 1, years, Math.min(at.stop.i, years.length - 1), back < 1 ? Math.max(0, at.on) * e : at.on, back < 1 ? 0 : down, (box.h - focus) / storey, held, fresh);
			}
		}
		const passed = ride.go(dt, calm || fresh);

		view.pitch = [bay, storey];
		view.at = [box.w - COLS * bay, focus];
		view.pos = ride.pos;
		view.photo = 1 - smooth(0.1, 0.52, back);
		view.dots = smooth(0.03, 0.3, back);
		view.fine = smooth(slim * 1.04, near * 0.8, bay);
		view.net = net;
		view.times = net > 3 ? 2 : 3;
		view.side = beside * smooth(0.3, 0.98, e);
		view.eye = 0.42 * box.h;
		view.high = box.h;
		view.ground = ride.ground;
		view.pass = e > 0.6 ? passed * Math.min(1, 0.0167 / Math.max(dt, 0.001)) * 1.4 : 0;
		// the hand moves the rooms only while they can be looked into
		const deep = 1 - smooth(0, 0.3, back);
		lean = lean.map((v, n) => v + (hand[n] * deep - v) * (1 - Math.exp(-dt * 5)));
		if (Math.abs(lean[0]) + Math.abs(lean[1]) < 0.002) lean = [0, 0];
		view.lean = [lean[0], lean[1]];

		// ---- the lamps
		const from = ride.pos - focus / storey - 1, till = ride.pos + (box.h - focus) / storey + 1;
		if (began < 0 && field && photo) began = time;
		const since = began < 0 ? -1 : time - began, years = ride.years, dark = !calm && since < 0.35 && back < 0.5;
		const full = ride.there ? ride.i : -1, foot = Math.round(ride.foot), deskAt = over ? desk(over) : null;
		const drawn = sign && back < 0.3 ? signOf(sign) : null;
		const lit = (x: number, s: number) => {
			if (dark || !years.length) return 0;
			if (drawn) {
				// in the middle of the building, about where the year stands, with nobody at work right beside it
				const u = x - Math.floor((COLS - drawn.w) / 2), v = s - ride.base + Math.floor(drawn.h / 2) - 1;
				if (u >= -2 && v >= -2 && u < drawn.w + 2 && v < drawn.h + 2) return drawn.at(u, v);
				return late(x, s, time, 0.012);
			}
			if (ride.low) {
				const r = s - foot + 3;
				if (r >= -1 && r <= YEAR.h) return x >= LEFT && writes(years[years.length - 1], x - LEFT, r) ? (ride.there ? 1 : 0.3) : 0;
			}
			const rel = s - ride.base + 9, k = Math.floor(rel / BAND), r = rel - k * BAND - 6;
			if (k >= 0 && k < years.length && r >= -1 && r <= YEAR.h && x >= LEFT - 1) {
				if (!writes(years[k], x - LEFT, r)) return 0;
				if (k === full && !ride.low) return 1;
				// the other years come up faintly once the building stands off
				return k === point ? 0.7 : back > 0.6 ? 0.3 : 0;
			}
			if (deskAt && x === deskAt[0] && s === ride.base + ride.i * BAND + deskAt[1]) return 0.95;
			if (s > ride.ground - 2) return 0;
			return late(x, s, time, 0.012);
		};
		const hush = since < 2.6 && back < 0.5;
		if (!stood && since > 1.8) {
			stood = true;
			up?.();
		}
		const wait = (x: number, s: number, up: boolean) => (hush ? 0.1 + 1.45 * own(x, s, 21) : up ? 0.04 + 0.42 * own(x, s, 22) : 0.24 * own(x, s, 23));
		const changed = lamps.look(from, till, time, lit, wait, calm || (fresh && back > 0.5));
		if (changed) field?.picture('uLamps', { w: COLS, h: RING, per: 1, data: lamps.data });

		place(e, focus, storey, bay);
		const now = [bay, focus, ride.pos, view.photo, view.dots, view.lean, box.w, box.h, view.pass > 0.25 ? time : 0, view.ground - till < 0 ? time : 0].join();
		const moved = now !== mark || changed || fresh;
		mark = now;
		first = false;
		if (calm) return false;
		return moved ? undefined : 'same';
	};

	/** The room where a paper has its light: one window near its year, never where the year is written. */
	const desk = (id: string): [number, number] => {
		let h = 0;
		for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
		return [1 + (Math.abs(h) % (COLS - 2)), 6 + (Math.abs(h >> 7) % 7)];
	};

	// The drawing is cut at the building's edge, so that a light page goes on right beside it; at night the glow of
	// the windows has some room on that side. The links stand where the years are.
	let cut = '';
	let seat = '';
	const place = (e: number, focus: number, storey: number, bay: number) => {
		if (!pane) return;
		const dpr = devicePixelRatio || 1, edge = Math.round((box.w - (COLS + CORNER) * bay - view.side) * dpr) / dpr;
		const c = `inset(0 0 0 ${Math.max(0, theme.mode === 'light' ? edge : edge - 26).toFixed(2)}px)`;
		if (c !== cut) pane.style.clipPath = cut = c;
		const s = `${focus.toFixed(1)} ${(ride.base - ride.pos).toFixed(2)} ${e === 1} ${ride.low}`;
		if (s === seat || !list) return;
		seat = s;
		(Array.from(list.children) as HTMLElement[]).forEach((li, i) => {
			const at = focus + (ride.base + i * BAND - ride.pos - 3) * storey, high = YEAR.h * storey;
			// a year out of sight waits at the tower's edge, so that the keyboard can go to it without moving the page
			const seen = at > -high * 0.4 && at < box.h - high * 0.6 && e === 1 && !(ride.low && i === ride.i);
			li.style.transform = `translate(${(view.side + (LEFT + CORNER) * bay).toFixed(1)}px, ${Math.min(box.h - high, Math.max(0, at)).toFixed(1)}px)`;
			li.toggleAttribute('data-out', !seen);
		});
	};

	let photo = false;
	const ready = async (f: Drawn | null, again: () => void) => {
		field = f;
		wake = again;
		first = true;
		photo = false;
		lamps.clear();
		if (!f) {
			failed = true;
			live = false;
			leave?.((told = -1));
			return;
		}
		failed = false;
		const hung = await hang(f, media('v4/s1-face.webp'), () => field === f);
		if (field !== f) return;
		if (!hung) {
			failed = true;
			leave?.((told = -1));
			return;
		}
		photo = first = true;
		measure();
		requestAnimationFrame(() => requestAnimationFrame(() => (live = field === f)));
	};

	onMount(() => {
		alive = true;
		const size = new ResizeObserver(measure);
		if (root) size.observe(root);
		if (root?.parentElement) size.observe(root.parentElement);
		const move = (e: PointerEvent) => {
			if (e.pointerType === 'mouse') hand = [(e.clientX / innerWidth - 0.5) * 2, (e.clientY / innerHeight - 0.5) * 2];
		};
		const soon = () => wake();
		addEventListener('resize', measure);
		addEventListener('pointermove', move, { passive: true });
		addEventListener('scroll', soon, { passive: true });
		void document.fonts.ready.then(measure);
		measure();
		return () => {
			size.disconnect();
			removeEventListener('resize', measure);
			removeEventListener('pointermove', move);
			removeEventListener('scroll', soon);
		};
	});
	// another list, another set of places
	$effect(() => {
		void parts;
		void cover;
		void tick().then(measure);
	});
	// other years on the tower: their links are laid again, though the tower itself may already stand still
	$effect(() => {
		void shown;
		void tick().then(() => {
			seat = '';
			wake();
		});
	});
	$effect(() => {
		void theme.mode;
		void over;
		void sign;
		void point;
		void held;
		void tick().then(() => wake());
	});
	/** The browser has taken the graphics away: the still again, until they are back (Field asks `ready` anew). */
	const lost = (el: HTMLElement) => on(el, 'webglcontextlost', () => (live = false), { capture: true });
	const hold = (e: FocusEvent & { currentTarget: HTMLElement }, i: number) => {
		if (e.currentTarget.matches(':focus-visible')) held = i;
	};
</script>

<div class="tower" class:live class:failed bind:this={root}>
	<!-- until the drawing is there (or where it cannot be): the same facade as a still, dark -->
	<div class="still" data-sky="night" style:background-image="url({media('v4/facade.webp')})" aria-hidden="true">
		{#if latest}<span class="lamps"><LitYear year={latest} panes /></span>{/if}
	</div>
	<div class="run">
		<div class="pane" bind:this={pane} {@attach lost}>{#if alive && wide.current}<Field {spec} {step} {ready} class="wall" still={3} />{/if}</div>
	</div>
	<div class="column" data-sky="night">
		<nav class="years" aria-label={label}>
			<ol bind:this={list} style:--n={shown?.years.length ?? 1}>
				{#each shown?.years ?? [] as g, i (g.year)}
					<li>
						<a
							href="#{shown.id}-{g.year}"
							onpointerenter={(e) => e.pointerType === 'mouse' && (point = i)}
							onpointerleave={() => (point = null)}
							onfocus={(e) => hold(e, i)}
							onblur={() => (held = null)}><span>{g.year}</span></a
						>
					</li>
				{/each}
			</ol>
		</nav>
	</div>
</div>

<style>
	.tower {
		/* a bay of the facade as the page opens */
		--bay: min(calc(60vw / 27), 52px);
		position: absolute;
		inset: 0;
		/* before the list and its bar, which it moves out of the way of; under the head line */
		z-index: 21;
		pointer-events: none;
	}
	@media (max-width: 1100px) {
		.tower {
			display: none;
		}
	}
	.run,
	.column {
		position: absolute;
		inset: 0 0 0 auto;
	}
	.run {
		width: min(100%, calc(27.165 * var(--bay) + 72px));
		visibility: hidden;
	}
	.live {
		--still: var(--open);
	}
	.live .run {
		visibility: visible;
	}
	.pane,
	.years {
		position: sticky;
		top: var(--under);
		height: calc(100vh - var(--under));
		overflow: clip;
	}
	.pane :global(.wall) {
		height: 100%;
	}
	/* at night the building goes up behind the head line: its top is lost in the dark there */
	:global(html:not([data-e1v4-theme='light'])) .pane::after {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 132px;
		background: linear-gradient(rgb(6 13 22 / 0.94) 20%, rgb(6 13 22 / 0.72) 48%, transparent);
	}
	/* the still: storeys of the same facade, the 15th of them where the year will be */
	.still {
		position: absolute;
		top: var(--under);
		right: 0;
		width: calc(27.165 * var(--bay));
		/* (while the drawing is on its way, as high as the window) */
		height: calc(var(--still, var(--open)) - var(--under));
		background-color: #060d16;
		background-repeat: repeat-y;
		background-size: 100% auto;
		background-position: 0 calc(36vh - var(--under) - 14 * 0.896 * var(--bay));
	}
	.live .still {
		visibility: hidden;
		transition: visibility 0s 0.4s;
	}
	/* with no script, or no drawing, the year is lit on the still */
	.lamps {
		position: absolute;
		display: none;
		left: calc(2.165 * var(--bay));
		top: calc(36vh - var(--under) - 3 * 0.896 * var(--bay));
		width: calc(23 * var(--bay));
		height: calc(7 * 0.896 * var(--bay));
	}
	.failed .lamps {
		display: block;
	}
	@media (scripting: none) {
		.lamps {
			display: block;
		}
	}
	.column {
		top: var(--still, var(--open));
		width: var(--tower);
		/* the unlit storeys, for a tower that is not drawn */
		background:
			linear-gradient(90deg, #1d2126 3px, transparent 3px) 0 0 / var(--pitch) var(--pitch),
			linear-gradient(#171b20 3px, transparent 3px) 0 0 / var(--pitch) var(--pitch),
			#080e16;
	}
	.live .column {
		top: 0;
		background: none;
	}
	ol {
		display: flex;
		flex-direction: column;
		justify-content: center;
		height: 100%;
		padding-top: calc(var(--head) - var(--under));
	}
	.live ol {
		display: block;
		height: auto;
		padding: 0;
	}
	li a {
		/* (as many as there are fit under the head line of a low window) */
		--high: min(44px, (100vh - var(--head) - 20px) / var(--n));
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: var(--high);
		pointer-events: auto;
		font-family: var(--display);
		font-size: min(22px, var(--high) * 0.62);
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--ink);
	}
	@media (hover: hover) {
		.tower:not(.live) li a:hover {
			color: var(--amber);
		}
	}
	.live li {
		position: absolute;
		top: 0;
		left: 0;
		width: calc(23 * var(--pitch));
		height: calc(7 * var(--pitch));
	}
	.live li a {
		height: 100%;
	}
	/* the windows write the year; the word is there for those who hear it */
	.live li span {
		opacity: 0;
	}
	.live li:global([data-out]) a:not(:focus-visible) {
		pointer-events: none;
	}
	/* a tower that is not drawn: its years stand in a plain column, wherever the drawing had put them … */
	.tower:not(.live) li {
		transform: none !important;
	}
	/* … and while the drawing is on its way there are only the unlit storeys */
	@media (scripting: enabled) {
		.tower:not(.live, .failed) li a:not(:focus-visible) {
			pointer-events: none;
		}
		.tower:not(.live, .failed) li a:not(:focus-visible) span {
			opacity: 0;
		}
	}
	li a:focus-visible {
		outline-offset: 6px;
	}
	/* where it is never drawn, its years and storeys are gone at night before they reach the head line, which stands clear
	   over them (at the page's end they go up under it). Until the still has gone by, its storeys start out of that dark */
	.column::before {
		content: '';
		position: sticky;
		z-index: 1;
		top: 0;
		display: none;
		height: 132px;
		margin-bottom: -132px;
		background: linear-gradient(rgb(6 13 22) calc(var(--head) * 0.85), rgb(6 13 22 / 0));
		pointer-events: none;
	}
	:global(html:not([data-e1v4-theme='light'])) .failed .column::before {
		display: block;
	}
	@media (scripting: none) {
		:global(html:not([data-e1v4-theme='light'])) .column::before {
			display: block;
		}
	}
</style>
