<script lang="ts">
	// ?prob=a (scenes/prob-year.ts): what stands beside the office block while its evenings are laid over one
	// another. A hill of light, one step for each evening at the number of rooms in use on it, on a line from none
	// to all of them; the evenings so far; and how many rooms to plan the cooling for, a line that starts at all of
	// them and moves in with every evening. Its words keep the place where it ends, and it moves under them; once
	// the year is there it grows to its whole height beside them. Over the frame it stands in the sky, held
	// to the photograph (its foot, the building's corner) and clear of the words; under a frame on a window held
	// upright (`ground`) it lies beneath the words. Three windows carry their own share, written at their sills.
	// The scene draws the moment: this follows it frame by frame, and by a still it is the whole year.
	import { onMount, untrack } from 'svelte';
	import { getSite } from '../context.js';
	import { thinned, underHead } from '../motion.js';
	import { EVENINGS, ROOMS } from './scenes/prob-year-model.js';
	import { FOCUS, TALL, keyed, roomsAfter, roomsIn, theYear, watchYear, wholeYear, yearSays, type Evening } from './scenes/prob-year.js';

	let {
		stage,
		zoom = 1,
		fade = 1,
		upright = false,
		ground = false,
		moves = false
	}: {
		stage: 'wait' | 'live' | 'still';
		/** The slow zoom the page gives the picture: what is written at the windows goes with it. */
		zoom?: number;
		/** How far the frame's words have come. */
		fade?: number;
		/** The frame stands over its words (then only the windows' shares are written on it). */
		upright?: boolean;
		/** Under the words, in their column. */
		ground?: boolean;
		/** The frame scrolls with the page, so what is written thins under the head line. */
		moves?: boolean;
	} = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const { plan } = theYear();
	/** the rooms planned for in the end */
	const enough = roomsAfter(EVENINGS);
	const keys = keyed();

	let root: HTMLElement;
	let canvas: HTMLCanvasElement | undefined = $state();
	let bar: HTMLElement | undefined = $state();
	let held: HTMLElement | undefined = $state();
	let counted: HTMLElement | undefined = $state();
	let said: HTMLElement | undefined = $state();
	let rooms: HTMLElement | undefined = $state();
	let shares: HTMLElement | undefined = $state();

	/** What stands beside the line: the sentence, broken where it reads best or so that its lines are shorter; the number with a
	 *  line under it; the number; or nothing. */
	type Says = 'whole' | 'tight' | 'brief' | 'number' | 'none';
	/** Where things stand, in px of the box this fills. `k`: the size of the type, 1 on a wide window. */
	type Place = {
		x0: number;
		x1: number;
		foot: number;
		high: number;
		top: number;
		/** where the evenings' number stands: at the top, but clear of the hill's shoulder where that is under it */
		up: number;
		k: number;
		says: Says;
		from: [number, number];
		sills: { x: number; y: number; w: number; turn: number }[];
	};
	let place = $state.raw<Place | null>(null);
	/** By a still: its picture has come (a picture that has not leaves nothing to write on). */
	let stands = $state(false);
	const there = $derived(!!place && (stage === 'live' || (stage === 'still' && stands)));

	/** The type goes no smaller than this over the frame, and lower only (to the second) where words would be left out. */
	const LEAST = [0.62, 0.54];
	/** px of what is written beside the line: its words, its number, and how far from the line they stand */
	const small = (k: number) => Math.min(19, Math.max(Math.min(13, 12 + (k - LEAST[1]) / 0.08), 17 * k));
	const big = (k: number) => Math.min(54, Math.max(24, 45 * k));
	const off = (k: number) => Math.min(16, Math.max(9, 14 * k));
	let rule: CanvasRenderingContext2D | null = null;
	/** px so many letters take (the number's are cut narrower and set closer than the canvas has them) */
	const wide = (text: string, px: number, number = false) => {
		rule ??= document.createElement('canvas').getContext('2d')!;
		rule.font = `${number ? 470 : 400} ${px}px ${getComputedStyle(root).fontFamily}`;
		return rule.measureText(text).width * (number ? { en: 0.86, ko: 0.98 }[lang] : 1);
	};
	const linesOf = (says: Says) => {
		const whole = says === 'whole' || says === 'tight';
		return whole ? [yearSays.lead[lang], ...yearSays.enough(says === 'tight')[lang]] : says === 'brief' ? [yearSays.brief[lang]] : [];
	};
	/** px its words take in height */
	const tall = (says: Says, k: number) => (says === 'none' ? 0 : 1.32 * linesOf(says).length * small(k) + 1.2 * big(k) + 2);
	/** Under its words the line keeps clear of them by so many px, and there is room for this share of its height at least: enough
	 *  to be seen, and more than the few steps past the line reach up to. */
	const CLEAR = 7;
	const SHORT = 0.12;
	const fits = (says: Says, k: number, height: number, width: number) => {
		const [s, b] = [small(k), big(k)];
		const whole = says === 'whole' || says === 'tight';
		const sum = wide(yearSays.rooms(enough)[lang], b, true) + (whole ? 0.08 * s + wide(yearSays.goes[lang], s) : 0);
		return (1 - SHORT) * height >= tall(says, k) + CLEAR && width >= Math.max(sum, ...linesOf(says).map((line) => wide(line, s)));
	};
	/** As much of it as there is room for, and the type as large as that allows, from `k` down to `least`. */
	const settle = (k: number, least: number, height: number, width: (k: number) => number): Pick<Place, 'k' | 'says'> => {
		for (const some of [['whole', 'tight'], ['brief'], ['number']] as Says[][])
			for (let at = k; at > least - 0.001; at -= 0.02) {
				const says = some.find((one) => fits(one, at, height, width(at)));
				if (says) return { k: at, says };
			}
		return { k, says: 'none' };
	};

	/** The size of the canvas's margin round the hill, for its glow. */
	const PAD = 44;
	/** (under the words it keeps within the column's own margin) */
	const side = $derived(ground ? 16 : PAD);
	const over = $derived(place ? { x: Math.floor(place.x0 - side), y: Math.floor(place.top - PAD), w: Math.ceil(place.x1 - place.x0 + 2 * side), h: Math.ceil(place.foot - place.top + PAD + 24) } : null);
	/** how far along the foot the line stands for so many rooms: in the end between the step of the last number that is enough
	 *  and the next one's */
	const along = (of: number) => Math.min(1, (of - plan[EVENINGS] + enough + 0.5) / ROOMS);
	const LINE = along(plan[EVENINGS]);
	const at = $derived(place ? place.x0 + LINE * (place.x1 - place.x0) : 0);
	/** how much of its whole height the line has while it moves under its words */
	const low = $derived(place && place.says !== 'none' ? 1 - (tall(place.says, place.k) + CLEAR) / (place.foot - place.top) : 1);

	/** px of its height below which a hill is no hill: then there is none, nor what is written by it */
	const LOWEST = 20;
	/** the evenings' number, px, with what is counted over it; what the two lines take above the hill; and how much of the hill's
	 *  height stands under them (on a narrow hill they reach the tallest steps) */
	const counts = (k: number) => Math.min(20, Math.max(12.5, 18 * k));
	const above = (px: number) => 2 * 1.2 * px + 2;
	const { bars } = wholeYear();
	const under = (px: number, across: number) => {
		const to = 1.05 * Math.max(wide(yearSays.counts[lang], px), wide(yearSays.count(EVENINGS)[lang], px)) + 4;
		return bars.reduce((most, b, c) => ((c - 0.5) * (across / ROOMS) < to ? Math.max(most, b) : most), 0);
	};

	const measure = () => {
		if (!root) return;
		const w = root.clientWidth;
		const h = root.clientHeight;
		if (!w || !h) return;
		if (ground) {
			const foot = h - 24;
			const words = settle(Math.min(1, Math.max(0.7, w / 460)), LEAST[1], foot, (k) => (1 - LINE) * w - off(k));
			// (the steps under the evenings' number keep clear of it)
			const px = counts(words.k);
			const high = Math.min(foot / 1.12, (foot - above(px) - 8) / Math.max(0.01, under(px, w)));
			place = { x0: 0, x1: w, foot, high, top: 0, up: 0, ...words, from: [0, 0], sills: [] };
			return;
		}
		const host = root.parentElement!;
		const pic = host.querySelector<HTMLElement>('.pic')!;
		const [px, py, pw, ph] = [pic.offsetLeft, pic.offsetTop, pic.clientWidth, pic.clientHeight];
		// the photograph covers the picture's box round its point of interest, as the frame draws it (FilmScene.svelte)
		const map = upright ? TALL : [0, 0, 1, 1];
		const [fx, fy] = upright ? [0.5, 0.5] : FOCUS;
		const ac = pw / ph;
		const ai = (16 / 9) * (map[2] / map[3]);
		const [zx, zy] = ac > ai ? [1, ai / ac] : [ac / ai, 1];
		const X = (u: number) => px + (((u - map[0]) / map[2] - (1 - zx) * fx) / zx) * pw;
		const Y = (v: number) => py + (((v - map[1]) / map[3] - (1 - zy) * fy) / zy) * ph;
		const sills = keys.map(({ sill: [a, b, c, d] }) => ({ x: X(a), y: Y(b), w: Math.hypot(X(c) - X(a), Y(d) - Y(b)), turn: Math.atan2(Y(d) - Y(b), X(c) - X(a)) }));
		const from: [number, number] = [px + pw * 0.5, py + ph * 0.62];
		// The three shares are read against one another: a window that shows less of the building, and so not all three
		// of them (with the page's slow zoom, and the width of what is written), has none.
		const inside = sills.every((s) => s.x > px + 6 && s.x + 34 < px + pw * 0.98 - 6);
		if (upright) {
			place = { x0: 0, x1: 0, foot: 0, high: 0, top: 0, up: 0, k: 0.8, says: 'none', from, sills: inside ? sills : [] };
			return;
		}
		const words = host.querySelector<HTMLElement>('.words')!;
		const box = words.getBoundingClientRect();
		const all = host.getBoundingClientRect();
		const head = parseFloat(getComputedStyle(host).getPropertyValue('--head')) || 64;
		const x0 = box.left - all.left;
		// up to the building's corner, less a little air
		const x1 = X(0.4235) - 14;
		// its foot is where the photograph has the low roofs' line, unless the words need the room
		const foot = Math.round(Math.min(Y(0.655), box.top - all.top - (h < 520 ? 32 : 46)));
		const room = foot - head - (moves ? 38 : h < 520 ? 14 : 26);
		const size = (high: number) => Math.max(LEAST[0], Math.min(1.2, (x1 - x0) / 560, high / 215));
		const free = Math.min((Y(1) - Y(0)) * 0.34, room / 1.14);
		// (lower where the evenings' number has to stand over its tallest steps)
		const most = counts(size(free));
		const high = Math.min(free, (room - above(most)) / Math.max(0.01, under(most, x1 - x0)));
		// (its words may go on to the building's corner)
		const k0 = size(high);
		const { k, says } = settle(k0, Math.min(k0, LEAST[1]), high * 1.14, (k) => (1 - LINE) * (x1 - x0) + 12 - off(k));
		// a title long enough to reach the windows has them: then their shares are not written
		const line = document.createRange();
		const met = [...words.children].some((el) => {
			line.selectNodeContents(el);
			return [...line.getClientRects()].some((r) =>
				sills.some((s) => r.right - all.left > s.x - 8 && r.left - all.left < s.x + 40 && r.bottom - all.top > s.y - 6 && r.top - all.top < s.y + 24)
			);
		});
		const top = foot - high * 1.14;
		const up = Math.min(top, foot - under(counts(k), x1 - x0) * high - above(counts(k)));
		place = { x0, x1: high < LOWEST ? x0 : x1, foot, high, top, up, k, says, from, sills: met || !inside ? [] : sills };
	};

	// ---------------------------------------------------------------- the light

	const W = 32;
	const L = 128;
	/** A piece of light drawn once and laid down many times: `a` its strength across (-1..1) and up (0..1), and its colour. */
	const piece = (w: number, h: number, a: (x: number, y: number) => number, c: (y: number) => [number, number, number]) => {
		const cv = document.createElement('canvas');
		cv.width = w;
		cv.height = h;
		const g = cv.getContext('2d')!;
		const d = g.createImageData(w, h);
		for (let j = 0; j < h; j++) {
			const y = 1 - (j + 0.5) / h;
			const [r, gr, b] = c(y);
			for (let i = 0; i < w; i++) d.data.set([r, gr, b, Math.round(255 * Math.min(1, a(((i + 0.5) / w) * 2 - 1, y)))], (j * w + i) * 4);
		}
		g.putImageData(d, 0, 0);
		return cv;
	};
	let light: { thread: HTMLCanvasElement; tip: HTMLCanvasElement; glow: HTMLCanvasElement } | null = null;
	const threadAt = (x: number) => Math.exp(-Math.pow(x / 0.5, 4));
	const made = () =>
		(light ??= {
			thread: piece(W, L, (x, y) => threadAt(x) * (0.54 + 0.42 * y), (y) => [232 + 23 * y, 178 + 44 * y, 116 + 58 * y]),
			tip: piece(W, 16, (x, y) => threadAt(x) * 0.96 * Math.pow(1 - y, 1.6), () => [255, 222, 174]),
			glow: piece(64, 64, (x, y) => Math.exp(-4.5 * x * x) * Math.min(1, (1 - y) / 0.34) ** 1.5, () => [255, 186, 112])
		});

	let drew = '';
	const paint = (e: Evening) => {
		if (!canvas || !place || !over) return;
		const { x0, x1, foot, high } = place;
		const q = Math.min(3, window.devicePixelRatio || 1);
		const w = Math.round(over.w * q);
		const h = Math.round(over.h * q);
		let sum = 0;
		for (let c = 0; c <= ROOMS; c++) sum += e.bars[c] * (c + 1);
		const is = `${w} ${h} ${x0} ${foot} ${high} ${sum.toFixed(5)} ${e.past.toFixed(2)}`;
		if (is === drew) return;
		drew = is;
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		const g = canvas.getContext('2d')!;
		const { thread, tip, glow } = made();
		g.setTransform(q, 0, 0, q, -over.x * q, -over.y * q);
		g.clearRect(over.x, over.y, over.w, over.h);
		g.globalCompositeOperation = 'lighter';
		// the light stands on the line and none of it lies below
		g.save();
		g.beginPath();
		g.rect(over.x, over.y, over.w, foot - over.y);
		g.clip();
		const step = (x1 - x0) / ROOMS;
		const near = Math.max(9, step * 2.6);
		const far = Math.max(26, step * 8);
		for (let c = 0; c <= ROOMS; c++) {
			const up = e.bars[c] * high;
			if (up < 0.15) continue;
			const x = x0 + c * step;
			// past the line the evenings fade: on those the number is not enough
			const own = 1 - 0.62 * Math.min(1, Math.max(0, c - e.past - 0.2));
			const on = own * Math.min(1, up / 5);
			g.globalAlpha = 0.17 * on;
			g.drawImage(glow, x - near, foot - up - near * 0.6, near * 2, up + near * 0.6);
			g.globalAlpha = 0.035 * on;
			g.drawImage(glow, x - far, foot - up - far * 0.6, far * 2, up + far * 0.6);
			g.globalAlpha = own;
			g.drawImage(thread, x - step * 0.48, foot - up, step * 0.96, up);
			g.drawImage(tip, x - step * 0.48, foot - up - Math.min(5, up * 0.5), step * 0.96, Math.min(5, up * 0.5));
		}
		g.restore();
	};

	const show = (e: Evening) => {
		if (place && bar && held) {
			const part = along(e.plan);
			bar.style.translate = `${(part * (place.x1 - place.x0)).toFixed(2)}px 0`;
			bar.style.scale = `1 ${(low + (1 - low) * e.line).toFixed(4)}`;
			held.style.scale = `${part.toFixed(5)} 1`;
			bar.style.opacity = held.style.opacity = e.said.toFixed(3);
		}
		if (counted) {
			const says = yearSays.count(e.count)[lang];
			if (counted.textContent !== says) counted.textContent = says;
			counted.style.opacity = e.counted.toFixed(3);
		}
		if (said) said.style.opacity = e.said.toFixed(3);
		if (rooms) {
			const says = yearSays.rooms(roomsIn(e.plan))[lang];
			if (rooms.textContent !== says) rooms.textContent = says;
		}
		if (shares) shares.style.opacity = e.keyed.toFixed(3);
		paint(e);
	};

	onMount(() => {
		const host = root.parentElement!;
		// (on the next frame: what is placed anew must not change what is being measured)
		let soon = 0;
		const ro = new ResizeObserver(() => {
			cancelAnimationFrame(soon);
			soon = requestAnimationFrame(measure);
		});
		ro.observe(root);
		for (const el of ground ? [] : host.querySelectorAll('.words, .low, .pic')) ro.observe(el);
		measure();
		document.fonts?.ready.then(measure);
		return () => {
			cancelAnimationFrame(soon);
			ro.disconnect();
		};
	});
	// (another shape of the window, or the other language, changes where things stand)
	$effect(() => {
		void upright;
		void moves;
		void lang;
		untrack(measure);
	});
	$effect(() => {
		if (stage !== 'still') return;
		// the picture that stands: the one of the two the window shows
		const host = root.closest('.scene, .head');
		const img = [...(host?.querySelectorAll<HTMLImageElement>('.frame > img') ?? [])].find((i) => i.offsetWidth);
		if (!img) return;
		let gone = false;
		const come = () => {
			if (!gone) stands = img.naturalWidth > 0;
		};
		if (img.complete) come();
		img.addEventListener('load', come);
		return () => {
			gone = true;
			img.removeEventListener('load', come);
		};
	});
	$effect(() => {
		if (!there) return;
		void lang;
		void canvas;
		void over;
		void low;
		void bar;
		void held;
		void said;
		void rooms;
		void counted;
		void shares;
		drew = '';
		if (stage === 'still') return untrack(() => show(wholeYear()));
		return watchYear((e) => untrack(() => show(e)));
	});
