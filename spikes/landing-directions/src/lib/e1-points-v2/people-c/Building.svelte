<script lang="ts">
	// The lab in section: rooms of one size side by side, one person to a room. The rooms are the
	// page's own list (each a link to its person's page); the drawing behind them (draw.ts) is laid out
	// from where the rooms stand, so the building follows the list at every width: four bays in a row,
	// two storeys of two, or four storeys of one. `compact` is the small copy at the foot of a person's
	// page, `current` the person whose page that is.
	import type { Attachment } from 'svelte/attachments';
	import { people } from '#lib/site/people.js';
	import { getSite } from '../context.js';
	import { say } from './copy.js';
	import { drawBuilding, drawGlow, drawMotes, seedMotes, type Mote } from './draw.js';
	import { lightOf, type Box } from './light.js';
	import { NAME, press, ROOM } from './camera.js';

	let {
		compact = false,
		current = null,
		intro = false,
		carry = null
	}: { compact?: boolean; current?: string | null; intro?: boolean; carry?: string | null } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const lights = people.map(lightOf);

	// the room that takes the travelling names as the reader comes back from its person, for the move only
	// svelte-ignore state_referenced_locally
	let back = $state(carry);
	$effect(() => {
		if (!back) return;
		const t = setTimeout(() => (back = null), 1300);
		return () => clearTimeout(t);
	});

	const stage: Attachment<HTMLElement> = (fig) => {
		const canvas = fig.querySelector('canvas')!;
		const g = canvas.getContext('2d');
		const list = fig.querySelector('ul')!;
		const items = [...list.querySelectorAll<HTMLElement>(':scope > li')];
		if (!g) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		const playing = () => !reduce.matches;
		// the building is drawn up from the ground and the rooms light one after another, once
		const opening = intro && playing();

		let dpr = 1;
		let W = 0;
		let H = 0;
		let cell = 3.3;
		let still: HTMLCanvasElement | null = null;
		let glows: HTMLCanvasElement[] = [];
		let rooms: Box[] = [];
		let words: Box[][] = [];
		let motes: Mote[][] = [];
		const level = items.map(() => (opening ? 0 : 0.8));
		const lift = items.map(() => 1);
		let hot = -1;
		const t0 = performance.now();
		let last = t0;
		let raf = 0;
		let shown = true;

		const layout = () => {
			const fr = fig.getBoundingClientRect();
			W = fr.width;
			H = fr.height;
			if (W < 2 || H < 2) return false;
			dpr = Math.min(2, devicePixelRatio || 1);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			cell = innerWidth >= 1100 ? 3.3 : innerWidth >= 700 ? 2.8 : 2.5;
			const at = (r: DOMRect, ox = fr.left, oy = fr.top): Box => ({ x: r.left - ox, y: r.top - oy, w: r.width, h: r.height });
			const box = at(list.getBoundingClientRect());
			rooms = items.map((li) => at(li.getBoundingClientRect()));
			words = items.map((li) => {
				const r = li.getBoundingClientRect();
				return [...li.querySelectorAll('[data-w]')].map((el) => at(el.getBoundingClientRect(), r.left, r.top));
			});
			const cols = getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
			still = drawBuilding({ w: W, h: H, box, rooms, cols, cell, fine: !compact }, dpr);
			glows = rooms.map((r, i) => drawGlow(r, lights[i], words[i], cell, dpr, 11 + i * 37));
			motes = rooms.map((r, i) => seedMotes(r, Math.round(Math.min(90, (r.w * r.h) / 2600)), 5 + i * 19));
			return true;
		};

		const ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

		const paint = (now: number) => {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const t = (now - t0) / 1000;
			const moving = playing();
			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			g.clearRect(0, 0, W, H);
			if (!still) return;
			const reveal = opening ? ease(t / 0.8) : 1;
			if (reveal < 1) {
				g.save();
				g.beginPath();
				g.rect(0, H * (1 - reveal), W, H * reveal);
				g.clip();
			}
			g.drawImage(still, 0, 0, W, H);
			if (reveal < 1) g.restore();
			rooms.forEach((r, i) => {
				const on = opening ? ease((t - 0.45 - i * 0.12) / 0.5) : 1;
				const aim = (hot === i ? 1 : 0.8) * on;
				const k = moving ? Math.min(1, dt * 6) : 1;
				level[i] += (aim - level[i]) * k;
				lift[i] += ((hot === i ? 3 : 1) - lift[i]) * (moving ? Math.min(1, dt * 3) : 1);
				if (level[i] > 0.005) {
					g.globalAlpha = level[i];
					g.drawImage(glows[i], r.x, r.y, r.w, r.h);
					g.globalAlpha = 1;
				}
				drawMotes(g, r, motes[i], lights[i], cell, moving ? dt : 0, t, lift[i], 0.35 + 0.6 * level[i], words[i]);
			});
		};

		const loop = (now: number) => {
			paint(now);
			raf = shown && playing() && !document.hidden ? requestAnimationFrame(loop) : 0;
		};
		const wake = () => {
			if (!raf) raf = requestAnimationFrame(loop);
		};

		let queued = 0;
		const relayout = () => {
			cancelAnimationFrame(queued);
			queued = requestAnimationFrame(() => {
				if (layout()) wake();
			});
		};

		const ro = new ResizeObserver(relayout);
		ro.observe(fig);
		const io = new IntersectionObserver(([e]) => {
			shown = e.isIntersecting;
			if (shown) wake();
		});
		io.observe(fig);

		const indexOf = (e: Event) => {
			const li = (e.target as Element | null)?.closest?.('[data-pc-room]');
			return li ? items.indexOf(li as HTMLElement) : -1;
		};
		const over = (e: PointerEvent) => {
			hot = indexOf(e);
			wake();
		};
		const out = () => {
			hot = list.contains(document.activeElement) ? items.findIndex((li) => li.contains(document.activeElement)) : -1;
			wake();
		};
		const focusIn = (e: FocusEvent) => {
			hot = indexOf(e);
			wake();
		};
		const focusOut = (e: FocusEvent) => {
			if (!list.contains(e.relatedTarget as Node | null)) hot = -1;
			wake();
		};
		const visibility = () => wake();
		list.addEventListener('pointerover', over);
		list.addEventListener('pointerleave', out);
		list.addEventListener('focusin', focusIn);
		list.addEventListener('focusout', focusOut);
		document.addEventListener('visibilitychange', visibility);
		reduce.addEventListener('change', wake);
		let gone = false;
		document.fonts?.ready.then(() => {
			if (!gone) relayout();
		});

		return () => {
			gone = true;
			cancelAnimationFrame(raf);
			cancelAnimationFrame(queued);
			ro.disconnect();
			io.disconnect();
			list.removeEventListener('pointerover', over);
			list.removeEventListener('pointerleave', out);
			list.removeEventListener('focusin', focusIn);
			list.removeEventListener('focusout', focusOut);
			document.removeEventListener('visibilitychange', visibility);
			reduce.removeEventListener('change', wake);
			still = null;
			glows = [];
		};
	};
