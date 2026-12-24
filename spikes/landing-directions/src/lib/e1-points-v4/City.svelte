<script lang="ts">
	// What is written into the second place (engine/city.ts): over each of its three buildings how many days it took to learn,
	// what runs in the river and what comes out of the network, and in the end how soon the last building knows its ways. The
	// number of buildings that teach can be moved, by hand or with the keyboard: the city and the days answer at once.
	import { getSite } from './context.js';
	import { say } from './copy.js';
	import { ALL, BEAT, daysAfter, ROOFS, seenAt, type TaughtState } from './engine/city.js';
	import { clamp, mix, smooth } from './engine/ease.js';
	import type { Points } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import type { Kind } from './engine/places.js';
	import type { Hush } from './engine/water.js';
	import { boxOf, fade, onFaces, put, unmarked } from './written.js';

	const site = getSite();
	const words = $derived(say.city[site.lang]);
	const MOST = ALL - 1;
	/** how quiet the picture goes behind each piece of writing */
	const QUIET: Record<string, number> = { days: 0.7, common: 0.85, tell: 0.9, by: 0.9 };
	/** when the third begins to learn: its days are counted by the time its windows are lit, and can be read before the city comes */
	const THIRD = BEAT.second - 1;

	let box = $state<HTMLElement>(), tell = $state<HTMLElement>(), track = $state<HTMLElement>();
	const roofs: HTMLElement[] = $state([]);
	const at: Partial<Record<'days' | 'common' | 'by', HTMLElement>> = $state({});
	/** what the three have counted so far, and how many teach */
	let count = $state([1, 1, 1]), passed = $state(3), teachers = $state(MOST);
	const days = $derived(daysAfter(teachers));

	let told: TaughtState | undefined, key = '', held = false, ends = [0, 0], sky: [number, number] = [0, 0];
	/** half sizes and offsets of what is written, from the point each stands at */
	const boxes: Record<string, Hush['at']> = {};
	onFaces(() => (key = ''));

	/** Puts everything where the buildings are on a view of this size; `a`: how far the place is there at all, `name`: where its
	 *  name stands. Returns the boxes of what is written, for the picture to go quiet behind it. */
	export function show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind, name?: Rect): Hush[] | undefined {
		const s = (told = eng?.told.city);
		if (!box) return;
		if (!s || a <= 0.02) {
			fade(box, 0);
			return;
		}
		fade(box, a);
		const t = s.clock, phone = kind === 'phone', full = [0, 1, 2].map(daysAfter);
		const upto = [smooth(BEAT.alone, BEAT.alone + 1.1, t), clamp((t - BEAT.first) / 1.5), clamp((t - THIRD) / 0.85)];
		const now = full.map((d, i) => Math.max(1, Math.round(d * upto[i])));
		if (now.some((d, i) => d !== count[i])) count = now;
		const n = s.asked === undefined ? MOST : Math.round(s.n);
		if (teachers !== n) teachers = n;

		// (the city: how many have learned, and how soon the next one does)
		const ones = Math.min(MOST, Math.max(3, Math.round(s.n)));
		if (passed !== ones) passed = ones;

		const size = `${w} ${h} ${kind} ${site.lang} ${Math.round(name?.w ?? 0)}`;
		if (size !== key) {
			boxes.tell = tell ? boxOf(tell, box) : [0, 0, 0, 0];
			sky = [phone ? boxes.tell[0] - boxes.tell[2] : (name?.x ?? 40), tell?.offsetTop ?? 0];
			const from = phone ? 34 : Math.max((name ? name.x + name.w : 0) + 48, 0.4 * w), to = phone ? w - 34 : Math.min(boxes.tell[0] - boxes.tell[2] - 56, from + 0.34 * w);
			ends = [from, Math.max(from + 120, to)];
			if (at.by) at.by.style.left = `${from.toFixed(1)}px`;
			for (const [id, el] of Object.entries(at)) if (el) {
				el.style.transform = '';
				boxes[id] = boxOf(el, box);
			}
			roofs.forEach((el, i) => {
				if (!el || !box) return;
				el.style.transform = '';
				boxes[`r${i}`] = boxOf(el, box);
			});
			if (track) Object.assign(track.style, { left: `${(ends[0] - 22).toFixed(1)}px`, width: `${(ends[1] - ends[0] + 44).toFixed(1)}px` });
			key = size;
		}
		const all: Hush[] = [];
		/** writes a piece at a point of the view, and has the picture go quiet behind it */
		const say_ = (id: string, el: HTMLElement | undefined, x: number, y: number, k: number, quiet: number, soft: number) => {
			put(el, x, y);
			fade(el, k);
			const b = boxes[id];
			if (k > 0.02 && b?.[2]) all.push({ at: [x + b[0], y + b[1], b[2], b[3]], a: quiet * k * a, soft });
		};
		// over the roofs, and under the head line
		const high = 72 + 2 * (boxes.r1?.[3] ?? 0);
		const town = smooth(BEAT.town - 0.35, BEAT.town, t);
		const come = [smooth(BEAT.alone - 0.1, BEAT.alone + 0.3, t), smooth(BEAT.first - 0.1, BEAT.first + 0.3, t), smooth(THIRD - 0.1, THIRD + 0.3, t)];
		// (the first is quiet before what comes back to it does)
		const home = 0.25 * town + 0.75 * smooth(BEAT.home.from + 1.8, BEAT.home.from + 2.6, t);
		let over = 0;
		const gone = [BEAT.first, THIRD, BEAT.town].map((x) => smooth(x - 0.4, x - 0.12, t));
		ROOFS.forEach((r, i) => {
			// (a phone has room for one number: each takes the place of the last, where the result will stand)
			const [x, y] = phone ? sky : seenAt(s, r);
			if (i === 2) over = Math.min(x, w - 64 - Math.max(boxes.r2?.[2] ?? 0, boxes.r3?.[2] ?? 0));
			say_(`r${i}`, roofs[i], i === 2 && !phone ? over : i ? x : Math.max(x, sky[0]), phone ? y : Math.max(y, high), come[i] * (phone ? 1 - gone[i] : 1 - (i ? town : home)), 0.6, phone ? 20 : 34);
		});
		// (the city is counted where the third was)
		say_('r3', roofs[3], phone ? sky[0] : over, phone ? sky[1] : w < 1.2 * h ? high : Math.max(0.19 * h, high), smooth(BEAT.town, BEAT.town + 0.35, t) * (1 - smooth(BEAT.told - 0.2, BEAT.told + 0.3, t)), 0.6, phone ? 20 : 34);
		// by the river, and behind the network
		const [rx, ry] = seenAt(s, w < 1.2 * h ? [-0.03, 0.82, 2.6] : [-0.62, 0.74, 3.4]);
		say_('days', at.days, rx, ry, phone ? 0 : smooth(1.5, 1.9, t) * (1 - (w < 1.2 * h ? smooth(2.5, 2.9, t) : smooth(3, 3.4, t))), QUIET.days, 34);
		const [cx, cy] = seenAt(s, phone ? [0.3, -0.12, 3.4] : [0.42, -0.1, 2.7]);
		say_('common', at.common, cx, cy, phone ? 0 : smooth(2.9, 3.3, t) * (1 - smooth(6.6, 7, t)), QUIET.common, 34);

		const done = smooth(BEAT.told, BEAT.told + 0.45, t), hand = smooth(BEAT.last + 1, BEAT.last + 1.5, t), x = mix(ends[0], ends[1], (s.asked === undefined ? MOST : s.n) / MOST);
		fade(track, hand);
		track?.style.setProperty('--at', `${(x - ends[0]).toFixed(1)}px`);
		fade(at.by, hand);
		fade(tell, done);
		if (boxes.by && hand > 0.02) all.push({ at: boxes.by, a: QUIET.by * hand * a, soft: 40 });
		if (boxes.tell && done > 0.02) all.push({ at: boxes.tell, a: QUIET.tell * done * a * (phone ? 0.8 : 1), soft: phone ? 22 : 70 });
		return all;
	}

	const ask = (n: number) => {
		if (told) told.asked = Math.round(clamp(n / MOST) * MOST);
	};
	const from = (e: PointerEvent) => {
		if (box) ask(((e.clientX - box.getBoundingClientRect().left - ends[0]) / (ends[1] - ends[0])) * MOST);
	};
	const onDown = (e: PointerEvent) => {
		if (e.button) return;
		held = true;
		track?.setPointerCapture(e.pointerId);
		if (told && told.asked === undefined) told.n = MOST;
		from(e);
	};
	const onKey = (e: KeyboardEvent) => {
		const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
		if (by === undefined && e.key !== 'Home' && e.key !== 'End') return;
		e.preventDefault();
		if (told && told.asked === undefined) told.n = MOST;
		ask(by === undefined ? (e.key === 'Home' ? 0 : MOST) : (told?.asked ?? teachers) + by);
	};
