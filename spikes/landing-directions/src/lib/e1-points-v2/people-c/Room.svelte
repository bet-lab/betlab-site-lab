<script lang="ts">
	// The head of a person's page: inside their room. The walls, the ceiling and the floor are cut at
	// the edges of the window, the room's lamps hang under the ceiling and its light fills the rest,
	// in the colours of the person's research areas (light.ts). It is the same room the list shows,
	// come close: the room of the list grows into it (camera.ts).
	import type { Attachment } from 'svelte/attachments';
	import type { Person } from '#lib/site/people.js';
	import { getSite } from '../context.js';
	import { say } from './copy.js';
	import { drawGlow, drawMotes, drawShell, seedMotes, type Mote } from './draw.js';
	import { lightOf, type Box } from './light.js';
	import KeyPlan from './KeyPlan.svelte';

	let { person }: { person: Person } = $props();
	const site = getSite();
	const lang = $derived(site.lang);

	const stage: Attachment<HTMLElement> = (head) => {
		const canvas = head.querySelector('canvas')!;
		const inner = head.querySelector<HTMLElement>('.in')!;
		const g = canvas.getContext('2d');
		if (!g) return;
		const light = lightOf(person);
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		let dpr = 1;
		let W = 0;
		let H = 0;
		let cell = 3.3;
		let room: Box = { x: 0, y: 0, w: 0, h: 0 };
		let words: Box[] = [];
		let shell: HTMLCanvasElement | null = null;
		let glow: HTMLCanvasElement | null = null;
		let motes: Mote[] = [];
		let at = 0.5;
		const t0 = performance.now();
		let last = t0;
		let raf = 0;
		let shown = true;

		const layout = () => {
			const hr = head.getBoundingClientRect();
			W = hr.width;
			H = hr.height;
			if (W < 2 || H < 2) return false;
			dpr = Math.min(2, devicePixelRatio || 1);
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			cell = innerWidth >= 1100 ? 3.3 : innerWidth >= 700 ? 2.8 : 2.5;
			const ir = inner.getBoundingClientRect();
			room = { x: ir.left - hr.left, y: ir.top - hr.top, w: ir.width, h: ir.height };
			words = [...head.querySelectorAll('[data-w]')].map((el) => {
				const r = el.getBoundingClientRect();
				return { x: r.left - ir.left, y: r.top - ir.top, w: r.width, h: r.height };
			});
			shell = drawShell(W, H, room, cell, dpr);
			// on a wide window the lamps hang right of the middle, away from the name
			at = W > 900 ? 0.64 : 0.5;
			glow = drawGlow(room, light, words, cell, dpr, 71, at);
			motes = seedMotes(room, Math.round(Math.min(150, (room.w * room.h) / 2600)), 29);
			return true;
		};

		const paint = (now: number) => {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			g.clearRect(0, 0, W, H);
			if (!shell || !glow) return;
			g.drawImage(shell, 0, 0, W, H);
			g.globalAlpha = 0.9;
			g.drawImage(glow, room.x, room.y, room.w, room.h);
			g.globalAlpha = 1;
			const moving = !reduce.matches;
			drawMotes(g, room, motes, light, cell, moving ? dt : 0, (now - t0) / 1000, 1, 0.9, words, at);
		};
		const loop = (now: number) => {
			paint(now);
			raf = shown && !reduce.matches && !document.hidden ? requestAnimationFrame(loop) : 0;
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
		ro.observe(head);
		const io = new IntersectionObserver(([e]) => {
			shown = e.isIntersecting;
			if (shown) wake();
		});
		io.observe(head);
		const visibility = () => wake();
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
			document.removeEventListener('visibilitychange', visibility);
			reduce.removeEventListener('change', wake);
			shell = glow = null;
		};
	};
</script>

<!-- A new person is a new room: it is set up from the start. -->
{#key person.slug}
	<section class="head" data-pc-head {@attach stage}>
		<canvas aria-hidden="true"></canvas>
		<div class="in">
			<div class="top">
				<a class="back" href={site.to('people-c/')} data-w>{say.all[lang]}</a>
				<KeyPlan current={person.slug} />
			</div>
			<div class="who">
				<h1 class="name" lang="en" data-w data-pc-name>{person.name}</h1>
				<p class="role" lang="en" data-w>{person.role}</p>
				<p class="group" data-w>{say.group[person.group][lang]}</p>
			</div>
		</div>
	</section>
{/key}

<style>
	.head {
		--wall: clamp(14px, 1.5vw, 26px);
		position: relative;
		height: clamp(440px, 66vh, 680px);
		margin-top: var(--head);
		padding: var(--wall);
		/* opaque, so that once it has come in nothing of the page it replaces shows through */
		background: var(--bg);
		view-transition-name: pc-room;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
	.in {
		position: relative;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		height: 100%;
		padding: clamp(22px, 2.6vw, 40px) calc(var(--pad) - var(--wall)) clamp(28px, 4vw, 56px);
	}
	.top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 24px;
	}
	.back {
		padding: 6px 0;
		font-size: 15px;
		color: var(--ink-2);
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-underline-offset: 0.24em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.back:hover {
		color: var(--ink);
		text-decoration-color: var(--amber);
	}
	.who {
		grid-row: 3;
		justify-self: start;
	}
	.group {
		margin-top: 4px;
		font-size: clamp(15px, 1.15vw, 17px);
		color: var(--ink-3);
	}
	.name {
		font-family: var(--display);
		font-size: clamp(46px, 6.6vw, 112px);
		line-height: 1;
		font-weight: 300;
		letter-spacing: -0.032em;
		white-space: nowrap;
		view-transition-name: pc-name;
	}
	.role {
		margin-top: 16px;
		font-size: clamp(17px, 1.4vw, 20px);
		color: var(--ink-2);
	}
	@media (max-width: 640px) {
		.head {
			height: clamp(420px, 68svh, 560px);
		}
		.name {
			font-size: clamp(38px, 11vw, 50px);
		}
	}
</style>