</script>

<figure class="building" class:compact class:intro {@attach stage}>
	<canvas aria-hidden="true"></canvas>
	{#if !compact}
		<figcaption class="said">{say.drawing[lang]}</figcaption>
	{/if}
	<ul aria-label={compact ? say.building[lang] : say.rooms[lang]}>
		{#each people as p, i (p.slug)}
			<li
				data-pc-room={p.slug}
				class:here={current === p.slug}
				style:--i={i}
				style:view-transition-name={back === p.slug ? ROOM : undefined}
			>
				<a href={site.to(`people-c/${p.slug}/`)} onclick={(e) => press(e, p.slug)} aria-current={current === p.slug ? 'page' : undefined}>
					<svelte:element
						this={compact ? 'span' : 'h2'}
						class="name"
						lang="en"
						data-w
						data-pc-name
						style:view-transition-name={back === p.slug ? NAME : undefined}>{p.name}</svelte:element
					>
				</a>
				<div class="more" lang="en">
					<p class="role" data-w>{p.role}</p>
					{#if p.interest && !compact}
						<p class="interest" data-w>{p.interest}</p>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
</figure>

<style>
	.building {
		/* outer walls and floors, the walls between rooms */
		--ext: 16px;
		--part: 12px;
		--sky: 132px;
		--earth: 118px;
		--room: clamp(250px, 36vh, 420px);
		position: relative;
		margin: 0;
		padding: var(--sky) 0 var(--earth);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
	.said {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.building ul {
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--part);
		padding: var(--ext);
		margin-inline: var(--pad);
	}
	li {
		position: relative;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto auto;
		height: var(--room);
		padding: clamp(16px, 1.5vw, 26px) clamp(16px, 1.5vw, 24px);
		/* brought into view below the head line, not under it */
		scroll-margin: calc(var(--head, 64px) + 16px) 0 16px;
	}
	a {
		grid-row: 2;
		justify-self: start;
		outline: none;
	}
	/* the whole room answers to its link */
	a::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	a:focus-visible::after {
		outline: 2px solid var(--amber);
		outline-offset: -2px;
	}
	.name {
		display: block;
		font-family: var(--display);
		font-size: clamp(25px, 2.25vw, 36px);
		line-height: 1.08;
		font-weight: 340;
		letter-spacing: -0.022em;
		white-space: nowrap;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
		transition:
			color 0.25s,
			text-decoration-color 0.25s;
	}
	li:hover .name,
	a:focus-visible .name {
		text-decoration-color: var(--amber);
	}
	.more {
		grid-row: 3;
		/* two lines for each, whether written or not: the names stand on one line across the rooms */
		min-height: calc(2 * 1.42 * 15px + 8px + 2 * 1.45 * 14.5px);
		margin-top: 10px;
	}
	.role {
		font-size: 15px;
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.interest {
		margin-top: 8px;
		font-size: 14.5px;
		line-height: 1.45;
		color: var(--ink-3);
		text-wrap: balance;
	}
	/* the room of the person whose page this is: a dotted frame inside its walls */
	.here::before {
		content: '';
		position: absolute;
		inset: 7px;
		border: 1px dotted var(--amber);
		pointer-events: none;
	}

	/* the words come in at once; the drawing is drawn under them. The name moves, not its link: a
	   transform on the link would shrink the room-wide target (a::after) to the link's own box */
	.intro .name,
	.intro .more {
		animation: pc-words 0.5s calc(0.08s + var(--i) * 0.06s) var(--ease) both;
	}
	@keyframes pc-words {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}

	.compact {
		--sky: 92px;
		--earth: 84px;
		--room: clamp(150px, 22vh, 210px);
	}
	.compact .name {
		font-size: clamp(19px, 1.6vw, 24px);
		font-weight: 380;
		letter-spacing: -0.014em;
	}
	.compact .role {
		font-size: 14px;
	}
	.compact .more {
		min-height: calc(2 * 1.42 * 14px);
		margin-top: 6px;
	}

	@media (max-width: 1000px) {
		.building ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.building {
			--room: clamp(230px, 30vh, 300px);
		}
		.compact {
			--room: clamp(140px, 20vh, 180px);
		}
	}
	@media (max-width: 640px) {
		.building {
			--ext: 12px;
			--part: 10px;
			--sky: 104px;
			--earth: 96px;
			--room: clamp(176px, 25vh, 216px);
		}
		.building:not(.compact) ul {
			grid-template-columns: minmax(0, 1fr);
		}
		.compact {
			--room: clamp(132px, 19vh, 160px);
		}
		.name {
			font-size: 26px;
		}
		.compact .name {
			font-size: 18px;
		}
		.compact .role {
			font-size: 13.5px;
		}
		.more {
			min-height: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.intro .name,
		.intro .more {
			animation: none;
		}
	}
</style>
