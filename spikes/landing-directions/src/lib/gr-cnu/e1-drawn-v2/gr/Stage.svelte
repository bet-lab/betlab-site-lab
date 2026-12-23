<script lang="ts">
	// What green remodelling is, told by one old building from one place, the lens drawing back twice: its wall, the
	// whole of it, the neighbourhood round it. The wall stands in five parts, each one work further on — read in a
	// thermal image, its windows changed, wrapped, finished and shaded, measured again. Then the whole building, its wall
	// done and its roof and ground floor not: the tracing paper is rolled over all of it, the pencil draws what is still to
	// be done, and behind the roll, as it is taken up, that is done too. Then the hillside, with this one building
	// mended: the paper comes down over everything, and the pencil goes from one to the next of the buildings that wait.
	// The paper stays, and the page goes on upon it.
	//
	// A line lies only on what is not mended yet, and the paper covers the whole of what is seen.
	//
	// On a screen held upright the wall is seen five times through one window of it, one above another, with the words
	// beside each; the words about the whole building stand on the ground under its picture.
	//
	// Standing still (`still`: less motion asked for, no script, or the pictures did not come) it is the wall in its five
	// parts and no more; Still.svelte has the rest.
	import { tick as settled } from 'svelte';
	import PartTabs from '../PartTabs.svelte';
	import Lines from '../walk/Lines.svelte';
	import { keep } from '../walk/keep.js';
	import { between, shownBy, type Cam } from '../walk/cam.js';
	import { calm, onframe, view } from '../walk/view.svelte.js';
	import Sheet, { AWAY } from '../poc/land/Sheet.svelte';
	import { media as land } from '../poc/land/media.js';
	import { leftOf, rightOf, rollAt, thick } from '../poc/land/roll.js';
	import { clamp, sheetAt, smooth } from '../poc/land/timeline.js';
	import Phrases from './Phrases.svelte';
	import { ALONG, HOUSE, NAMES, OPEN, ROUND, TOWN, WORKS } from './copy.js';
	import { painter, type Piece, type Pt } from './paint.js';
	import { STRIP, TOWN as FAROFF, album, media, type Cut, type Look } from './pictures.js';
	import { OPENING, REEL, come, moment, sketched, spread, until, type Moment } from './shot.js';
	import { CUTS, FAR, H, MESH, W, houseCam, narrow, townCam } from './space.js';
	import { HOUSES, type House } from './town.js';
	import { WORK } from './work.js';

	let { still = false, onfail }: { still?: boolean; onfail: () => void } = $props();

	let track = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let plate = $state<HTMLElement>();
	let strips = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let panel = $state<HTMLElement>();
	/** What lies on the photograph's side of the roll, and on the paper's. */
	let shades = $state<HTMLElement>();
	let lit = $state<HTMLElement>();
	let laid = $state<HTMLElement>();
	let pencilled = $state<HTMLElement>();
	let names = $state<HTMLElement>();
	let roll = $state<HTMLElement>();
	let work = $state<Sheet>();
	let houses = $state<Record<string, Sheet>>({});
	/** The drawings are put on the page with the pictures they are drawn on. */
	let sheets = $state(false);

	/** The canvas has a picture on it. */
	let drawn = $state(false);
	/** The stage is upright: the wall in bands. Known before anything is fetched. */
	let tall = $state(false);
	/** The roof and the ground floor are done: how, instead of what was still to do. */
	let done = $state(false);
	let alt = $state(OPEN.alt);

	const KEYS = Object.keys(HOUSES) as House[];
	const LOOKS: Look[] = ['heat', 'win', 'wool', 'done', 'cool'];
	/** How wide the roll's own picture is drawn, in px, before it is made as thick as the roll is. */
	const TUBE = 56;
	/** A stage lower than this, in px (a phone on its side), has no sky over the neighbourhood for the words. */
	const LOW = 460;
	/** Through the sheet's time over the building: the paper covers everything; the roll has taken half of it up. */
	const ALL_LAID = 0.5;
	const HALF_UP = 0.845;
	const upright = (el: HTMLElement) => el.clientWidth / Math.max(1, el.clientHeight) < 1.1;

	$effect(() => {
		if (!stage) return;
		const el = stage;
		let later = 0;
		// a frame later: the whole stage is set up anew for it, and not while the page is being laid out
		const sized = new ResizeObserver(() => {
			cancelAnimationFrame(later);
			later = requestAnimationFrame(() => (tall = upright(el)));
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
		if (!canvas || !track || !stage || !plate || !strips || !panel || !shades || !lit || !laid || !pencilled || !names || !roll) return;
		const want = upright(stage);
		if (want !== tall) {
			tall = want;
			return;
		}
		const el = stage;
		const scroller = track;
		const low = panel;
		const tube = roll;
		const rows = names;
		const [plateEl, stripsEl] = [plate, strips];
		const cut: Cut = tall ? 'p' : 'd';
		drawn = false;

		const pictures = album(cut, { came: () => (tick(), paint()), fail: onfail });
		const brush = painter(canvas, cut, pictures);
		if (!brush) {
			// no canvas to draw on: the page standing still, once this has returned
			queueMicrotask(onfail);
			return () => pictures.stop();
		}

		// ── where everything stands on a stage of this size ──────────────────────────────────
		type Band = { cam: Cam; top: number; foot: number };
		let w = 0;
		let h = 0;
		/** How much of the stage's foot the words take while the whole building is seen. */
		let foot = 0;
		let wall: Cam = { x: 0, y: 0, k: 1 };
		let house: Cam = wall;
		let bands: Band[] = [];
		const survey = () => {
			const s = el.getBoundingClientRect();
			w = el.clientWidth;
			h = el.clientHeight;
			foot = getComputedStyle(low).display === 'none' ? 0 : low.offsetHeight;
			house = houseCam(w, h - foot, foot > 0);
			el.style.setProperty('--free', `${((504 - house.x) * house.k).toFixed(0)}px`);
			if (cut === 'd') {
				const r = plateEl.getBoundingClientRect();
				const k = r.width / W;
				wall = { k, x: (s.left - r.left) / k, y: (s.top - r.top) / k };
			} else {
				bands = [...stripsEl.children].map((strip) => {
					const b = strip.getBoundingClientRect();
					const r = strip.firstElementChild!.getBoundingClientRect();
					const k = r.width / STRIP.w;
					return { cam: { k, x: STRIP.x - (r.left - s.left) / k, y: STRIP.y - (r.top - s.top) / k }, top: b.top - s.top, foot: b.bottom - s.top };
				});
			}
			brush.fit();
		};

		// ── what is seen at a moment ─────────────────────────────────────────────────────────
		const has = (i: number) => pictures.has(LOOKS[i]) && (i !== 3 || pictures.has('mesh'));
		/** The wall in five parts, side by side; `t` of the way back from it. */
		const parts = (cam: Cam, t: number): Piece[] => {
			const left = cam.x - 30 / cam.k;
			const right = cam.x + (w + 30) / cam.k;
			// going back, the finished part grows over the others to both sides
			const out = smooth(0, 0.62, t);
			const comes = LOOKS.map((_, i) => (has(i) ? come(i, clock) : 0));
			const e = [left, ...CUTS].map((x, i) => {
				const stands = right + (x - right) * comes[i];
				return stands + ((i === 4 ? right : left) - stands) * out;
			});
			const mesh = e[3] - MESH * comes[3] * (1 - out);
			const px = (x: number) => clamp((x - cam.x) * cam.k, 0, w);
			const part = (look: Look, a: number, b: number, shade?: number): Piece => ({ look, cam, box: [px(a), 0, px(b), h], shade: a > cam.x ? shade : undefined });
			return [
				part('old', left, e[0]),
				part('heat', e[0], e[1]),
				part('win', e[1], e[2]),
				part('wool', e[2], mesh, 0.55),
				part('mesh', mesh, e[3], 0.3),
				part('done', e[3], e[4]),
				part('cool', e[4], right)
			];
		};
		/** One window of the wall five times, one above another. Going back, the finished one grows over the others. */
		const stack = (cam: Cam, t: number): Piece[] => {
			const list: Piece[] = [];
			bands.forEach((b, i) => {
				const x = w * (1 - (has(i) ? come(i, clock) : 0));
				list.push({ look: 'old', cam: b.cam, box: [0, b.top, x, b.foot] });
				if (i !== 3) list.push({ look: LOOKS[i], cam: b.cam, box: [x, b.top, w, b.foot] });
			});
			const b = bands[3];
			if (!b) return list;
			const x = w * (1 - (has(3) ? come(3, clock) : 0));
			const grow = smooth(0, 0.66, t);
			list.push({
				look: 'done',
				cam,
				box: [x, b.top * (1 - grow), w, b.foot + (h - b.foot) * grow],
				over: { name: 'p/s-done', alpha: 1 - smooth(0.04, 0.3, t) }
			});
			return list;
		};
		const along = (m: Moment) => (m.kind === 'town' ? smooth(0.14, 0.94, m.t) : m.kind === 'rest' ? 1 : 0);
		const camera = (m: Moment): Cam => {
			if (m.kind === 'house' || m.kind === 'stand') return house;
			if (m.kind === 'wall' || m.kind === 'back') return between(cut === 'd' ? wall : (bands[3]?.cam ?? house), house, m.kind === 'back' ? smooth(0, 1, m.t) : 0);
			return between(house, townCam(w, h, along(m)), m.kind === 'far' ? smooth(0, 1, m.t) : 1);
		};
		/** How far the page's ground has come up over the foot of an upright stage: as high as the words about the building need it, and never lower than the photograph ends. */
		const rise = ({ kind, t }: Moment, cam: Cam) => {
			if (!foot) return 0;
			const words = kind === 'back' ? smooth(0.42, 0.95, t) : kind === 'house' || kind === 'stand' ? 1 : kind === 'far' ? 1 - smooth(0, 0.4, t) : 0;
			return kind === 'wall' ? 0 : Math.max(words, clamp((h - (H - cam.y) * cam.k) / foot));
		};
		const compose = (m: Moment, cam: Cam): Piece[] => {
			if (m.kind === 'wall' || m.kind === 'back') return (cut === 'd' ? parts : stack)(cam, m.kind === 'back' ? m.t : 0);
			const all = [0, 0, w, h] as const;
			if (m.kind !== 'house') return [{ look: 'new', cam, box: all }];
			const { off } = sheetAt(m.t);
			const list: Piece[] = [{ look: 'done', cam, box: all }];
			if (off > 0) {
				// where the roll has passed, the roof and the ground floor are done too
				const [a, b] = rollAt(off, w, h - foot);
				const shape: Pt[] = [[0, 0], [a, 0], [b, h - foot], [b, h], [0, h]];
				list.push({ look: 'new', cam, box: all, shape: off < 1 ? shape : undefined });
			}
			return list;
		};

		// ── the paper, its drawings and the words ────────────────────────────────────────────
		const told = (what: string) => [...el.querySelectorAll<HTMLElement>(`[data-o="${what}"]`)];
		const parts0 = { open: told('open'), title: told('title'), note: told('note'), after: told('after'), shade: told('shade'), town: told('town'), hem: told('hem') };
		const caps = WORKS.map((_, i) => told(`cap${i}`));
		const tags = Object.fromEntries(KEYS.map((k) => [k, told(`name-${k}`)])) as Record<House, HTMLElement[]>;
		const was = new WeakMap<HTMLElement, string>();
		const fade = (els: HTMLElement[], v: number) => {
			const o = clamp(v).toFixed(3);
			for (const e of els) {
				if (was.get(e) === o) continue;
				was.set(e, o);
				e.style.setProperty('--o', o);
			}
		};
		let lying = '-';
		/** The paper across the stage as far as the roll has brought it, or taken it up again. */
		const lay = (f: { laid: number; off: number; foot: number } | null) => {
			const there = f && f.laid > 0 && f.off < 1 ? f : null;
			const key = there ? `${there.laid.toFixed(4)} ${there.off.toFixed(4)} ${there.foot} ${w} ${h}` : '';
			if (key === lying) return;
			lying = key;
			for (const e of [laid!, pencilled!, tube]) e.style.visibility = there ? 'visible' : 'hidden';
			if (!there) {
				for (const e of [shades!, lit!]) e.style.clipPath = '';
				return;
			}
			const tallness = h - there.foot;
			laid!.style.height = tube.parentElement!.style.height = `${tallness}px`;
			const laying = there.off <= 0;
			const u = laying ? there.laid : there.off;
			const edge = rollAt(u, w, tallness);
			const [a, b] = edge;
			// all of it is down: nothing of the photograph shows past the roll
			const [mine, bare] = laying ? [u >= 1 ? '' : leftOf(edge), rightOf(edge)] : [rightOf(edge), leftOf(edge)];
			laid!.style.clipPath = mine;
			// under the picture the words stand on the ground, on neither side of the roll
			pencilled!.style.clipPath = there.foot ? 'inset(0 0 0 100%)' : mine;
			shades!.style.clipPath = there.foot ? '' : bare;
			lit!.style.clipPath = there.foot ? '' : bare;
			tube.style.visibility = laying && u >= 1 ? 'hidden' : 'visible';
			tube.style.transform = `translate(${((a + b) / 2).toFixed(1)}px, -50%) rotate(${Math.atan((a - b) / Math.max(1, tallness)).toFixed(4)}rad)`;
			tube.style.setProperty('--thick', ((thick(w) * (laying ? 1.2 - 0.35 * u : 0.85 + 0.35 * u)) / TUBE).toFixed(3));
			tube.style.setProperty('--way', laying ? '1' : '-1');
		};

		let over = false;
		let clock = 0;
		let now = -1;
		let target = 0;
		let raf = 0;
		let last = 0;

		/** Everything on the stage at the page's time `now` and the opening's `clock`. */
		function paint() {
			if (!w || now < 0) return;
			const m = moment(now);
			const { kind, t } = m;
			const cam = camera(m);
			const has0 = brush!.draw(compose(m, cam), cut === 'p' && (kind === 'wall' || kind === 'back'));
			if (has0 && !drawn) drawn = true;
			else if (brush!.lost() && drawn) drawn = false;

			const near = kind === 'wall' ? 1 : kind === 'back' ? 1 - smooth(0, 0.24, t) : 0;
			fade(parts0.open, near);
			caps.forEach((c, i) => fade(c, near * (has(i) ? smooth(0.5, 1, come(i, clock)) : 0)));
			// the whole building: what is still to be done, then how it was
			const arrived = kind === 'back' ? smooth(foot ? 0.78 : 0.62, foot ? 1 : 0.94, t) : kind === 'house' || kind === 'stand' ? 1 : kind === 'far' ? 1 - smooth(0, 0.22, t) : 0;
			fade(parts0.shade, arrived);
			fade(parts0.title, arrived);
			fade(parts0.note, kind === 'house' ? smooth(0.12, 0.3, t) : 0);
			fade(parts0.after, arrived);
			low.style.setProperty('--in', rise(m, cam).toFixed(4));
			// how it was done is told once that can be seen
			done = pictures.has('new') && (kind === 'stand' || kind === 'far' || kind === 'town' || kind === 'rest' || (kind === 'house' && t > (foot ? HALF_UP : ALL_LAID)));

			// the paper is laid on a photograph, and only once that has come
			const sheet = kind === 'house' && pictures.has('done') ? sheetAt(t) : null;
			const hill = (kind === 'town' || kind === 'rest') && pictures.has('new') && !!pictures.get(FAROFF);
			const town = hill ? { laid: kind === 'rest' ? 1 : spread(t), off: 0 } : null;
			if (sheet) work?.set(shownBy(house, w, h - foot), w, { on: 1, gone: sheet.gone, new: sheet.new });
			else work?.set({ x: 0, y: 0, w: 1, h: 1 }, w, AWAY);
			const order = narrow(w, h) ? ALONG : ROUND;
			for (const k of KEYS) {
				const s = kind === 'rest' ? 1 : town ? sketched(order.indexOf(k), order.length, t) : 0;
				houses[k]?.set(town ? shownBy(cam, w, h) : { x: 0, y: 0, w: 1, h: 1 }, w, town ? { on: 1, gone: clamp(s / 0.45), new: clamp((s - 0.1) / 0.9) } : AWAY);
				fade(tags[k], smooth(0.02, 0.3, s));
			}
			if (town) {
				rows.style.setProperty('--ku', `${(cam.k * FAR.k).toFixed(4)}px`);
				rows.style.transform = `translate(${((FAR.x - cam.x) * cam.k).toFixed(1)}px, ${((FAR.y - cam.y) * cam.k).toFixed(1)}px)`;
			}
			// on a stage with no sky the words go before the pencil comes to the roofs behind them
			fade(parts0.town, !town ? 0 : h >= LOW ? 1 : kind === 'rest' ? 0 : 1 - smooth(0.4, 0.48, t));
			fade(parts0.hem, town ? 1 : 0);
			lay(sheet ? { ...sheet, foot } : town ? { ...town, foot: 0 } : null);

			alt =
				kind === 'wall' || (kind === 'back' && t < 0.5)
					? OPEN.alt
					: kind === 'back' || (kind === 'house' && t < 0.1)
						? HOUSE.alt.mid
						: kind === 'house' && t < 0.85
							? HOUSE.alt.sheet
							: kind === 'house' || kind === 'stand' || (kind === 'far' && t < 0.4)
								? HOUSE.alt.done
								: town
									? TOWN.alt.sheet
									: TOWN.alt.far;
		}

		/** One frame: the page's time follows the scroll, and the opening's clock runs while its pictures are there. */
		function step(at: number) {
			raf = 0;
			const dt = last ? Math.min(50, at - last) : 16;
			last = at;
			now = now < 0 ? target : now + (target - now) * (1 - 0.8 ** (dt / 16.7));
			if (Math.abs(target - now) < 0.0002) now = target;
			const m = moment(now);
			const limit = until(has);
			// a reader who scrolls does not wait for the opening to play
			if (m.kind !== 'wall') clock = OPENING;
			else clock = Math.max(Math.min(clock + dt, limit), OPENING * smooth(0, 0.8, m.t));
			paint();
			if (now !== target || clock < limit) tick();
			else last = 0;
		}
		function tick() {
			if (!raf && !over) raf = requestAnimationFrame(step);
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
		// the rest of the way is fetched once the page has loaded, or at the first scroll
		let waiting = 0;
		const fill = () => {
			removeEventListener('scroll', fill);
			removeEventListener('load', later);
			clearTimeout(waiting);
			pictures.fill();
			sheets = true;
			void settled().then(tick);
		};
		const later = () => (waiting = window.setTimeout(fill, 600));
		addEventListener('scroll', fill, { passive: true });
		if (document.readyState === 'complete') later();
		else addEventListener('load', later);

		return () => {
			over = true;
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

<section class="shown" class:still bind:this={track} style:--reel={REEL} aria-labelledby="gr-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage" bind:this={stage}>
		<div class="in">
			<!-- the wall where the canvas will draw it: whole on a wide screen, one window of it five times on an upright one.
			     As it stands; and, for a page that stands still, in its five parts (never fetched otherwise). -->
			<div class="plate" bind:this={plate}>
				{#if !still}
					<img class="moves" src={media('d/old')} alt="" loading="lazy" decoding="async" fetchpriority="high" />
					<img class="moves near" src={media('d/a-old')} alt="" loading="lazy" decoding="async" fetchpriority="high" />
				{/if}
				<img class="made" src={media('d/five')} alt={OPEN.alt} loading="lazy" decoding="async" />
				<img class="made near" src={media('d/a-five')} alt="" loading="lazy" decoding="async" />
			</div>
			<div class="strips" bind:this={strips}>
				{#each LOOKS as look, i (look)}
					<div class="strip" style:--i={i}>
						{#if !still}<img class="moves" src={media('p/s-old')} alt="" loading="lazy" decoding="async" fetchpriority="high" />{/if}
						<img class="made" src={media(`p/s-${look}`)} alt={i ? '' : OPEN.alt} loading="lazy" decoding="async" />
					</div>
				{/each}
			</div>
			{#if !still}
				<div class="screen moves" role="img" aria-label={alt}><canvas bind:this={canvas} class:drawn></canvas></div>
			{/if}

			<div class="shades" bind:this={shades}>
				<div class="brow" data-o="open" style:--o={1}></div>
				<div class="melt" data-o="open" style:--o={1}></div>
				<div class="lane" data-o="open" style:--o={1}></div>
				{#if !still}<div class="dusk moves" data-o="shade" style:--o={0}></div>{/if}
			</div>

			{#if !still}
				<div class="panel moves" bind:this={panel} style:--in={0}></div>
				<div class="laid moves" bind:this={laid}>
					<div class="film" style:background-image="url({land('trace.webp')})"></div>
					{#if sheets}
						<Sheet plan={WORK} bind:this={work} />
						{#each KEYS as k (k)}
							<Sheet plan={HOUSES[k]} at={FAR} bind:this={houses[k]} />
						{/each}
					{/if}
					<div class="hem" data-o="hem" style:--o={0}></div>
				</div>
			{/if}

			<div class="lit" bind:this={lit}>
				<div class="open" data-o="open" style:--o={1}>
					<h1 id="gr-title"><Lines lines={OPEN.title} /></h1>
					<p><Phrases of={OPEN.lead} /></p>
				</div>
				<ol class="caps">
					{#each WORKS as c, i (i)}
						<li data-o="cap{i}">
							<h2><Phrases of={c.name} /></h2>
							<p><Phrases of={c.line} /></p>
						</li>
					{/each}
				</ol>
				{#if !still}
					<div class="say house moves" class:done>
						<h2 class="title" data-o="title" style:--o={0}><Lines lines={HOUSE.title} /></h2>
						<p class="note" data-o="note" style:--o={0}><Lines lines={HOUSE.note} /></p>
						<p class="after" data-o="after" style:--o={0}><Phrases of={HOUSE.done} /></p>
					</div>
				{/if}
			</div>
			{#if !still}
				<div class="pencilled moves" bind:this={pencilled}>
					<div class="say house" aria-hidden="true">
						<p class="title" data-o="title" style:--o={0}><Lines lines={HOUSE.title} /></p>
						<p class="note" data-o="note" style:--o={0}><Lines lines={HOUSE.note} /></p>
					</div>
					<div class="say town" data-o="town" style:--o={0}>
						<h2 class="title"><Lines lines={TOWN.title} /></h2>
						<p><Phrases of={TOWN.lead} /></p>
					</div>
					<ul class="names" bind:this={names}>
						{#each KEYS as k (k)}
							<li data-o="name-{k}" style:--o={0} style:--x={NAMES[k].at[0]} style:--y={NAMES[k].at[1]}>
								<b>{NAMES[k].name}</b><span>{NAMES[k].work}</span>
							</li>
						{/each}
					</ul>
				</div>

				<div class="rolls moves" aria-hidden="true">
					<div class="roll" bind:this={roll} style:--tube="{TUBE}px">
						<div class="sides"></div>
						<div class="tube" style:background-image="url({land('roll.webp')})"></div>
					</div>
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
		color: var(--ink);
	}
	.stage {
		position: sticky;
		top: var(--head-h);
		height: calc(100svh - var(--head-h));
		overflow: hidden;
		container-type: size;
		background: var(--ground);
	}
	/* every measure of the stage is taken from the stage itself. The wall: `--k` px to a two-thousandth of the
	   photograph's width, the coping of its roof at `--top`, the words about its five parts in the `--foot` under it. */
	.in {
		position: absolute;
		inset: 0;
		--side: max(var(--pad), calc((100cqw - var(--max)) / 2 + var(--pad)));
		--head: clamp(192px, 26cqh, 252px);
		--foot: clamp(140px, 18cqh, 164px);
		--k: max(100cqw / 1514, min(100cqw / 1120, (100cqh - var(--head) - var(--foot)) / 323));
		--top: var(--head);
		--left: max(50cqw - 1243 * var(--k), var(--side) + min(230px, 16cqw) - 930.1 * var(--k));
	}
	.plate {
		position: absolute;
		left: var(--left);
		top: calc(var(--top) - 296 * var(--k));
		width: calc(2000 * var(--k));
		height: calc(1125 * var(--k));
	}
	.plate img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.plate .near {
		inset: 8.4314% auto auto 31.25%;
		width: 57.4632%;
		height: 63.4641%;
	}
	.moves {
		display: block;
	}
	.made,
	.strips,
	.lane {
		display: none;
	}
	.screen,
	canvas,
	.shades,
	.laid,
	.film,
	.lit,
	.pencilled {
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

	/* the shades: under the tabs and the title, under the words about the five parts, and on the lane beside the building */
	.brow,
	.melt,
	.lane,
	.dusk {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: var(--o);
	}
	.brow {
		bottom: auto;
		height: calc(var(--top) + 30px);
		background:
			linear-gradient(90deg, rgb(7 12 19 / 0.72) 0, rgb(7 12 19 / 0.56) calc(var(--side) + 300px), rgb(7 12 19 / 0) calc(var(--side) + 660px)),
			linear-gradient(180deg, rgb(7 12 19 / 0.8), rgb(7 12 19 / 0.5) 50%, rgb(7 12 19 / 0.2));
		mask-image: linear-gradient(#000 74%, transparent);
	}
	.melt {
		top: calc(var(--top) + 318 * var(--k));
		background: linear-gradient(180deg, rgb(11 20 32 / 0), rgb(11 20 32 / 0.82) 60px, var(--ground) 108px);
	}
	.dusk {
		background: radial-gradient(48% 74% at 0% 46%, rgb(7 12 19 / 0.9), rgb(7 12 19 / 0.72) 42%, rgb(7 12 19 / 0) 78%);
	}
	.panel {
		display: none;
	}

	/* the words over the photograph */
	.lit {
		pointer-events: none;
	}
	.tabs {
		position: absolute;
		inset: var(--head-h) 0 auto 0;
		z-index: 2;
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--paper-ink: var(--ink);
		--paper-ink-3: rgb(238 240 242 / 0.86);
		--paper-rule: transparent;
		--lamp-deep: var(--glow);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.4), 0 1px 14px rgb(5 9 14 / 0.6);
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	.open {
		position: absolute;
		left: var(--side);
		right: var(--side);
		bottom: calc(100cqh - var(--top) + clamp(18px, 2.6cqh, 30px));
		opacity: var(--o);
		transform: translateY(calc((1 - var(--o)) * -14px));
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: clamp(4px, 1cqh, 12px);
		color: rgb(238 240 242 / 0.94);
	}
	/* one under each part, starting where that part starts */
	.caps {
		position: absolute;
		inset: auto 0 clamp(20px, 4cqh, 40px) 0;
		display: grid;
		grid-template-columns: calc(var(--left) + 930.1 * var(--k)) calc(182 * var(--k)) calc(179.4 * var(--k)) calc(198.7 * var(--k)) minmax(0, 1fr);
		align-items: start;
		list-style: none;
		padding: 0;
	}
	.caps li {
		padding: 0 14px 0 16px;
		opacity: var(--o, 1);
		transform: translateY(calc((1 - var(--o, 1)) * 10px));
	}
	.caps li:first-child {
		padding-left: var(--side);
	}
	.caps li:last-child {
		padding-right: var(--pad);
	}
	.caps h2 {
		font-size: clamp(15px, 6px + 0.78cqw, 18px);
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
	}
	.caps p {
		margin-top: 5px;
		max-width: 20em;
		font-size: clamp(13px, 7px + 0.5cqw, 15px);
		line-height: 1.58;
		color: var(--ink-2);
	}
	@media (scripting: enabled) {
		.caps li {
			opacity: var(--o, 0);
		}
	}

	.say {
		position: absolute;
		left: var(--side);
	}
	.title {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.say.house {
		top: clamp(64px, 17cqh, 170px);
		width: min(352px, var(--free, 400px) - var(--side) - 26px);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	.say.house > * {
		opacity: var(--o);
	}
	.note {
		margin-top: 18px;
		line-height: 1.62;
	}
	.after {
		position: absolute;
		inset: 0 0 auto 0;
		font-size: clamp(17px, calc(12px + 0.56vw), 21px);
		font-weight: var(--fw-ui);
		letter-spacing: -0.012em;
		line-height: 1.56;
	}
	/* on the photograph the drawing's own words are not said twice; once the work is done, how it was done stands in the title's place */
	.lit .say.house:not(.done) .after,
	.lit .say.house.done :is(.title, .note),
	.lit .note {
		visibility: hidden;
	}

	/* the paper: over everything that is seen */
	.laid,
	.pencilled {
		visibility: hidden;
		pointer-events: none;
	}
	.film {
		background: #f1eee6 0 0 / 512px;
		opacity: 0.7;
	}
	.pencilled {
		color: var(--paper-ink);
	}
	.pencilled .say {
		text-shadow: none;
	}
	.say.town {
		top: clamp(40px, 8.4cqh, 84px);
		width: min(560px, 100cqw - 2 * var(--side));
		opacity: var(--o);
	}
	.say.town p {
		margin-top: 14px;
		max-width: 33em;
		color: var(--paper-ink);
	}
	/* the stage's foot goes over into the paper the page goes on upon */
	.hem {
		position: absolute;
		inset: auto 0 0 0;
		height: clamp(60px, 14cqh, 130px);
		background: linear-gradient(180deg, rgb(239 236 229 / 0), var(--paper));
		opacity: var(--o);
	}
	/* a name over the left end of each roof, in the picture's own measure (`--ku` px to a unit) */
	.names {
		position: absolute;
		left: 0;
		top: 0;
		list-style: none;
		padding: 0;
		--ku: 1px;
	}
	.names li {
		position: absolute;
		left: calc(var(--x) * var(--ku));
		top: calc(var(--y) * var(--ku));
		transform: translateY(-100%);
		width: max-content;
		display: flex;
		flex-direction: column;
		opacity: var(--o);
		line-height: 1.36;
		text-shadow:
			0 0 3px rgb(240 237 229),
			0 0 6px rgb(240 237 229),
			0 0 12px rgb(240 237 229),
			0 0 20px rgb(240 237 229);
	}
	.names b {
		font-size: 15px;
		font-weight: var(--fw-item);
	}
	.names span {
		font-size: 13px;
	}

	/* the roll: a tube of the same paper across the height of the picture, its shadow on the photograph before it and
	   the turn of the sheet behind it. `--way` turns the two round when it goes back up. */
	.rolls {
		position: absolute;
		inset: 0 0 auto 0;
		height: 100%;
		overflow: hidden;
		pointer-events: none;
	}
	.roll {
		position: absolute;
		left: 0;
		top: 50%;
		width: 0;
		height: 112%;
		visibility: hidden;
		will-change: transform;
	}
	.sides,
	.tube {
		position: absolute;
		inset-block: 0;
	}
	.sides {
		left: -100px;
		width: 200px;
		transform: scaleX(calc(var(--way, 1) * var(--thick, 1)));
		background: linear-gradient(90deg, rgb(74 66 54 / 0) 0, rgb(74 66 54 / 0.04) 16%, rgb(74 66 54 / 0.12) 28%, rgb(74 66 54 / 0.34) 38%, rgb(74 66 54 / 0.34) 50%, rgb(7 12 19 / 0.62) 50%, rgb(7 12 19 / 0.62) 62%, rgb(7 12 19 / 0.34) 72%, rgb(7 12 19 / 0.12) 86%, rgb(7 12 19 / 0) 100%);
	}
	.tube {
		left: calc(var(--tube) / -2);
		width: var(--tube);
		transform: scaleX(var(--thick, 1));
		background: #e8e3d8 0 0 / 100% 100%;
	}

	/* nearer a square: the wall across the whole width with the words close under it; the whole building over its words */
	@container (max-aspect-ratio: 27/20) {
		.in {
			--foot: 200px;
			--low: clamp(156px, 20cqh, 216px);
			--top: max(var(--head), 100cqh - var(--foot) - 323 * var(--k));
		}
		.caps {
			inset: calc(var(--top) + 323 * var(--k) + 26px) 0 auto 0;
		}
		.caps li {
			padding: 0 8px 0 12px;
		}
		.panel {
			display: block;
			position: absolute;
			inset: auto 0 0 0;
			height: var(--low);
			background: var(--ground);
			transform: translateY(calc((1 - var(--in)) * 100%));
		}
		.panel::before {
			content: '';
			position: absolute;
			inset: auto 0 100% 0;
			height: 90px;
			background: linear-gradient(180deg, rgb(11 20 32 / 0), var(--ground));
			opacity: min(1, var(--in) * 3);
		}
		.dusk {
			display: none;
		}
		.say.house {
			top: calc(100cqh - var(--low) + 12px);
			width: min(34em, 100cqw - 2 * var(--side));
			text-shadow: none;
		}
		.title :global(.for-d) {
			display: none;
		}
		.title :global(.for-p) {
			display: inline;
		}
		.note {
			margin-top: 12px;
			color: var(--ink-2);
		}
		.lit .say.house:not(.done) .note {
			visibility: visible;
		}
	}

	/* upright: one window of the wall five times, one above another, on the page's own ground */
	@container (max-aspect-ratio: 11/10) {
		.in {
			--zone: clamp(214px, 27.5cqh, 264px);
			--gap: 3px;
			--band: calc((100cqh - var(--zone) - 4 * var(--gap)) / 5);
			--kb: calc(var(--band) / 136);
			--from: 1525;
			--words: calc((1700 - var(--from)) * var(--kb));
		}
		.plate,
		.brow,
		.melt {
			display: none;
		}
		.strips,
		.lane {
			display: block;
		}
		.strip {
			position: absolute;
			inset: calc(var(--zone) + var(--i) * (var(--band) + var(--gap))) 0 auto 0;
			height: var(--band);
			overflow: hidden;
		}
		.strip img {
			position: absolute;
			left: calc((1325 - var(--from)) * var(--kb));
			top: calc(-8 * var(--kb));
			width: calc(670 * var(--kb));
			max-width: none;
			height: calc(152 * var(--kb));
		}
		.lane {
			top: var(--zone);
			background: linear-gradient(90deg, rgb(11 20 32 / 0) calc(var(--words) - 14px), rgb(11 20 32 / 0.84) calc(var(--words) + 12px), rgb(11 20 32 / 0.94) calc(var(--words) + 40px), var(--ground) calc(var(--words) + 110px));
		}
		.open {
			bottom: calc(100cqh - var(--zone) + 18px);
			text-shadow: none;
		}
		.caps {
			inset: var(--zone) 0 0 0;
			grid-template: repeat(5, var(--band)) / minmax(0, 1fr);
			row-gap: var(--gap);
			align-items: center;
			padding: 0 var(--pad) 0 calc(var(--words) + 18px);
		}
		.caps li,
		.caps li:is(:first-child, :last-child) {
			padding: 0;
		}
		.caps p {
			margin-top: 2px;
			max-width: 24em;
			line-height: 1.5;
		}
	}
	@container (max-aspect-ratio: 11/10) and (min-width: 600px) {
		.in {
			--from: 1330;
		}
		.caps h2 {
			font-size: 18px;
		}
		.caps p {
			margin-top: 5px;
			font-size: 15px;
		}
	}

	/* a phone on its side: the names of the five parts alone, and no sky over the neighbourhood */
	@container (max-height: 460px) and (min-aspect-ratio: 27/20) {
		.in {
			--head: 118px;
			--foot: 46px;
		}
		.melt {
			top: calc(100cqh - 92px);
			background: linear-gradient(180deg, rgb(11 20 32 / 0), rgb(11 20 32 / 0.84) 42px, var(--ground) 66px);
		}
		.open {
			bottom: calc(100cqh - var(--top) + 9px);
		}
		h1 {
			font-size: 22px;
		}
		.open p {
			margin-top: 2px;
			font-size: 13px;
		}
		.caps {
			bottom: 9px;
		}
		.caps li {
			padding: 0 6px 0 10px;
		}
		.caps h2 {
			font-size: 13px;
			line-height: 1.35;
		}
		.caps p {
			display: none;
		}
		.title {
			font-size: 20px;
		}
		.say.house {
			top: 46px;
		}
		.note {
			margin-top: 10px;
			font-size: 14px;
		}
		.after {
			font-size: 15px;
		}
		.say.town {
			top: 18px;
			width: min(430px, 100cqw - 2 * var(--side));
		}
		.say.town p {
			margin-top: 6px;
			font-size: 14px;
		}
		.names b {
			font-size: 13px;
		}
		.names span {
			display: none;
		}
	}

	/* standing still: the wall in its five parts, wherever the page had come to */
	.still {
		height: auto;
	}
	.still [data-o] {
		--o: 1 !important;
	}
	.still :is(.shades, .lit) {
		clip-path: none !important;
	}
	.still .stage {
		position: relative;
		top: 0;
	}
	.still .made {
		display: block;
	}
	.still .caps li {
		opacity: 1;
		transform: none;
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
		.made {
			display: block;
		}
		.caps li {
			opacity: 1;
			transform: none;
		}
	}
</style>
