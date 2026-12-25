<script lang="ts">
	// The research page's opening: the landing's building again, and its front wall comes away. What the five areas work on
	// is all in the one building: one after another they are lit where they are in it, and the area pointed at, or
	// reached by the keyboard, at once. The rooms answer too: one comes on under the pointer.
	//
	// As the page goes on the building comes apart from its foot up, and its dots come down into the pictures of the five
	// areas that follow (Places.svelte). The scroll alone says how far: back up the page, they go back into the building.
	// One drawing as large as the window stays behind all of it.
	import { onMount, type Snippet } from 'svelte';
	import { t } from '#lib/site/copy.js';
	import { topics, type TopicId } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite, media, still } from '../context.js';
	import { say } from '../copy.js';
	import Field from '../dots/Field.svelte';
	import type { Field as Dots, FieldSpec } from '../dots/field.js';
	import { smooth } from '../engine/ease.js';
	import { GRAIN } from '../engine/grain.js';
	import Short from '../Short.svelte';
	import { back, DOTS, ink, OPENING, ROOTS } from './drawn.js';
	import { Lights } from './lights.js';
	import Places from './Places.svelte';
	import { farOff, roomAt, roomMap, SHEET, VIEWS, WHOLE, type View } from './plan.js';
	import { Tomorrow } from './tomorrow.js';
	import { NO_WAYS, readWays } from './ways.js';

	let { words }: { words: Snippet } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	/** s an area stays lit when nobody points at one, and the whole building between the last and the first */
	const STAY: Record<TopicId, number> = { probabilistic: 12.2, ai: 8.4, exergy: 6.8, renewable: 6.8, environment: 6.8 };
	const REST = 4;
	/** how far each is drawn while none is lit, and what is left of it while another one is */
	const HOME: Record<TopicId, number> = { probabilistic: 0, ai: 0, exergy: 0.6, renewable: 0.62, environment: 0.3 };
	const ASIDE: Record<TopicId, number> = { probabilistic: 0, ai: 0, exergy: 0.08, renewable: 0.14, environment: 0 };
	/** how far the rooms' light, and the cut walls between them, step back for it */
	const DIM: Record<TopicId, number> = { probabilistic: 0, ai: 0.22, exergy: 0.5, renewable: 0.46, environment: 0.7 };
	const WALLS: Record<TopicId, number> = { probabilistic: 0.72, ai: 0.72, exergy: 0.5, renewable: 0.55, environment: 0.5 };

	let run = $state<HTMLElement>();
	let pane = $state<HTMLElement>();
	let pics = $state<HTMLElement[]>([]), heads = $state<HTMLElement[]>([]);
	let stage = $state<HTMLElement>();
	let shot = $state<HTMLImageElement>();
	let text = $state<HTMLElement>();
	let list = $state<HTMLElement>();
	let hour = $state<HTMLElement>();
	/** what the clock beside the plant says, and whether the heating is on */
	let clock = $state(''), heated = $state(false);
	/** the photographs the dots are drawn from, once they are in */
	let pictures = $state.raw<{ shot: HTMLImageElement; wall: HTMLImageElement } | null>(null);
	let on = $state(false), bare = $state(false);
	/** the area that is lit (none: the whole building) */
	let lit = $state<TopicId | null>(null);
	/** the area asked for by the pointer or the keyboard */
	let asked: TopicId | null = null;

	const lights = new Lights(), tomorrow = new Tomorrow();
	const pick: Record<TopicId, number> = { ...HOME };
	const view = { x: WHOLE.at[0], y: WHOLE.at[1], k: 1, vx: 0, vy: 0, vk: 0 };
	const lean = { x: 0, y: 0, tx: 0, ty: 0 };
	const at = { x: 0, y: 0, s: 1, side: [-2, -1] as [number, number], band: [-2, -1, 1e6, 2e6] as [number, number, number, number], list: [0, 0, 0, 0], heads: [0, 0, 0, 0, 0, 0, 0, 0], phone: false, share: 1 };
	const go = { open: -OPENING.from, dawn: 0, dim: 0.1, walls: 0.8, since: 0, left: OPENING.done + 0.8, next: 0, touched: -1 };
	/** where the page is (px): the top and the height of all this, the window's height, how far the page has gone up under the
	 *  drawing, and how far it has taken the drawing with it */
	const page = { top: 0, high: 0, win: 1, up: 0, away: 0 };
	/** the five pictures (left, top, width, height each), how far each has gathered, and the dots in one: across, down */
	const doors = { box: new Array<number>(20).fill(0), come: [0, 0, 0, 0, 0], net: [1, 1], stack: false, shown: ['', '', '', '', ''], ready: false };
	/** how far the building has come apart */
	let fall = 0, idle = false;
	let field: Dots | null = null, wake = () => {};
	/** the ways of the air, once they are in, and how far it has come up since */
	let ways = NO_WAYS;
	const air = { up: 0 };
	let sheet: HTMLCanvasElement | null = null;

	const ease = (from: number, to: number, dt: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate));
	/** units of the picture a dot of the front wall takes: a cell of the grid, and no finer than their number allows */
	const grain = () => Math.max((at.phone ? GRAIN.cell[1] : GRAIN.cell[0]) / (at.s * view.k), 3.95);
	/** where the dots of one thing end and those of the next begin, and what share of them a smaller window draws */
	const across = () => Math.ceil(1142 / grain());
	const ends = () => {
		const g = grain(), coming = fall > 0 && fall < 1 ? across() * Math.ceil(934 / g) : 0, gathers = doors.ready && doors.come.some((x) => x > 0 && x < 1) ? 5 * doors.net[0] * doors.net[1] : 0;
		const k = at.share, roots = ROOTS.out * (Math.floor(ROOTS.dots[0] * k) + 2 * Math.floor(ROOTS.dots[1] * k));
		let n = 0;
		return [...[DOTS.heat * k, roots, DOTS.word * k, DOTS.air * Math.max(k, 0.7), DOTS.snow * k, coming, gathers].map((x) => (n += Math.round(x))), k];
	};

	const spec = (img: HTMLImageElement, wall: HTMLImageElement): FieldSpec => ({
		ink,
		back,
		add: 1,
		glow: 0.42,
		knee: 0.7,
		count: () => {
			const g = grain(), front = go.open < OPENING.done ? Math.ceil(1114 / g) * Math.ceil(634.2 / g) : 0;
			return ends()[6] + front;
		},
		pictures: { uShot: img, uFace: wall, uMap: roomMap(), uDoors: { w: 1, h: 1, per: 4, data: new Uint8Array(4) }, uRooms: lights.sheet, uAir: ways.sheet },
		values: () => {
			const s = at.s * view.k, g = grain();
			// (the middle of the building's frame stays where it is: the point looked at comes to it)
			const cx = at.x + WHOLE.at[0] * at.s, cy = at.y + WHOLE.at[1] * at.s - page.up;
			return {
				uView: [cx - view.x * s, cy - view.y * s, s],
				uPick: topics.map((x) => pick[x.id] * (x.id === 'environment' ? air.up : 1)),
				uWay: ways.of,
				uGap: ways.gap,
				uEnds: ends(),
				uFrontCols: Math.ceil(1114 / g),
				uGrain: g,
				uOpen: go.open,
				uDawn: go.dawn,
				uMind: lights.mind,
				uDay: tomorrow.day,
				uFire: tomorrow.fire,
				uHours: [tomorrow.hour, tomorrow.gone],
				uWalls: go.walls,
				uLean: [lean.x, lean.y],
				uSide: at.side,
				uBand: at.band,
				uTop: page.up,
				uAway: page.away,
				uFall: fall,
				uDoor: doors.box.map((x, i) => (i % 4 === 1 ? x - page.up : x)),
				uCome: doors.come,
				uParts: [across(), doors.net[0], doors.net[1], 0],
				uStack: doors.stack ? 1 : 0,
				uList: [at.list[0], at.list[1] - page.up, at.list[2], at.list[3] - page.up],
				uHeads: at.heads.map((x, i) => (i % 2 ? x - page.up : x))
			};
		}
	});

	/** where the photograph lies in the stage by the page's own styles, and where the words stand over it */
	const measure = () => {
		if (!run || !pane || !stage || !shot || !text || !list) return;
		const o = stage.getBoundingClientRect(), r = shot.getBoundingClientRect(), a = text.getBoundingClientRect(), b = list.getBoundingClientRect();
		if (!r.width) return;
		at.x = r.left - o.left;
		at.y = r.top - o.top;
		at.s = r.width / SHEET[0];
		at.phone = innerWidth < 600;
		at.share = at.phone ? 0.5 : innerWidth < 1000 ? 0.75 : 1;
		at.list = [b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top];
		// (the building stands between the words and the names, or beside both)
		const over = shot.parentElement!.getBoundingClientRect().left < a.left;
		if (over) {
			at.side = [-2, -1];
			at.band = [a.bottom - o.top - 4, a.bottom - o.top + 40, b.top - o.top - 46, b.top - o.top + 4];
		} else {
			at.side = [b.right - o.left - 40, b.right - o.left + 30];
			at.band = [-2, -1, o.height - 96, o.height - 4];
		}
		const all = run.getBoundingClientRect(), boxes = pics.map((x) => x.getBoundingClientRect()), cell = GRAIN.cell[at.phone ? 1 : 0];
		at.heads = heads.flatMap((x) => {
			const r = x.getBoundingClientRect();
			return [r.left - all.left, r.top - all.top, r.right - all.left, r.bottom - all.top];
		});
		page.top = all.top + scrollY;
		page.high = all.height - pane.clientHeight;
		page.win = innerHeight;
		doors.box = boxes.flatMap((r) => [r.left - all.left, r.top - all.top, r.width, r.height]);
		doors.stack = boxes[1].top > boxes[0].bottom - 1;
		doors.net = [Math.ceil(boxes[0].width / cell), Math.ceil(boxes[0].height / cell)];
		idle = false;
		wake();
	};

	/** How far the page has gone, and with it the building and the pictures. */
	const travel = (calm: boolean) => {
		const y = scrollY - page.top, h = page.win;
		// (with less motion the picture is not held: it goes up with the page, see .dots)
		page.up = calm ? 0 : Math.min(Math.max(0, y), page.high);
		page.away = calm ? 0 : page.up - y;
		doors.come.forEach((_, i) => {
			// a picture gathers from where its head comes into the window until its foot is well inside; those that are there
			// almost from the start have the building's own time
			const top = doors.box[i * 4 + 1], a = Math.max(0.04 * h, top - 0.97 * h), b = Math.max(a + 0.42 * h, top + doors.box[i * 4 + 3] - 0.84 * h);
			doors.come[i] = calm ? 1 : Math.min(1, Math.max(0, (y - a) / (b - a)));
		});
		const a = 0.04 * h;
		fall = calm ? 0 : doors.stack ? Math.min(1, Math.max(0, (y - a) / (0.56 * h))) : doors.come[0];
		pics.forEach((x, i) => {
			const o = !on || calm || !doors.ready ? '' : smooth(0.84, 0.97, doors.come[i]).toFixed(3);
			if (o !== doors.shown[i]) x.style.opacity = doors.shown[i] = o;
		});
	};

	/** The menu stays clear over the picture: what stands on it is gone before it would pass under the menu's words, and
	 *  the picture is dark there (drawn.ts `seen`). */
	const thin = () => {
		if (!stage || !text || !list) return;
		const up = Math.max(0, -stage.getBoundingClientRect().top), foot = parseFloat(getComputedStyle(stage).getPropertyValue('--head')) || 64;
		for (const el of [text, list]) {
			const y = foot + 6 - el.getBoundingClientRect().top;
			el.classList.toggle('thin', up > 0 && y > -48);
			el.style.setProperty('--y', `${y.toFixed(1)}px`);
			el.style.setProperty('--k', Math.min(1, up / 24).toFixed(3));
		}
	};

	const choose = (id: TopicId | null) => {
		if (id === lit) return;
		lit = id;
		go.since = 0;
		if (id === 'ai') lights.begin();
	};
	const ask = (id: TopicId | null) => {
		if (id) {
			asked = id;
			choose(id);
		} else if (asked) {
			// (the light stays a moment, then goes on from there)
			go.next = topics.findIndex((x) => x.id === asked) + 1;
			go.left = 1.4;
			asked = null;
			if (matchMedia('(prefers-reduced-motion: reduce)').matches) choose(null);
		}
		wake();
	};

	/** the hour stands beside the machine that makes the heat, and stays at the one its heating comes on */
	const tell = () => {
		if (!hour) return;
		const s = at.s * view.k, top = at.y + WHOLE.at[1] * at.s + (958 - view.y) * s;
		// (it is gone before it comes under the menu, and with the building)
		const a = smooth(0.4, 0.95, pick.probabilistic) * smooth(84, 140, top - page.up) * (1 - smooth(0, 0.22, fall));
		hour.style.opacity = a.toFixed(3);
		if (a <= 0) return;
		const m = Math.round(((tomorrow.clock + 22) % 24) * 12) * 5;
		clock = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
		heated = tomorrow.fire > 0;
		hour.style.transform = `translate(${(at.x + WHOLE.at[0] * at.s + (926 - view.x) * s).toFixed(1)}px, ${top.toFixed(1)}px) translate(-100%, -50%)`;
	};

	const step = (_time: number, dt: number, calm: boolean) => {
		travel(calm);
		// (the building is gone and every picture that is in the window has gathered: nothing moves until the page does)
		const none = !calm && fall >= 1 && doors.come.every((x, i) => x >= 1 || doors.box[i * 4 + 1] - page.up > page.win);
		if (none && idle) return 'same';
		idle = none;
		go.open = calm ? 60 : go.open + dt;
		go.dawn = calm ? 1 : Math.min(1, go.dawn + dt / 0.7);
		if (ways.of[0]) air.up = calm ? 1 : Math.min(1, air.up + dt / 1.2);
		go.since += dt;
		if (!asked && !calm) {
			go.left -= dt;
			if (go.left <= 0) {
				const next = topics[go.next]?.id ?? null;
				choose(next);
				go.left = next ? STAY[next] : REST;
				go.next = next ? go.next + 1 : 0;
			}
		}
		if (calm && lit === 'ai') lights.mind = 3.5;
		for (const { id } of topics) {
			// (nothing else is warm or cold beside the air, or beside tomorrow's rooms)
			const want = !lit ? HOME[id] : id === lit ? 1 : lit === 'probabilistic' || (lit === 'environment' && id === 'exergy') ? 0 : ASIDE[id];
			pick[id] = calm ? want : ease(pick[id], want, dt, want > pick[id] ? 2.6 : 3.4);
		}
		go.dim = calm ? (lit ? DIM[lit] : 0.1) : ease(go.dim, lit ? DIM[lit] : 0.1, dt, 2.6);
		go.walls = calm ? (lit ? WALLS[lit] : 0.8) : ease(go.walls, lit ? WALLS[lit] : 0.8, dt, 2.6);
		const to: View = lit ? VIEWS[lit][at.phone ? 'phone' : 'wide'] : WHOLE;
		if (calm) Object.assign(view, { x: to.at[0], y: to.at[1], k: to.k });
		else {
			// a spring without overshoot, in steps short enough to hold on a slow screen
			const pull = 9, n = Math.max(1, Math.ceil(dt / 0.016)), d = dt / n, c = 2 * Math.sqrt(pull);
			for (let i = 0; i < n; i++) {
				view.vx += (pull * (to.at[0] - view.x) - c * view.vx) * d;
				view.vy += (pull * (to.at[1] - view.y) - c * view.vy) * d;
				view.vk += (pull * (to.k - view.k) - c * view.vk) * d;
				view.x += view.vx * d;
				view.y += view.vy * d;
				view.k += view.vk * d;
			}
			// the reader's place sways a little even with the hand at rest
			lean.x = ease(lean.x, lean.tx + 1.3 * Math.sin(go.open * 0.55), dt, 3);
			lean.y = ease(lean.y, lean.ty + 0.7 * Math.sin(go.open * 0.41 + 1), dt, 3);
		}
		lights.step(dt, 1130 - go.open * (1050 / OPENING.over), pick, go.dim, go.touched, calm);
		if (lit === 'probabilistic') tomorrow.step(go.since, dt, go.touched, calm);
		lights.sheet.data.set(tomorrow.rows, 2 * tomorrow.rows.length);
		tell();
		field?.picture('uRooms', lights.sheet);
		list?.style.setProperty('--p', asked || calm ? '1' : lit ? (1 - Math.max(0, go.left) / STAY[lit]).toFixed(3) : '0');
	};

	/** the pointer over the building: the room it is in comes on, and the rooms' depth follows it */
	const point = (e: PointerEvent) => {
		if (!stage || (e.pointerType !== 'mouse' && e.type !== 'pointerdown')) return;
		const o = stage.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top, s = at.s * view.k;
		const cx = at.x + WHOLE.at[0] * at.s, cy = at.y + WHOLE.at[1] * at.s;
		go.touched = (e.target as Element).closest('a') ? -1 : roomAt((x - cx) / s + view.x, (y - cy) / s + view.y);
		if (e.pointerType === 'mouse') {
			lean.tx = (0.5 - x / o.width) * 8;
			lean.ty = (0.5 - y / o.height) * 4;
		}
		wake();
	};
	const leave = () => {
		go.touched = -1;
		lean.tx = lean.ty = 0;
		wake();
	};

	onMount(() => {
		if (!run || !stage || !shot || !text || !list) return;
		let gone = false;
		const fetched = async (src: string) => {
			const x = new Image();
			x.src = src;
			await x.decode();
			return x;
		};
		// (the file the browser has chosen for the window, at its own size)
		const el = shot;
		Promise.all([el.decode().then(() => fetched(el.currentSrc)), fetched(media('v4/s1-face.webp'))]).then(
			([shot, wall]) => {
				if (gone) return;
				measure();
				pictures = { shot, wall };
				gatherings();
				// (the air is the last of the five to be shown: it does not hold up the picture)
				return fetch(media('v4/open-air.bin'))
					.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
					.then((buf) => {
						if (gone) return;
						ways = readWays(buf);
						field?.picture('uAir', ways.sheet);
						wake();
					})
					.catch(() => {});
			},
			() => (bare = true)
		);
		/** the five pictures side by side in one, for the dots that gather into them */
		const gatherings = () =>
			Promise.all(topics.map((x) => fetched(still(x.id, 'door')))).then(
				(five) => {
					const c = document.createElement('canvas'), g = c.getContext('2d');
					c.width = 5 * 320;
					c.height = 400;
					five.forEach((x, i) => g?.drawImage(x, i * 320, 0, 320, 400));
					if (gone || !g) return;
					sheet = c;
					field?.picture('uDoors', c);
					doors.ready = true;
					idle = false;
					wake();
				},
				() => {}
			);
		const ro = new ResizeObserver(measure);
		for (const el of [run, stage, shot, text, list]) ro.observe(el);
		let raf = 0;
		const moved = () => (raf ||= requestAnimationFrame(() => ((raf = 0), thin())));
		thin();
		addEventListener('scroll', moved, { passive: true });
		addEventListener('resize', moved);
		return () => {
			gone = true;
			ro.disconnect();
			cancelAnimationFrame(raf);
			removeEventListener('scroll', moved);
			removeEventListener('resize', moved);
		};
	});
