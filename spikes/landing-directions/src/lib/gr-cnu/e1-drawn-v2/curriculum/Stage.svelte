<script lang="ts">
	// The curriculum, told by one old building and two sheets of tracing paper. The building steps apart into two, and over
	// each the paper comes down: on one the engineers draw its windows, pipes and machines, on the other the architects its
	// yard, its stair and its street, first as they are, then as they are to be. Then the two sheets go over one another
	// (the core, one course of which both take), and what shines through from the lower one is traced on the upper: one
	// drawing of one building (the capstone). The paper is taken up, and the building stands as it was drawn. The page goes on down
	// its street (Along.svelte). Where the title leaves no room for two buildings (a phone, a low stage), the one gets the
	// paper and all of the first drawing, and comes apart into the two once the title has gone.
	//
	// A line lies only on what is not mended yet, and the paper covers the whole of what is seen.
	//
	// Standing still (`still`: less motion asked for, no script, or the pictures did not come) it is the first screen and
	// no more; Still.svelte has the rest.
	import { tick as settled } from 'svelte';
	import PartTabs from '../PartTabs.svelte';
	import Phrases from '../Phrases.svelte';
	import { between, shownBy, type Cam } from '../walk/cam.js';
	import { keep } from '../walk/keep.js';
	import Lines from '../walk/Lines.svelte';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import Sheet, { AWAY } from '../walk/Sheet.svelte';
	import { media as land } from '../walk/media.js';
	import { rollAt, thick } from '../walk/roll.js';
	import { clamp, smooth } from '../walk/timeline.js';
	import { to } from '../site.js';
	import { ALT, CORE, LAST, NEED, OPEN, ROUNDS, TRACKS } from './copy.js';
	import { painter } from './paint.js';
	import { album, media, type End } from './pictures.js';
	import { REEL, deepen, lifted, moment, openingOf, over, parted, through, traced } from './shot.js';
	import * as site from './site.js';
	import { LIES, cutOf, formOf, pairOf, tight, upright, type Form, type Pair, type Room } from './space.js';
	import * as tech from './tech.js';

	let { still = false, onfail, onend }: { still?: boolean; onfail: () => void; onend: (end: End) => void } = $props();

	const PLANS = { tech, site };
	/** What stands, what comes away, what is new: the three drawings of a sheet. */
	const LAYERS = ['BASE', 'OLD', 'DEEP'] as const;
	/** How wide the roll's own picture is drawn, in px, before it is made as thick as the roll is. */
	const TUBE = 56;

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let plate = $state<HTMLElement>();
	let title = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let papers = $state<HTMLElement[]>([]);
	let says = $state<HTMLElement[]>([]);
	let rims = $state<HTMLElement[]>([]);
	let rolls = $state<HTMLElement[]>([]);
	let jump = $state<HTMLElement>();
	let next = $state<HTMLElement>();
	let lines = $state<Record<string, Sheet>>({});
	/** The drawings are put on the page once there is a picture for them. */
	let sheets = $state(false);

	/** The canvas has a picture on it. */
	let drawn = $state(false);
	/** How the two stand on a stage of this size. Known before anything is fetched. */
	let form = $state<Form>('street');
	let alt = $state(OPEN.alt);

	/** What the style sheet has settled about the stage. */
	const room = (el: HTMLElement, head: HTMLElement): Room => {
		const s = el.getBoundingClientRect();
		const t = head.getBoundingClientRect();
		const side = t.left - s.left;
		return { w: el.clientWidth, h: el.clientHeight, side, gutter: clamp(el.clientWidth * 0.028, 20, 40), clear: t.bottom - s.top + 20 };
	};

	$effect(() => {
		if (!stage || !title) return;
		const [el, head] = [stage, title];
		let later = 0;
		// a frame later: the whole stage is set up anew for it, and not while the page is being laid out
		const sized = new ResizeObserver(() => {
			cancelAnimationFrame(later);
			later = requestAnimationFrame(() => (form = formOf(room(el, head))));
		});
		sized.observe(el);
		return () => {
			sized.disconnect();
			cancelAnimationFrame(later);
		};
	});

	$effect(() => {
		if (still || !track || !stage) return;
		return keep(track, stage);
	});

	$effect(() => {
		if (still || view.reduced || calm()) return;
		if (!canvas || !track || !stage || !plate || !title || !jump || !next || !papers[1] || !says[1] || !rims[1] || !rolls[1]) return;
		const [el, head, plateEl, jumpEl, nextEl, scroller] = [stage, title, plate, jump, next, track];
		const want = formOf(room(el, head));
		if (want !== form) {
			form = want;
			return;
		}
		const [paperEls, sayEls, rimEls, rollEls] = [[...papers], [...says], [...rims], [...rolls]];
		const shape = form;
		const cut = cutOf(shape);
		const up = upright(shape);
		/** The one building is alone under the title. */
		const alone = tight(shape);
		const opening = openingOf(alone);
		drawn = false;

		const pictures = album(cut, {
			came: () => {
				sheets = true;
				void settled().then(() => (tick(), paint()));
			},
			fail: onfail
		});
		const brush = painter(canvas, cut, pictures);
		if (!brush) {
			// no canvas to draw on: the page standing still, once this has returned
			queueMicrotask(onfail);
			return () => pictures.stop();
		}

		// ── where everything stands on a stage of this size ──────────────────────────────────
		let w = 0;
		let h = 0;
		/** The camera before the one building: the first view, the one sheet and the last view. */
		let one: Cam = { x: 0, y: 0, k: 1 };
		let pair: Pair;
		const survey = () => {
			const r = room(el, head);
			[w, h] = [r.w, r.h];
			const s = el.getBoundingClientRect();
			const p = plateEl.getBoundingClientRect();
			const lies = LIES[cut];
			const k = p.width / lies.w;
			one = { k, x: lies.x + (s.left - p.left) / k, y: lies.y + (s.top - p.top) / k };
			el.style.setProperty('--column', `${(up ? w - 2 * r.side : w / 2 - r.side - r.gutter).toFixed(1)}px`);
			pair = pairOf(shape, r, Math.max(...sayEls.map((e) => e.offsetHeight)));
			onend({ cam: one, foot: one.y + h / k, cut });
			brush.fit();
		};

		// ── the words ────────────────────────────────────────────────────────────────────────
		const told = (what: string) => [...el.querySelectorAll<HTMLElement>(`[data-o="${what}"]`)];
		const parts = { open: told('open'), say: told('say'), deep: told('deep'), core: told('core'), last: told('last') };
		const was = new WeakMap<HTMLElement, Record<string, string>>();
		/** Set a style, or a custom property, only when it is another than it was. */
		const put = (e: HTMLElement, name: string, v: string) => {
			let own = was.get(e);
			if (!own) was.set(e, (own = {}));
			if (own[name] === v) return;
			own[name] = v;
			e.style.setProperty(name, v);
		};
		const fade = (els: HTMLElement[], v: number) => {
			for (const e of els) put(e, '--o', clamp(v).toFixed(3));
		};

		// ── the two sheets ───────────────────────────────────────────────────────────────────
		/** A sheet covers a part of the stage (x, y, width, height), from its top as far down as the roll: at its left end, at its right. */
		type Laid = { x: number; y: number; w: number; h: number; edge: [number, number] | null };
		const px = (v: number) => `${v.toFixed(1)}px`;
		const lay = (i: number, s: Laid | null, film: number) => {
			const paper = paperEls[i];
			put(paper, 'visibility', s ? 'visible' : 'hidden');
			put(rimEls[i], 'visibility', s ? 'visible' : 'hidden');
			if (!s) return;
			put(paper, '--film', film.toFixed(3));
			const [l, r] = s.edge ?? [s.h, s.h];
			const at = (v: number) => s.y + Math.min(s.h, Math.max(0, v));
			put(paper, 'clip-path', `polygon(${px(s.x)} ${px(s.y)}, ${px(s.x + s.w)} ${px(s.y)}, ${px(s.x + s.w)} ${px(at(r))}, ${px(s.x)} ${px(at(l))})`);
			// the edge along which the other sheet lies
			const rim = rimEls[i];
			if (up) {
				put(rim, 'transform', `translate(0, ${px(i ? s.y : s.y + s.h)})`);
				put(rim, 'opacity', i || !s.edge || Math.min(l, r) >= s.h ? film.toFixed(3) : '0');
			} else {
				put(rim, 'transform', `translate(${px(i ? s.x : s.x + s.w)}, 0)`);
				put(rim, 'opacity', film.toFixed(3));
				put(rim, 'clip-path', `inset(0 -40px ${px(Math.max(0, h - at(i ? l : r)))} -40px)`);
			}
		};
		/** A roll at the edge of its sheet, `t` of the way through its time; `way` 1 while it is laid, -1 while it is taken up. */
		const turn = (i: number, s: Laid | null, t: number, way: 1 | -1) => {
			const box = rollEls[i];
			const there = !!s?.edge && t > 0 && t < 1;
			put(box, 'visibility', there ? 'visible' : 'hidden');
			if (!there) return;
			const [l, r] = s.edge!;
			put(box, 'left', px(s.x));
			put(box, 'top', px(s.y));
			put(box, 'width', px(s.w));
			put(box, 'height', px(s.h));
			const tube = box.firstElementChild as HTMLElement;
			put(tube, 'transform', `translate(0, ${px((l + r) / 2)}) rotate(${(Math.atan((r - l) / s.w) - Math.PI / 2).toFixed(5)}rad)`);
			put(tube, '--long', px(s.w * 1.08 + 40));
			put(tube, '--thick', ((thick(w) * (way > 0 ? 1.2 - 0.35 * t : 0.85 + 0.35 * t)) / TUBE).toFixed(3));
		};

		let done = false;
		let clock = 0;
		let now = -1;
		let target = 0;
		let raf = 0;
		let before = 0;

		/** Everything on the stage at the page's time `now` and the opening's `clock`. */
		function paint() {
			if (!w || now < 0) return;
			const m = moment(now, alone);
			const { kind, t } = m;
			const { panes, seam } = pair;
			const long = up ? h : w;
			const [d, s, o] = [through(m, 'deep'), through(m, 'slide'), through(m, 'one')];
			const [deep, slide, trace, off] = [deepen(d, alone), over(s), traced(o), lifted(through(m, 'lift'))];
			const gone = kind === 'last';

			// one building, then two, then the two over one another: how near they are, 1 – 0 – 1
			const near = slide || 1 - (alone ? parted(d) : opening.apart(clock));
			const cams = [between(panes[0].cam, one, near), between(panes[1].cam, one, near)] as const;
			// each has its own half of the stage, but for the part where one sheet lies over the other
			const lap = alone ? near : slide;
			const [ends, begins] = [seam + (long - seam) * lap, seam * (1 - lap)];

			// the paper: down over each of the two, then off the one
			const part = (i: number): Laid => {
				const [from, to] = i ? [begins, long] : [0, ends];
				return up ? { x: 0, y: from, w, h: to - from, edge: null } : { x: from, y: 0, w: to - from, h, edge: null };
			};
			const lifting = kind === 'lift' ? rollAt(1 - off, h, w) : null;
			for (const i of [0, 1]) {
				const u = opening.laid[i](clock);
				const p = part(i);
				if (u < 1) p.edge = rollAt(u, p.h, p.w);
				else if (lifting) p.edge = lifting;
				const there = !gone && u > 0 && sheets;
				// where the two begin as one there is one sheet, and one roll; the other is seen as they come apart
				lay(i, there ? p : null, i && alone && !slide ? smooth(0, 0.5, 1 - near) : 1);
				if (u < 1) turn(i, there && !(alone && i) ? p : null, u, 1);
				else turn(i, there && lifting && !i ? p : null, off, -1);

				const rect = shownBy(cams[i], w, h);
				const first = opening.drawn(clock);
				const own = PLANS[TRACKS[i].id];
				for (const layer of LAYERS) {
					const sheet = lines[`${TRACKS[i].id}-${layer}`];
					if (!there || (layer === 'DEEP' && deep <= 0)) sheet?.set(rect, w, AWAY);
					else if (layer === 'BASE') sheet?.set(rect, w, { on: 1, gone: 0, new: clamp(first / 0.8) });
					else if (layer === 'OLD') sheet?.set(rect, w, { on: 1 - 0.62 * deep, gone: own.OLD.gone.length ? clamp((first - 0.35) / 0.65) : 0, new: 0 });
					else sheet?.set(rect, w, { on: 1, gone: 0, new: deep });
				}
				// once they are one, what the engineers drew is drawn again on the sheet over theirs
				if (i) lines.traced?.set(rect, w, there && trace > 0 ? { on: 1, gone: 0, new: trace } : AWAY);
				// the words lie on their own sheet
				const { x, y } = panes[i];
				const on = i ? begins - seam : 0;
				put(sayEls[i], 'transform', up ? `translate(${px(x)}, ${px(y + on)})` : `translate(${px(x + on)}, ${px(y)})`);
			}

			const flat = opening.laid[1](clock);
			const has = brush!.draw({ cams, ends, begins, upright: up, seam: alone ? 0 : (1 - near) * (1 - flat), up: gone || lifting ? { cam: one, edge: lifting ?? [0, 0] } : undefined });
			if (has && !drawn) drawn = true;
			else if (brush!.lost() && drawn) drawn = false;

			const lead = 1 - (alone ? smooth(0, 0.16, d) : smooth(0, 0.2, s));
			fade(parts.open, lead);
			put(jumpEl, 'visibility', lead > 0 ? 'visible' : 'hidden');
			fade(parts.say, (alone ? smooth(0.24, 0.4, d) : 1) * (1 - smooth(0, 0.16, s)));
			fade(parts.deep, alone ? smooth(0.44, 0.56, d) : smooth(0, 0.3, deep));
			fade(parts.core, (alone ? smooth(0.62, 0.8, s) : smooth(0.44, 0.64, s)) * (1 - smooth(0.26, 0.4, o)));
			fade(parts.last, smooth(0.42, 0.58, o));
			// the core is told on the part where the two sheets lie over one another, from its edge
			for (const e of parts.core) put(e, 'transform', up ? `translate(0, ${px(Math.max(0, begins + 24 - e.offsetTop))})` : `translate(${px(Math.max(0, begins + 28 - e.offsetLeft))}, 0)`);
			const on = smooth(0.66, 0.92, through(m, 'lift'));
			put(nextEl, 'opacity', on.toFixed(3));
			put(nextEl, 'visibility', on > 0 ? 'visible' : 'hidden');

			alt =
				kind === 'first' ? (clock < 2400 ? OPEN.alt : alone ? ALT.sheet : ALT.base)
				: kind === 'deep' && t < 0.5 ? ALT.base
				: kind === 'deep' || kind === 'both' || (kind === 'slide' && t < 0.6) ? ALT.deep
				: gone || (kind === 'lift' && t > 0.5) ? ALT.done
				: ALT.one;
		}

		/** One frame: the page's time follows the scroll, and the opening's clock runs while its picture is there. */
		function step(at: number) {
			raf = 0;
			const dt = before ? Math.min(50, at - before) : 16;
			before = at;
			now = now < 0 ? target : now + (target - now) * (1 - 0.8 ** (dt / 16.7));
			if (Math.abs(target - now) < 0.0002) now = target;
			const m = moment(now, alone);
			const limit = pictures.get(`${cut}/old`) ? opening.long : 0;
			// a reader who scrolls does not wait for the opening to play
			clock = m.kind !== 'first' ? opening.long : Math.max(Math.min(clock + dt, limit), opening.long * smooth(0, 0.86, m.t));
			paint();
			if (now !== target || clock < limit) tick();
			else before = 0;
		}
		function tick() {
			if (!raf && !done) raf = requestAnimationFrame(step);
		}

		survey();
		const undo = onframe(() => {
			const r = scroller.getBoundingClientRect();
			const length = r.height - (el.offsetHeight + parseFloat(getComputedStyle(scroller).paddingTop));
			target = length > 0 ? clamp(-r.top / length) : 0;
			// a link or a step back in history can cross the whole stage at once
			if (now >= 0 && Math.abs(target - now) * REEL > 1) now = target;
			tick();
		});
		const sized = new ResizeObserver(() => {
			survey();
			paint();
		});
		sized.observe(el);
		// the building after the work is fetched once the page has loaded, or at the first scroll
		let waiting = 0;
		const fill = () => {
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			pictures.fill();
		};
		const later = () => (waiting = window.setTimeout(fill, 600));
		addEventListener('scroll', fill, { passive: true });
		if (document.readyState === 'complete') later();
		else addEventListener('load', later);

		return () => {
			done = true;
			undo();
			sized.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			pictures.stop();
		};
	});