</script>

<div class="written" bind:this={box}>
	{#each words.learned as line, i (i)}
		<p class="at roof" class:first={i === 0} bind:this={roofs[i]}><span>{line}<b>{words.days(count[i])}</b></span></p>
	{/each}
	<p class="at roof" bind:this={roofs[3]}><span>{words.by(passed)}<b>{words.days(daysAfter(passed))}</b></span></p>
	<p class="at days" bind:this={at.days}><span>{words.river}</span></p>
	<p class="at common" bind:this={at.common}><span>{words.common}</span></p>
	<p class="by" bind:this={at.by}>{words.by(teachers)}</p>
	<div
		class="track"
		role="slider"
		tabindex="0"
		aria-label={words.slider}
		aria-valuemin={0}
		aria-valuemax={MOST}
		aria-valuenow={teachers}
		aria-valuetext="{words.by(teachers)}, {words.days(days)}"
		style:--steps={MOST}
		bind:this={track}
		onpointerdown={onDown}
		onpointermove={(e) => held && from(e)}
		onpointerup={() => (held = false)}
		onpointercancel={() => (held = false)}
		onselectstart={unmarked}
		onkeydown={onKey}
	>
		<i></i>
	</div>
	<p class="tell" style:--tint="#ffcf92" bind:this={tell}>
		<strong><b>{words.days(days)}</b></strong>
		<span>{words.took[0]}<br />{words.took[1]}</span>
		<small>{words.on}</small>
	</p>
</div>

<style>
	.roof span {
		text-align: center;
		transform: translate(-50%, calc(-100% - 8px));
	}
	.roof b {
		display: block;
		font-family: var(--display);
		font-size: 2.1em;
		line-height: 1.12;
		font-weight: 380;
		letter-spacing: -0.02em;
		color: #ffcf92;
	}
	/* (the first stands at the side of the view: its lines start where its roof ends) */
	.first span {
		text-align: left;
		transform: translate(0, calc(-100% - 8px));
	}
	:global(.track.phone) .roof span {
		display: flex;
		flex-direction: column-reverse;
		text-align: left;
		transform: none;
		font-size: 15px;
	}
	:global(.track.phone) .roof b {
		margin-bottom: 4px;
		font-size: 42px;
		line-height: 1;
		font-weight: 400;
		letter-spacing: -0.03em;
	}
	:global(.track.phone) .roof b:lang(ko) {
		font-size: 34px;
		line-height: 42px;
	}
	:global(.track.phone) .tell small {
		display: none;
	}
	.common span {
		transform: translate(-50%, 0);
	}
	/* (each is one number and not a column of them: a 1 needs no more room than it has) */
	.roof b,
	.tell strong {
		font-variant-numeric: normal;
	}
	/* a dot for every building of the city, and the hand on the last that teaches */
	.track {
		bottom: calc(var(--foot) - 8px);
		height: 44px;
	}
	.track::before,
	.track::after {
		content: '';
		position: absolute;
		left: 22px;
		top: 20px;
		width: calc(100% - 44px);
		height: 4px;
		margin-left: -2px;
		background: radial-gradient(circle at 2px 2px, #ffcf92 1.4px, transparent 2px) 0 0 / calc((100% - 4px) / var(--steps)) 4px;
		padding-right: 4px;
	}
	.track::before {
		opacity: 0.42;
	}
	.track::after {
		clip-path: inset(0 calc(100% - var(--at, 100%) - 4px) 0 0);
	}
	.track i {
		left: 22px;
		top: 22px;
	}
	.by {
		position: absolute;
		left: 0;
		bottom: calc(var(--foot) + 40px);
		margin: 0;
		font-size: var(--note);
		line-height: 1.5;
		font-weight: 470;
		font-variant-numeric: tabular-nums;
	}
</style>
