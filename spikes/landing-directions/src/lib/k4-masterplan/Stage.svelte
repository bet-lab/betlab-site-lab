<script lang="ts">
	// The sticky stage: the sheet under a scroll-driven camera, with HTML pins and leader notes
	// projected from world coordinates, the site-map labels, a minimap and a grid readout.
	// Chapters (elements with data-cam inside `root`) define where the camera holds.
	import { papers } from '#lib/content.js';
	import {
		H,
		W,
		fit,
		fly,
		gridRef,
		pins,
		sitePins,
		trunk,
		trunkAnchor,
		textSide,
		zones,
		type Cam,
		type CamId
	} from './geo.js';
	import Sheet from './Sheet.svelte';

	let {
		root,
		active = $bindable('overview'),
		activePaper = $bindable(-1)
	}: { root?: HTMLElement; active?: CamId; activePaper?: number } = $props();

	let svg: SVGSVGElement | undefined = $state();
	let trunkEl: SVGPathElement | undefined = $state();
	let tipEl: SVGCircleElement | undefined = $state();
	let stageEl: HTMLElement | undefined = $state();
	let overlay: HTMLElement | undefined = $state();
	let mapView: SVGRectElement | undefined = $state();
	let readoutText = $state('GRID A1 · ×1.0');

	let visited = $state<Record<string, boolean>>({ frame: false });
	let arrived = $state(false);
	const drawn = $derived({
		frame: !!visited.frame,
		network: !!visited.network,
		probabilistic: !!visited.probabilistic,
		ml: !!visited.ml,
		exergy: !!visited.exergy,
		sched: !!visited.schedule,
		reg: !!visited.register
	});
	const site = $derived(active === 'site' || (active === 'schedule' && !arrived));

	const activeTopic = $derived(activePaper >= 0 ? papers[activePaper]?.topic : undefined);

	const label =
		'Masterplan drawing of the lab on one sheet: a systems schematic of a renewable energy network, a section through a probabilistic forecast, an exploded axonometric of a building with sensors feeding a model, and an exergy flow band; along the bottom an equipment schedule of software, project parcels, a drawing register of papers, and people and join cells. Illustrative.';

	$effect(() => {
		if (!root || !svg || !stageEl || !overlay) return;
		const rootEl = root;
		const svgEl = svg;
		const ov = overlay;
		let chapters: { id: CamId; start: number; end: number }[] = [];
		let anchors: Record<string, number> = {};
		let total = 1;
		let vw = 0;
		let vh = 0;
		let phone = false;
		let fits: Cam[] = [];
		let lastY = -1;
		let dirty = true;
		let raf = 0;
		let running = false;

		const measure = () => {
			vw = stageEl!.clientWidth;
			vh = stageEl!.clientHeight;
			phone = vw < 760;
			const els = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-cam]'));
			chapters = els.map((el, k) => {
				const top = el.getBoundingClientRect().top + scrollY;
				const h = el.offsetHeight;
				const start = k === 0 ? -1e9 : top - vh * 0.5;
				return { id: el.dataset.cam as CamId, start, end: Math.max(start, top + h - vh * 1.05) };
			});
			fits = chapters.map((c) => fit(c.id, vw, vh, phone));
			if (trunkEl) {
				total = trunkEl.getTotalLength();
				const samples: [number, number, number][] = [];
				for (let l = 0; l <= total; l += 20) {
					const q = trunkEl.getPointAtLength(l);
					samples.push([l, q.x, q.y]);
				}
				anchors = {};
				for (const [id, [ax, ay]] of Object.entries(trunkAnchor)) {
					let best = 0;
					let bd = Infinity;
					for (const [l, x, y] of samples) {
						const d = (x - ax) ** 2 + (y - ay) ** 2;
						if (d < bd) {
							bd = d;
							best = l;
						}
					}
					anchors[id] = best;
				}
			}
			dirty = true;
		};

		const pinEls = () => Array.from(ov.querySelectorAll<HTMLElement>('[data-wx]'));
		let pinList: HTMLElement[] = [];

		const frame = () => {
			raf = running ? requestAnimationFrame(frame) : 0;
			const y = scrollY;
			if (y === lastY && !dirty) return;
			lastY = y;
			dirty = false;
			if (!chapters.length) return;

			// which hold or flight are we in
			let k = 0;
			let t = 0;
			for (let i = 0; i < chapters.length; i++) {
				if (y >= chapters[i].start) k = i;
			}
			const c = chapters[k];
			if (y > c.end && k < chapters.length - 1) {
				t = (y - c.end) / Math.max(1, chapters[k + 1].start - c.end);
			}
			const cam = t > 0 ? fly(fits[k], fits[k + 1], t, vw) : fits[k];
			const now = t > 0.5 ? chapters[k + 1].id : c.id;
			if (now !== active) active = now;
			const isArrived = t === 0 || t > 0.85;
			if (isArrived !== arrived) arrived = isArrived;
			const here = t > 0.85 ? chapters[k + 1].id : t === 0 ? c.id : null;
			if (here && !visited[here]) visited = { ...visited, [here]: true };

			// camera
			const w = vw / cam.s;
			const h = vh / cam.s;
			const x0 = cam.cx - w / 2;
			const y0 = cam.cy - h / 2;
			svgEl.setAttribute('viewBox', `${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);

			// overlay pins; a note flips sides rather than leave the screen or sit on the text
			const side = phone ? 'none' : textSide[now];
			const textW = Math.max(vw * 0.38, 470);
			const lo = side === 'left' ? textW : 8;
			const hi = side === 'right' ? vw - textW : vw - 8;
			const reach = phone ? 250 : 330;
			for (const el of pinList) {
				const px = (Number(el.dataset.wx) - x0) * cam.s;
				const py = (Number(el.dataset.wy) - y0) * cam.s;
				el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
				if (el.dataset.pref) {
					let h = el.dataset.pref;
					if (h === 'e' && px + reach > hi) h = 'w';
					else if (h === 'w' && px - reach < lo) h = 'e';
					if (el.dataset.h !== h) el.dataset.h = h;
				}
			}

			// service main progress and its tip
			if (trunkEl && tipEl) {
				const la = anchors[c.id] ?? 0;
				const lb = k < chapters.length - 1 ? (anchors[chapters[k + 1].id] ?? la) : la;
				const e = t * t * (3 - 2 * t);
				const len = la + (lb - la) * e;
				trunkEl.style.strokeDasharray = `${len.toFixed(1)} 99999`;
				const q = trunkEl.getPointAtLength(len);
				tipEl.setAttribute('cx', q.x.toFixed(1));
				tipEl.setAttribute('cy', q.y.toFixed(1));
			}

			// minimap and readout
			if (mapView) {
				mapView.setAttribute('x', String(Math.max(0, x0)));
				mapView.setAttribute('y', String(Math.max(0, y0)));
				mapView.setAttribute('width', String(Math.min(W, x0 + w) - Math.max(0, x0)));
				mapView.setAttribute('height', String(Math.min(H, y0 + h) - Math.max(0, y0)));
			}
			const ro_ = `GRID ${gridRef(cam.cx, cam.cy)} · ×${(cam.s / fits[0].s).toFixed(1)}`;
			if (ro_ !== readoutText) readoutText = ro_;

			// register: which paper row is at the reading line
			if (now === 'register') {
				const rows = rootEl.querySelectorAll<HTMLElement>('[data-paper]');
				let best = -1;
				let bd = Infinity;
				const line = phone ? vh * 0.72 : vh * 0.5;
				rows.forEach((r) => {
					const b = r.getBoundingClientRect();
					const d = Math.abs(b.top + b.height / 2 - line);
					if (d < bd) {
						bd = d;
						best = Number(r.dataset.paper);
					}
				});
				if (best !== activePaper) activePaper = best;
			} else if (activePaper !== -1) {
				activePaper = -1;
			}
		};

		const start = () => {
			if (running) return;
			running = true;
			dirty = true;
			raf = requestAnimationFrame(frame);
		};
		const stop = () => {
			running = false;
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
		};

		measure();
		pinList = pinEls();
		// the sheet frame draws itself on load
		const t0 = setTimeout(() => (visited = { ...visited, frame: true }), 150);

		const ro = new ResizeObserver(() => measure());
		ro.observe(rootEl);
		ro.observe(stageEl!);
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting && !document.hidden) start();
				else stop();
			},
			{ rootMargin: '0px' }
		);
		io.observe(rootEl);
		const onVis = () => (document.hidden ? stop() : start());
		document.addEventListener('visibilitychange', onVis);
		start();

		return () => {
			stop();
			clearTimeout(t0);
			ro.disconnect();
			io.disconnect();
			document.removeEventListener('visibilitychange', onVis);
		};
	});

</script>

<div class="stage" bind:this={stageEl}>
	<Sheet
		bind:svg
		bind:trunkEl
		bind:tipEl
		{drawn}
		{site}
		{activePaper}
		{label}
	/>
	<div class="overlay" bind:this={overlay}>
		{#each pins as pin, i (i)}
			<div
				class="pin"
				class:show={active === pin.cam && arrived}
				data-wx={pin.x}
				data-wy={pin.y}
				data-v={pin.dir[0]}
				data-h={pin.dir[1] === 'e' ? 'e' : 'w'}
				data-pref={pin.dir[1] === 'e' ? 'e' : 'w'}
				style="--d:{(i % 3) * 140 + 700}ms"
				aria-hidden="true"
			>
				<span class="head"></span>
				<svg class="leader" width="90" height="60" viewBox="0 0 90 60">
					<path class="le-ne" d="M 0 60 L 40 20 H 90" />
					<path class="le-se" d="M 0 0 L 40 40 H 90" />
					<path class="le-nw" d="M 90 60 L 50 20 H 0" />
					<path class="le-sw" d="M 90 0 L 50 40 H 0" />
				</svg>
				<span class="note">
					<b>{pin.title}</b>
					{#if pin.note}<span>{pin.note}</span>{/if}
				</span>
			</div>
		{/each}

		{#each sitePins as s, i (s.id)}
			<a
				class="site-pin"
				class:show={site}
				href="#{s.id}"
				data-wx={s.x}
				data-wy={s.y}
				style="--d:{i * 120 + 500}ms"
				tabindex={site ? 0 : -1}
			>
				<span class="no">{s.no}</span><span class="sl">{s.label}</span>
			</a>
		{/each}

	</div>

	<div class="instruments" aria-hidden="true">
		<svg class="minimap" viewBox="0 0 {W} {H}">
			<rect class="m-sheet" x="60" y="60" width={W - 120} height={H - 120} />
			{#each Object.entries(zones) as [id, r] (id)}
				<rect class="m-zone" class:cur={active === id || activeTopic === id} x={r.x} y={r.y} width={r.w} height={r.h} />
			{/each}
			<path class="m-trunk" d={trunk} />
			<rect class="m-view" bind:this={mapView} x="0" y="0" width={W} height={H} />
		</svg>
		<p class="readout">{readoutText}</p>
	</div>
</div>

<style>
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		background: var(--k4-table);
	}
	.overlay {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.pin,
	.site-pin {
		position: absolute;
		left: 0;
		top: 0;
		will-change: transform;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.4s ease,
			visibility 0s linear 0.4s;
	}
	.pin.show,
	.site-pin.show {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.5s ease var(--d, 0ms),
			visibility 0s linear 0s;
	}
	.head {
		position: absolute;
		left: -7px;
		top: -7px;
		width: 14px;
		height: 14px;
		background: var(--k4-pin);
		box-shadow: 0 0 0 3px var(--k4-field);
	}
	.pin .head::after {
		content: '';
		position: absolute;
		inset: -9px;
		border: 1px solid var(--k4-pin);
		opacity: 0.7;
		animation: k4-ping 2.4s ease-out infinite;
	}
	@keyframes k4-ping {
		from {
			transform: scale(0.6);
			opacity: 0.8;
		}
		to {
			transform: scale(1.6);
			opacity: 0;
		}
	}
	.leader {
		position: absolute;
		overflow: visible;
	}
	.leader path {
		display: none;
		fill: none;
		stroke: var(--k4-pin);
		stroke-width: 1.25;
		stroke-dasharray: 140;
		stroke-dashoffset: 140;
		transition: stroke-dashoffset 0.6s ease calc(var(--d, 0ms) + 100ms);
	}
	.pin.show .leader path {
		stroke-dashoffset: 0;
	}
	[data-v='n'][data-h='e'] .le-ne,
	[data-v='s'][data-h='e'] .le-se,
	[data-v='n'][data-h='w'] .le-nw,
	[data-v='s'][data-h='w'] .le-sw {
		display: block;
	}
	[data-h='e'] .leader {
		left: 0;
	}
	[data-h='w'] .leader {
		left: -90px;
	}
	[data-v='n'] .leader {
		top: -60px;
	}
	[data-v='s'] .leader {
		top: 0;
	}
	.note {
		position: absolute;
		display: flex;
		flex-direction: column;
		gap: 3px;
		width: max-content;
		max-width: 220px;
		padding: 8px 10px 9px;
		background: var(--k4-field);
		border: 1px solid rgba(255, 138, 76, 0.7);
		color: var(--k4-text);
		font: 500 13px/1.3 var(--k4-sans);
	}
	.note b {
		font: 500 10.5px/1.2 var(--k4-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k4-pin);
	}
	[data-v='n'] .note {
		top: -40px;
		translate: 0 -50%;
	}
	[data-v='s'] .note {
		top: 40px;
		translate: 0 -50%;
	}
	[data-h='e'] .note {
		left: 94px;
	}
	[data-h='w'] .note {
		right: 94px;
	}

	.site-pin {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		transform-origin: 0 0;
		margin: 0;
		padding: 0 12px 0 0;
		height: 34px;
		translate: -17px -17px;
		background: var(--k4-text);
		color: var(--k4-field);
		font: 600 14px/1 var(--k4-sans);
		text-decoration: none;
		white-space: nowrap;
		pointer-events: auto;
	}
	.site-pin .no {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		background: var(--k4-pin);
		color: #1c0d04;
		font: 600 11px/1 var(--k4-mono);
	}
	.site-pin:hover {
		background: #fff;
	}
	.site-pin:focus-visible {
		outline: 2px solid var(--k4-pin);
		outline-offset: 3px;
	}

	.instruments {
		position: absolute;
		right: 28px;
		bottom: 24px;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 8px;
		pointer-events: none;
	}
	.minimap {
		width: 168px;
		height: auto;
		background: rgba(10, 58, 47, 0.86);
		border: 1px solid rgba(242, 241, 227, 0.28);
	}
	.m-sheet {
		fill: var(--k4-field);
		stroke: rgba(242, 241, 227, 0.4);
		stroke-width: 14;
	}
	.m-zone {
		fill: rgba(242, 241, 227, 0.07);
		stroke: rgba(242, 241, 227, 0.32);
		stroke-width: 12;
	}
	.m-zone.cur {
		fill: rgba(255, 138, 76, 0.22);
	}
	.m-trunk {
		fill: none;
		stroke: var(--k4-pin);
		stroke-width: 18;
		stroke-dasharray: 40 50;
	}
	.m-view {
		fill: rgba(242, 241, 227, 0.1);
		stroke: var(--k4-text);
		stroke-width: 26;
	}
	.readout {
		margin: 0;
		padding: 5px 8px;
		background: rgba(10, 58, 47, 0.86);
		color: var(--k4-text);
		font: 500 11px/1 var(--k4-mono);
		letter-spacing: 0.08em;
	}

	@media (max-width: 759px) {
		.instruments {
			top: 64px;
			right: 12px;
			bottom: auto;
		}
		.minimap {
			width: 92px;
		}
		.site-pin {
			padding: 0;
		}
		.site-pin .sl {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		.readout {
			font-size: 10px;
		}
		.note {
			max-width: 150px;
			font-size: 12px;
		}
	}
</style>