</script>

<div class="run e1v4-ends" class:on class:bare data-sky="night" bind:this={run}>
	<div class="behind">
		<div class="dots" data-e1v4-pic bind:this={pane}>
			{#if pictures}
				<Field
					spec={spec(pictures.shot, pictures.wall)}
					still={6.3}
					{step}
					ready={(f, w) => {
						field = f;
						wake = w;
						f?.picture('uAir', ways.sheet);
						if (sheet) f?.picture('uDoors', sheet);
						on = !!f;
						bare = !f;
						if (!f) pics.forEach((x, i) => (x.style.opacity = doors.shown[i] = ''));
						measure();
					}}
				/>
			{/if}
		</div>
	</div>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<section class="opened" data-sky="night" data-e1v4-under data-e1v4-stage bind:this={stage} onpointermove={point} onpointerdown={point} onpointerleave={leave}>
		<div class="frame">
			<span class="far" style:background={farOff} aria-hidden="true"></span>
			<img
				class="shot"
				bind:this={shot}
				src={media('v4/open-wide.webp')}
				srcset="{media('v4/open-phone.webp')} 1600w, {media('v4/open-wide.webp')} 3200w"
				sizes="(max-width: 759px) 160vw, 110vw"
				width="3200"
				height="1800"
				alt={say.opened[lang]}
				fetchpriority="high"
				decoding="async"
			/>
		</div>
		{#if pictures}
			<p class="hour" class:on={heated} aria-hidden="true" bind:this={hour}>{clock}</p>
		{/if}
		<div class="words" bind:this={text}>{@render words()}</div>
		<nav class="names" aria-label={t.areas[lang]} bind:this={list}>
			<ul onpointerleave={(e) => e.pointerType === 'mouse' && ask(null)} onfocusout={(e) => !(e.currentTarget as Element).contains(e.relatedTarget as Node) && ask(null)}>
				{#each topics as x (x.id)}
					<li class:lit={lit === x.id}>
						<a
							href={site.to(`research/${x.slug}/`)}
							onpointerenter={(e) => e.pointerType === 'mouse' && ask(x.id)}
							onfocus={(e) => e.currentTarget.matches(':focus-visible') && ask(x.id)}
						>
							<AreaMark area={x.id} lit={lit === x.id} />
							<span class="txt">
								<strong lang="en">{x.name}</strong>
								<em><Short text={x.about[lang]} max={30} soft /></em>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	</section>
	<Places bind:pics bind:heads />
</div>

<style>
	.run {
		position: relative;
		background: var(--bg);
	}
	.behind {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.dots {
		position: sticky;
		top: 0;
		height: 100vh;
	}
	@media (prefers-reduced-motion: reduce) {
		.dots {
			position: relative;
		}
	}
	.dots > :global(.field) {
		height: 100%;
	}
	.opened {
		position: relative;
		display: grid;
		grid-template-columns: calc(33.6vw - var(--pad)) minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		height: 100vh;
		height: 100svh;
		min-height: 660px;
		padding: var(--title-top) 0 clamp(20px, 4svh, 48px) var(--pad);
		overflow: hidden;
	}
	/* the building is fitted into its frame, whatever the window's shape; the picture goes on round it. The dots are drawn
	   from where this puts it */
	.frame {
		position: absolute;
		inset: calc(var(--head) + 14px) 2vw 18px max(33.6vw, 330px);
		container-type: size;
	}
	.shot {
		--s: min(100cqw / 1130, 100cqh / 922);
		position: absolute;
		left: calc(50cqw - var(--s) * 960);
		top: calc(50cqh - var(--s) * 549);
		width: calc(var(--s) * 1920);
		max-width: none;
		height: auto;
		/* (it is seen only where there are no dots to draw it: the words keep a ground of their own) */
		mask-image: linear-gradient(90deg, transparent 12%, #000 20.4%);
	}
	/* the building out of focus, until its dots are there to come up over it */
	.far {
		--s: min(100cqw / 1130, 100cqh / 922);
		position: absolute;
		left: calc(50cqw - var(--s) * 565);
		top: calc(50cqh - var(--s) * 461);
		width: calc(var(--s) * 1130);
		height: calc(var(--s) * 922);
		filter: blur(calc(var(--s) * 17));
		pointer-events: none;
		transition: opacity 0.35s 0.2s;
	}
	/* (a picture that is there almost at once comes up alone) */
	@starting-style {
		.far {
			opacity: 0;
		}
	}
	.on .far {
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.7s 0.5s,
			visibility 0s 1.2s;
	}
	.bare .far,
	:global(html:not([data-e1v4-theme])) .far {
		display: none;
	}
	.bare .behind {
		display: none;
	}
	/* where there is a script the dots are on their way: they open the building, and the photograph does not run ahead */
	:global(html[data-e1v4-theme]) .run:not(.bare) .shot {
		visibility: hidden;
	}
	.hour {
		position: absolute;
		left: 0;
		top: 0;
		margin: 0;
		font-family: var(--display);
		font-size: clamp(15px, 1.4vw, 22px);
		line-height: 1;
		font-weight: 420;
		font-variant-numeric: tabular-nums;
		color: var(--ink-3);
		opacity: 0;
		pointer-events: none;
		transition: color 0.35s;
	}
	.hour.on {
		color: var(--amber);
	}
	.words,
	.names {
		position: relative;
		z-index: 1;
		grid-column: 1;
	}
	.words {
		pointer-events: none;
	}
	.words:global(.thin),
	.names:global(.thin) {
		mask-image: linear-gradient(180deg, rgb(0 0 0 / calc(1 - var(--k))) var(--y), rgb(0 0 0 / calc(1 - 0.62 * var(--k))) calc(var(--y) + 22px), #000 calc(var(--y) + 44px));
	}
	.names {
		align-self: end;
	}
	.names ul {
		display: grid;
	}
	a {
		position: relative;
		display: flex;
		gap: 14px;
		padding: clamp(8px, 1.25svh, 13px) 0 clamp(9px, 1.4svh, 14px);
	}
	a :global(.mark) {
		margin-top: 5px;
	}
	.txt {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	strong {
		font-family: var(--display);
		font-size: clamp(16.5px, 1.32vw, 21px);
		line-height: 1.28;
		font-weight: 440;
		letter-spacing: -0.008em;
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-wrap: balance;
		transition:
			color 0.3s,
			text-decoration-color 0.3s;
	}
	em {
		font-style: normal;
		font-size: 14.5px;
		line-height: 1.42;
		color: var(--ink-3);
		transition: color 0.3s;
	}
	.lit strong {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	.lit em {
		color: var(--ink-2);
	}
	/* a row of dots under the area that is lit: as many as its time has come to */
	a::after {
		content: '';
		position: absolute;
		left: 38px;
		bottom: 0;
		width: calc((100% - 38px) * var(--p, 0));
		max-width: calc(var(--p, 0) * 280px);
		height: 3px;
		background: radial-gradient(circle at 1.5px 1.5px, var(--amber) 1px, transparent 1.5px) 0 0 / 7px 3px repeat-x;
		opacity: 0;
		transition: opacity 0.35s;
	}
	.lit a::after {
		opacity: 1;
	}
	a:focus-visible {
		outline-offset: 0;
	}
	/* over one another: the words, the building, the names */
	@media (max-width: 759px), (max-aspect-ratio: 1/1) {
		.opened {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto 1fr auto;
			min-height: 760px;
			padding: var(--title-top) var(--pad) clamp(14px, 2.4svh, 34px);
		}
		.frame {
			position: relative;
			inset: auto;
			grid-row: 2;
			margin-inline: calc(6px - var(--pad));
		}
		.shot {
			mask-image: linear-gradient(transparent 2%, #000 9%, #000 88%, transparent 97%);
		}
		.names {
			grid-row: 3;
		}
		a {
			padding: 6px 0 7px;
		}
	}
	@media (min-width: 600px) and (max-width: 759px), (min-width: 600px) and (max-aspect-ratio: 1/1) {
		.names ul {
			grid: auto-flow / repeat(2, minmax(0, 1fr));
			grid-template-rows: repeat(3, auto);
			grid-auto-flow: column;
			column-gap: 24px;
		}
	}
	@media (max-width: 599px) {
		strong {
			font-size: 16.5px;
		}
		em {
			font-size: 13.5px;
		}
	}
</style>