</script>

<section class="shown" class:still bind:this={track} style:--reel={REEL} aria-labelledby="curriculum-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage {form}" bind:this={stage}>
		<div class="in">
			<!-- the photograph where the canvas will draw it -->
			<div class="plate" bind:this={plate}>
				<img class="whole" src={media('d/old')} alt={still ? OPEN.alt : ''} width="3200" height="3320" loading="lazy" decoding="async" fetchpriority="high" />
				<img class="cut" src={media('p/old')} alt={still ? OPEN.alt : ''} width="1624" height="2842" loading="lazy" decoding="async" fetchpriority="high" />
			</div>
			{#if !still}
				<div class="screen moves" role="img" aria-label={alt}><canvas bind:this={canvas} class:drawn></canvas></div>
				{#each TRACKS as t, i (t.id)}
					<div class="paper moves" bind:this={papers[i]}>
						<div class="film" style:background-image="url({land('trace.webp')})"></div>
						{#if sheets}
							{#each LAYERS as layer (layer)}
								<Sheet plan={PLANS[t.id][layer]} bind:this={lines[`${t.id}-${layer}`]} />
							{/each}
							{#if i}<Sheet plan={tech.DEEP} bind:this={lines.traced} />{/if}
						{/if}
						<div class="say" bind:this={says[i]} data-o="say" style:--o={1}>
							<h2><Phrases of={t.name} /></h2>
							<dl>
								<div><dt>{ROUNDS[0]}</dt><dd><Phrases of={t.base} /></dd></div>
								<div class="deep" data-o="deep" style:--o={0}><dt>{ROUNDS[1]}</dt><dd><Phrases of={t.deep} /></dd></div>
							</dl>
						</div>
					</div>
					<div class="rim moves" class:after={i} bind:this={rims[i]}></div>
				{/each}
				{#each TRACKS as t, i (t.id)}
					<div class="rolls moves" aria-hidden="true" bind:this={rolls[i]}>
						<div class="roll" style:--tube="{TUBE}px">
							<div class="sides"></div>
							<div class="tube" style:background-image="url({land('roll.webp')})"></div>
						</div>
					</div>
				{/each}
			{/if}

			<div class="open" bind:this={title} data-o="open" style:--o={1}>
				<h1 id="curriculum-title"><Lines lines={OPEN.title} /></h1>
				<p><Phrases of={OPEN.lead} /> <a class="under" href="#{NEED.id}" bind:this={jump}>{OPEN.jump}</a></p>
			</div>
			{#if !still}
				<div class="open tell moves" data-o="core" style:--o={0}>
					<h2><Phrases of={CORE.name} /></h2>
					<p><Phrases of={CORE.line} /></p>
				</div>
				<div class="open tell moves" data-o="last" style:--o={0}>
					<h2><Phrases of={LAST.name} /></h2>
					<p><Phrases of={LAST.line} /></p>
					<a class="under" href={to(LAST.next.path)} bind:this={next}>{LAST.next.label}</a>
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.shown {
		position: relative;
		height: calc(var(--reel) * 100svh + 100svh);
		padding-top: var(--head-h);
		box-sizing: border-box;
		background: var(--ground);
		color: var(--paper-ink);
	}
	.stage {
		position: sticky;
		top: var(--head-h);
		height: calc(100svh - var(--head-h));
		overflow: hidden;
		container-type: size;
		/* the colour of its sky */
		background: #b4cce2;
	}
	/* every measure of the stage is taken from the stage itself: `--k` px to a unit of the photograph, whose building stands
	   in the middle, with the hills behind it under the title and the street before it at the foot */
	.in {
		position: absolute;
		inset: 0;
		--side: max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad)));
		/* the title ends here, as it does on the pages before this one */
		--head: clamp(192px, 26cqh, 252px);
		--drop: clamp(18px, 2.6cqh, 30px);
		/* ... and a link under the last words, over the hills */
		--clear: calc(var(--head) - var(--drop) + 42px);
		--from: 0;
		--sky: 460;
		--wide: 1600;
		--k: max(100cqw / 1600, min(100cqw / 790, (100cqh - var(--clear)) / 744), 100cqh / (1116 + var(--sky)));
		/* the px over the stage: down to the hills' top under the title, or to the street at the foot */
		--over: min(372 * var(--k) - var(--clear), 1116 * var(--k) - 100cqh);
	}
	.plate {
		position: absolute;
		left: calc(50cqw - (800 - var(--from)) * var(--k));
		top: calc(-1 * var(--sky) * var(--k) - var(--over));
		width: calc(var(--wide) * var(--k));
		height: calc((1200 + var(--sky)) * var(--k));
	}
	.plate img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.plate .cut {
		display: none;
	}
	.moves {
		display: block;
	}
	.screen,
	canvas,
	.paper,
	.film {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	canvas {
		display: block;
		opacity: 0;
	}
	canvas.drawn {
		opacity: 1;
	}

	.tabs {
		position: absolute;
		inset: var(--head-h) 0 auto 0;
		z-index: 2;
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--paper-ink-3: #3b434d;
		--paper-rule: transparent;
		--ring: var(--lamp-deep);
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	.open {
		position: absolute;
		left: var(--side);
		right: var(--side);
		bottom: calc(100cqh - var(--head) + var(--drop));
		opacity: var(--o);
		pointer-events: none;
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: clamp(4px, 1cqh, 12px);
	}
	.open .under {
		--ring: var(--lamp-deep);
		margin-left: 10px;
		white-space: nowrap;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		pointer-events: auto;
	}
	.tell {
		right: auto;
		max-width: calc(100cqw - 2 * var(--side));
	}
	.tell h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	/* under the words, which stand as high as the others do */
	.tell .under {
		position: absolute;
		left: 0;
		top: 100%;
		margin: clamp(6px, 1.2cqh, 12px) 0 0;
		visibility: hidden;
	}

	/* the two sheets: each covers its own part of the stage, and carries the words about it */
	.paper,
	.rim,
	.rolls {
		visibility: hidden;
		pointer-events: none;
	}
	.film {
		background: #f1eee6 0 0 / 512px;
		opacity: calc(0.68 * var(--film, 1));
	}
	.say {
		position: absolute;
		left: 0;
		top: 0;
		width: var(--column, 40cqw);
		opacity: var(--o);
	}
	.say h2 {
		font-size: clamp(16px, calc(9px + 0.7cqw), 20px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
	}
	dl > div {
		display: grid;
		align-content: start;
	}
	dt {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1.6;
	}
	dd {
		font-size: 15px;
		line-height: 1.56;
	}
	.deep {
		color: color-mix(in srgb, var(--paper-ink) calc(var(--o) * 100%), var(--paper-ink-2));
	}
	/* in a row: the name, what comes first, what comes after it */
	.street .say,
	.tall .say {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 2fr);
		column-gap: clamp(14px, 1.6cqw, 28px);
	}
	.street dl,
	.tall dl {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
		column-gap: inherit;
	}
	/* a list: the name, and under it one after the other */
	:is(.sky, .low, .phone) dl > div {
		grid-template-columns: 78px minmax(0, 1fr);
		margin-top: 6px;
	}
	:is(.sky, .low, .phone) dt {
		line-height: calc(1.56 * 15px);
	}
	:is(.low, .phone) .deep {
		opacity: var(--o);
		color: inherit;
	}

	/* the edge of a sheet along the other: a hair of its thickness and a little shade on what lies under it */
	.rim {
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		height: 100%;
	}
	.rim::before {
		content: '';
		position: absolute;
		inset-block: 0;
		left: 0;
		width: 22px;
		background: linear-gradient(90deg, rgb(62 52 38 / 0.42) 0 1px, rgb(62 52 38 / 0.2) 1px, rgb(62 52 38 / 0.07) 8px, rgb(62 52 38 / 0));
	}
	.rim.after::before {
		transform-origin: 0 0;
		transform: scaleX(-1);
	}
	:is(.tall, .phone) .rim {
		width: 100%;
		height: 0;
	}
	:is(.tall, .phone) .rim::before {
		inset: 0 0 auto 0;
		width: auto;
		height: 22px;
		background: linear-gradient(180deg, rgb(62 52 38 / 0.42) 0 1px, rgb(62 52 38 / 0.2) 1px, rgb(62 52 38 / 0.07) 8px, rgb(62 52 38 / 0));
	}
	:is(.tall, .phone) .rim.after::before {
		transform: scaleY(-1);
	}

	/* the roll: a tube of the same paper across its sheet, with its shadow on the photograph under it and the turn of the
	   sheet over it. Drawn upright and laid on its side, the light on its upper half. */
	.rolls {
		position: absolute;
		overflow: hidden;
	}
	.roll {
		position: absolute;
		left: 50%;
		top: 0;
		width: 0;
		height: 0;
		will-change: transform;
	}
	.sides,
	.tube {
		position: absolute;
		top: calc(var(--long, 0px) / -2);
		height: var(--long, 0px);
	}
	.sides {
		left: -100px;
		width: 200px;
		transform: scaleX(var(--thick, 1));
		background: linear-gradient(270deg, rgb(74 66 54 / 0) 0, rgb(74 66 54 / 0.04) 16%, rgb(74 66 54 / 0.1) 28%, rgb(74 66 54 / 0.28) 38%, rgb(74 66 54 / 0.28) 50%, rgb(24 28 34 / 0.5) 50%, rgb(24 28 34 / 0.5) 62%, rgb(24 28 34 / 0.26) 72%, rgb(24 28 34 / 0.09) 86%, rgb(24 28 34 / 0) 100%);
	}
	.tube {
		left: calc(var(--tube) / -2);
		width: var(--tube);
		transform: scaleX(var(--thick, 1));
		background: #e8e3d8 0 0 / 100% 100%;
	}

	/* upright: the title as high as on the other pages, the two one above the other */
	@container (max-aspect-ratio: 9/10) {
		.in {
			--head: clamp(214px, 27.5cqh, 264px);
			--drop: 18px;
		}
	}
	@container (max-width: 599px) and (max-aspect-ratio: 9/10) {
		.in {
			--head: clamp(196px, 25cqh, 250px);
			--from: 300;
			--sky: 760;
			--wide: 1120;
		}
		.plate .whole {
			display: none;
		}
		.plate .cut {
			display: block;
		}
	}

	/* lying down: the title on fewer rows */
	@container (max-height: 460px) and (min-aspect-ratio: 9/10) {
		.in {
			--head: 158px;
			--drop: 14px;
		}
	}

	/* standing still: the first screen, wherever the page had come to */
	.still {
		height: auto;
	}
	.still [data-o] {
		--o: 1 !important;
	}
	.still .stage {
		position: relative;
		top: 0;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.shown {
			height: auto;
		}
		.stage {
			position: relative;
			top: 0;
		}
		.moves {
			display: none;
		}
	}
</style>