</script>

<div
	bind:this={root}
	class="year"
	class:ground
	class:ko={lang === 'ko'}
	style:opacity={fade < 1 ? fade.toFixed(3) : undefined}
	style:--k={place?.k.toFixed(3)}
	style:--small={place ? `${small(place.k).toFixed(2)}px` : undefined}
	style:--big={place ? `${big(place.k).toFixed(2)}px` : undefined}
	style:--off={place ? `${off(place.k).toFixed(1)}px` : undefined}
>
	{#if ground || !upright}<p class="heard">{yearSays.heard()[lang]}</p>{/if}
	{#if there && place && over}
		<div class="seen" aria-hidden="true">
			{#if place.x1 > place.x0}
				<div class="hill" {@attach moves && thinned} style:left="{over.x}px" style:top="{over.y}px" style:width="{over.w}px" style:height="{over.h}px"><canvas bind:this={canvas}></canvas></div>
				<i class="foot" {@attach moves && thinned} style:left="{place.x0}px" style:top="{place.foot}px" style:width="{place.x1 - place.x0}px"></i>
				<i class="held" bind:this={held} {@attach moves && thinned} style:left="{place.x0}px" style:top="{place.foot}px" style:width="{place.x1 - place.x0}px"></i>
				<i class="bar" bind:this={bar} {@attach moves && thinned} style:left="{place.x0}px" style:top="{place.top}px" style:height="{place.foot - place.top}px"></i>
				<div class="count" {@attach moves && underHead} style:left="{place.x0}px" style:top="{place.up}px" style:font-size="{counts(place.k)}px"><span>{yearSays.counts[lang]}</span><strong bind:this={counted}></strong></div>
				<div class="ends" {@attach moves && underHead} style:left="{place.x0}px" style:top="{place.foot}px" style:width="{place.x1 - place.x0}px"><span>0</span><span>{yearSays.all[lang]}</span></div>
				{#if place.says !== 'none'}
					{@const whole = place.says === 'whole' || place.says === 'tight'}
					{@const lines = whole ? yearSays.enough(place.says === 'tight')[lang] : place.says === 'brief' ? [yearSays.brief[lang]] : []}
					<div class="says" {@attach moves && underHead} style:left="{at}px" style:top="{place.top}px">
						<div bind:this={said}>
							{#if whole}<span class="bit">{yearSays.lead[lang]}</span>{/if}
							<span class="sum"><strong bind:this={rooms}></strong>{#if whole && yearSays.goes[lang]}<span class="bit">{yearSays.goes[lang]}</span>{/if}</span>
							<span class="bit">{#each lines as part, i (i)}{i ? ' ' : ''}<span>{part}</span>{/each}</span>
						</div>
					</div>
				{/if}
			{/if}
			{#if !ground && place.sills[0]?.w > 33}
				<div
					class="shares"
					bind:this={shares}
					{@attach moves && thinned}
					style:scale={zoom !== 1 ? zoom.toFixed(4) : undefined}
					style:transform-origin="{place.from[0].toFixed(1)}px {place.from[1].toFixed(1)}px"
				>
					{#each keys as key, i (i)}
						{@const s = place.sills[i]}
						<span style:left="{s.x}px" style:top="{s.y}px"><i style:width="{s.w}px" style:rotate="{s.turn}rad"></i>{key.says[lang]}</span>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.year {
		position: absolute;
		inset: 0;
		pointer-events: none;
		color: #fff;
		font-variant-numeric: tabular-nums;
	}
	.ground {
		position: relative;
		inset: auto;
		height: clamp(134px, 24svh, 250px);
	}
	/* (where the scene's still stood until now, the canvas begins with the year already there, film/scenes/prob-year.ts) */
	.seen {
		position: absolute;
		inset: 0;
		animation: comes 0.6s ease-out;
	}
	@keyframes comes {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.seen {
			animation: none;
		}
	}
	.seen > * {
		position: absolute;
	}
	.hill canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
	.foot {
		height: 1px;
		background: rgb(255 255 255 / 0.36);
	}
	/* What is planned for: its line, and as much of the foot as it covers. */
	.bar {
		width: 1.5px;
		margin-left: -0.75px;
		background: #fff;
		transform-origin: 50% 100%;
	}
	.held {
		height: 2px;
		background: rgb(255 255 255 / 0.9);
		transform-origin: 0 50%;
	}
	.count {
		line-height: 1.2;
		white-space: nowrap;
	}
	.count > * {
		display: block;
	}
	.count span {
		color: rgb(255 255 255 / 0.9);
	}
	.ends {
		display: flex;
		justify-content: space-between;
		padding-top: 7px;
		font-size: clamp(12.5px, calc(15px * var(--k)), 16px);
		line-height: 1.2;
		color: rgb(255 255 255 / 0.82);
	}
	.says {
		padding-left: var(--off);
		white-space: nowrap;
		font-variant-numeric: proportional-nums;
	}
	.says > div {
		display: grid;
		justify-items: start;
	}
	.bit {
		font-size: var(--small);
		line-height: 1.32;
		color: rgb(255 255 255 / 0.9);
	}
	.bit > span {
		display: block;
	}
	/* the number, and what follows it on its line */
	.sum {
		display: flex;
		align-items: baseline;
		font-size: var(--big);
		line-height: 1.08;
		margin: 0.02em 0 0.1em -0.03em;
	}
	.sum .bit {
		margin-left: 0.08em;
		line-height: 1;
	}
	strong {
		font: inherit;
	}
	.count strong {
		font-weight: 480;
	}
	.sum strong {
		font-weight: 470;
		font-stretch: 90%;
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.018em;
	}
	.ko .sum strong {
		font-stretch: 100%;
	}
	.shares > span {
		position: absolute;
		padding-top: 3px;
		font-size: clamp(11px, calc(13px * var(--k)), 14px);
		line-height: 1;
		font-weight: 520;
		text-shadow: 0 0 6px rgb(10 14 20 / 0.7);
	}
	.shares {
		inset: 0;
	}
	/* the sill the share belongs to */
	.shares i {
		position: absolute;
		left: 0;
		top: 0;
		height: 1px;
		background: rgb(255 255 255 / 0.85);
		transform-origin: 0 0;
	}
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
