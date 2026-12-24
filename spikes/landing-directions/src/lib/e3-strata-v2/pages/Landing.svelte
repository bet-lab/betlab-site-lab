<script lang="ts">
	// The landing. One pinned stage carries the opening and the five research areas: the opening
	// street fills the window with wind over its roofs, then draws in to a frame on the right; each
	// area's scene comes into the frame in bands, from the ground up, like strata laid one on
	// another, while its name and lines take the left. Below: the newest publications, news and
	// software, then the site map.
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Stage from '../Stage.svelte';
	import { getSite } from '../context.js';
	import { e3, labelOf } from '../copy.js';
	import { NARROW, say } from '../lines.js';
	import { FRAME_SIZES, sceneOf, tells } from '../scenes.js';
	import { t } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { news, repos, repoUrl } from '#lib/site/facts.js';
	import { readingLine } from '#lib/site/reading-line.js';
	import { topics } from '#lib/site/topics.js';
	import { linkOf, works } from '#lib/site/works.js';

	const site = getSite();
	const lang = $derived(site.lang);

	const papers = works.filter((w) => w.type === 'journal').slice(0, 4);
	const latest = news.slice(0, 5);
	const tools = repos.filter((r) => r.docs);

	// The script of the pinned stage, in window heights of scrolling.
	const HOLD = 0.4; // the opening, full window
	const DRAWN = 1.15; // the opening has drawn in to the frame
	const START = 1.5; // the first area begins to come in
	const WIPE = 0.5; // each area: its bands come in,
	const HOLDS = 0.6; // then it holds;
	// or, where its story goes with the scroll (scenes.ts `tells`), it is told so long: from a little before the last band
	// is in to a little before the next area
	const [EARLY, RESTS] = [0.08, 0.16];
	const BANDS = 6;
	type Script = { at: number[]; end: number };
	/** where each area begins to come in, and where the last one ends, for how long they hold */
	const scriptOf = (holds: number[]): Script => {
		const at = [START];
		for (const h of holds) at.push(at[at.length - 1] + WIPE + h);
		return { at, end: at[at.length - 1] };
	};
	const long = $derived(topics.map((x) => (site.by && tells[sceneOf[x.id]]?.[site.trials[sceneOf[x.id]] ?? '']) || 0));
	const told = $derived(scriptOf(long.map((n) => (n ? n - EARLY + RESTS : HOLDS))));
	// (nothing is told where less motion is asked for)
	const still = scriptOf(topics.map(() => HOLDS));

	/** how far down the pinned stage, in window heights */
	let s = $state(0);
	let calm = $state(false);
	const script = $derived(calm ? still : told);
	const at = $derived(script.at);

	const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
	const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
	const smooth = (a: number, b: number, x: number) => ease(clamp((x - a) / (b - a)));

	// For readers who ask for less motion the stage cuts instead of moving: the opening is either
	// the whole window or the frame, an area's scene is either out or in, and the layers keep still.
	const cut = (a: number, b: number) => (s >= (a + b) / 2 ? 1 : 0);
	/** 0 → 1 while the opening draws in to the frame */
	const drawn = $derived(calm ? cut(HOLD, DRAWN) : smooth(HOLD, DRAWN, s));
	/** for each area, 0 → 1 while its bands come in */
	const into = $derived(
		topics.map((_, k) => (calm ? cut(at[k], at[k] + WIPE) : clamp((s - at[k]) / WIPE)))
	);
	/** the area whose picture has the frame (-1: the opening's) */
	const current = $derived.by(() => {
		let c = -1;
		into.forEach((q, k) => {
			if (q > 0.45) c = k;
		});
		return c;
	});
	/** The area whose words are on (-1: the opening's; undefined: none). The words that leave are gone
	 *  before the next ones come, so the two are never read over each other: `GONE` is the time they
	 *  take to go (.say, .area below) and a frame. */
	const GONE = 200;
	let said = $state<number | undefined>(-1);
	$effect(() => {
		const next = current;
		if (untrack(() => said) === next) return;
		if (calm) {
			said = next;
			return;
		}
		said = undefined;
		const timer = setTimeout(() => (said = next), GONE);
		return () => clearTimeout(timer);
	});
	/** how far past its coming in an area is, in window heights, and how long it then holds */
	const since = (k: number) => s - (at[k] + WIPE);
	const holds = (k: number) => at[k + 1] - at[k] - WIPE;
	/** how far into its hold the current area is (for the line under its name) */
	const held = $derived(current < 0 ? 0 : clamp(since(current) / holds(current)));
	/** how far its story is told, where it goes with the scroll */
	const tell = (k: number) => (long[k] ? clamp((since(k) + EARLY) / long[k]) : undefined);
	/** px the sky moves apart from the buildings, over its hold and before it */
	const slid = (k: number) => since(k) * 34 * (since(k) > 0 ? HOLDS / holds(k) : 1);

	/** The incoming scene's outline: bands from the ground up, each sliding in from the right. */
	const LAG = 0.16;
	/** how far in a band is, 0 → 1; the band at the ground (order 0) comes first, the top one last */
	const reach = (q: number, order: number) => ease(clamp(q * (1 + LAG * (BANDS - 1)) - order * LAG));
	/** a band's edge as the clip path writes it (to a hundredth of a percent) */
	const edge = (local: number) => ((1 - local) * 100).toFixed(2);
	const bands = (q: number) => {
		if (q <= 0) return 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)';
		if (q >= 1) return 'none';
		const pts: string[] = ['100% 0'];
		for (let b = 0; b < BANDS; b++) {
			// the top band (b = 0) comes last
			const x = edge(reach(q, BANDS - 1 - b));
			pts.push(`${x}% ${((b / BANDS) * 100).toFixed(2)}%`, `${x}% ${(((b + 1) / BANDS) * 100).toFixed(2)}%`);
		}
		pts.push('100% 100%');
		return `polygon(${pts.join(', ')})`;
	};

	/** a scene can be seen (so it is described to screen readers) from when its first band shows until
	 *  the next scene's last band has closed over it — judged on the clip path's own numbers */
	const showing = (q: number) => q >= 1 || (q > 0 && edge(reach(q, 0)) !== '100.00');
	const covering = (q: number) => q >= 1 || (q > 0 && edge(reach(q, BANDS - 1)) === '0.00');
	const shown = (k: number) => (k < 0 || showing(into[k])) && !covering(into[k + 1] ?? 0);

	/** a scene is drawn while it can be seen (and a moment before, so it is ready) */
	const liveArea = (k: number) => s > at[k] - 0.4 && (k === topics.length - 1 || into[k + 1] < 1);

	/** the same place in another script: as far into the same area's hold */
	const placeIn = (to: Script, from: Script, s: number) => {
		const k = Math.min(topics.length, from.at.filter((x) => s >= x).length) - 1;
		if (k < 0 || k >= topics.length) return s;
		const d = s - from.at[k];
		const [a, b] = [from, to].map((x) => x.at[k + 1] - x.at[k] - WIPE);
		return to.at[k] + (d <= WIPE ? d : WIPE + ((d - WIPE) * b) / a);
	};

	/** px the pinned stage has gone up past the window's top, once its scroll has run out */
	let up = $state(0);
	let section: HTMLElement | undefined = $state();
	let pin: HTMLElement | undefined = $state();
	const track: Attachment<HTMLElement> = (node) => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		calm = reduce.matches;
		let raf = 0;
		/** how wide the page is laid out (not `innerWidth`: Safari's gets smaller while a reader zooms in with two fingers) */
		const wideNow = () => document.documentElement.clientWidth;
		// when last measured: how wide the page was, px of scrolling the stage takes, how much of the stage has then gone
		// up (0–1) and, once it is all gone, how far past it the page stands and the line the reader is at there
		let wide = wideNow();
		let room = 0;
		let gone = 0;
		let past = 0;
		/** the script it was measured by */
		let was = untrack(() => script);
		const line = readingLine(node);
		const measure = () => {
			raf = 0;
			calm = reduce.matches;
			if (script !== was) s = placeIn(script, was, s);
			was = script;
			const r = node.getBoundingClientRect();
			let top = r.top;
			const now = Math.max(0, r.height - (pin?.clientHeight ?? innerHeight));
			// in a window of another shape (a phone folded, opened or turned, a side of the window dragged) the stage takes
			// more scrolling or less and the words below it break anew: the reader stays where they were in it, or at the
			// line they were at below it, and not half-way into another scene
			const longer = Math.abs(now - room) > 0.5;
			if (room && now && top < 0 && (longer || wideNow() !== wide)) {
				if (!line.back() && longer)
					scrollBy({ top: top + (s / script.end) * now + gone * (r.height - now) + past, behavior: 'instant' });
				top = node.getBoundingClientRect().top;
			}
			wide = wideNow();
			room = now;
			s = room > 0 ? clamp(-top / room) * script.end : 0;
			up = Math.max(0, -top - room);
			gone = clamp(up / Math.max(1, r.height - now));
			past = Math.max(0, -top - r.height);
			if (gone < 1) line.drop();
			else line.keep();
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(measure);
		};
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		// (the stage can take its new length after the window has told of its own)
		const longer = new ResizeObserver(onScroll);
		longer.observe(node);
		reduce.addEventListener('change', measure);
		// (it reads what it sets: this must not run again, with nothing kept, each time the page is scrolled)
		untrack(measure);
		return () => {
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			longer.disconnect();
			reduce.removeEventListener('change', measure);
			if (raf) cancelAnimationFrame(raf);
		};
	};

	/** In a window too low for the words (under about 240 px), a control that could not be seen whole
	 *  (the index, an area's link) is hidden and cannot be reached: the areas still come with scrolling
	 *  and the menu still leads to each. "Seen" means inside the stage the whole time: the index where
	 *  it sits, a link all the way along its area's rise (it starts --rise below its place, none with
	 *  reduced motion). Measured to
	 *  the sub-pixel, each control against the box that moves with it (the index against the words'
	 *  box, a link against its area, which starts at the box's top), and the stage's bottom against the
	 *  words' box as laid out, before the draw-in shift; again whenever the box or anything in it
	 *  changes size or the motion setting changes. When the rise gets shorter (less motion asked for,
	 *  or the window drops under 360 px) words already on their way keep their longer rise until they
	 *  land, so the check keeps it too for that long. */
	let spill = $state({ index: false, act: topics.map(() => false) });
	const fit: Attachment<HTMLElement> = (side) => {
		const stage = side.parentElement!;
		const below = (e: HTMLElement, frame: HTMLElement) => e.getBoundingClientRect().bottom - frame.getBoundingClientRect().top;
		const shift = (e: HTMLElement) => {
			const tf = getComputedStyle(e).transform;
			return tf === 'none' ? 0 : new DOMMatrixReadOnly(tf).m42;
		};
		/** a rise words already on their way may still be using, and the rise last read */
		let held = 0;
		let last = Number.NaN;
		let timer = 0;
		const check = () => {
			const now = parseFloat(getComputedStyle(side).getPropertyValue('--rise')) || 0;
			if (now < last) {
				held = Math.max(held, last);
				clearTimeout(timer);
				// a rise takes 0.6 s
				timer = window.setTimeout(() => {
					held = 0;
					check();
				}, 700);
			}
			last = now;
			const rise = Math.max(now, held);
			const room = stage.getBoundingClientRect().bottom - (side.getBoundingClientRect().top - shift(side)) + 0.01;
			const ix = side.querySelector<HTMLElement>('.index');
			const index = !!ix && ix.getClientRects().length > 0 && below(ix, side) > room;
			const act = [...side.querySelectorAll<HTMLElement>('.area')].map((area) => {
				const a = area.querySelector<HTMLElement>('.act');
				return !!a && area.offsetTop + below(a, area) + rise > room;
			});
			if (index !== spill.index || act.some((a, k) => a !== spill.act[k])) spill = { index, act };
		};
		const ro = new ResizeObserver(check);
		ro.observe(side);
		for (const e of side.children) ro.observe(e);
		// the rise changes with the motion setting, which changes no size
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		reduce.addEventListener('change', check);
		return () => {
			ro.disconnect();
			reduce.removeEventListener('change', check);
			clearTimeout(timer);
		};
	};

	/** take the reader to an area's place in the pinned stage */
	const go = (k: number) => {
		if (!section || !pin) return;
		const room = section.offsetHeight - pin.clientHeight;
		const top = section.getBoundingClientRect().top + scrollY + ((at[k] + WIPE + (long[k] ? 0 : 0.12)) / script.end) * room;
		scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
	};
</script>

<svelte:head>
	<title>{t.siteTitle[lang]}</title>
</svelte:head>

<!-- `bare`: the opening's picture still stands under the head line, which then has no ground of its own -->
<section class="scroll" class:bare={drawn < 1} bind:this={section} style:--end={told.end + 1} style:--still={still.end + 1} {@attach track}>
	<div class="pin" bind:this={pin}>
		<!-- the opening: the whole window, then a frame on the right -->
		<div class="open" style:--q={drawn} style:--under={covering(into[0]) ? '2px' : '0px'}>
			<Stage
				id="open"
				label={shown(-1) ? labelOf('open')[lang] : undefined}
				eager
				live={into[0] < 1}
				sizes="100vw"
				drift={calm ? 0 : Math.min(s, DRAWN) * 46}
				lift={calm ? 0 : -Math.min(s, DRAWN) * 14}
				class="fill"
			/>
		</div>
		<div
			class="hero"
			style:--o={1 - (calm ? cut(HOLD * 0.6, HOLD + 0.42) : smooth(HOLD * 0.6, HOLD + 0.42, s))}
			inert={calm ? cut(HOLD * 0.6, HOLD + 0.42) === 1 : s > HOLD + 0.3}
		>
			<h1>{say(t.heroTitle, lang, 14)}</h1>
			<p>{say(t.heroLead, lang)}</p>
		</div>

		<!-- the five areas, each over the last; one that is covered ends a little inside the one over it, or a frame whose
		     side falls between two px of the screen would show it there as a line -->
		{#each topics as topic, k (topic.id)}
			{@const q = into[k]}
			{@const next = into[k + 1] ?? 0}
			<div class="frame" style:clip-path={covering(next) ? 'inset(2px)' : bands(q)} style:z-index={k + 2}>
				<Stage
					id={sceneOf[topic.id]}
					label={shown(k) ? labelOf(sceneOf[topic.id], site.trials[sceneOf[topic.id]])[lang] : undefined}
					live={liveArea(k)}
					sizes={FRAME_SIZES}
					trial={site.trials[sceneOf[topic.id]]}
					tell={tell(k)}
					drift={calm ? 0 : slid(k) + next * 30}
					lift={calm ? 0 : -next * 18}
					class="fill"
					vt={current === k ? 'e3-scene' : undefined}
				/>
			</div>
		{/each}

		<!-- the words beside the frame -->
		<!-- while the opening draws in, the words are cut where the picture's left edge is, so none of
		     them shows over it (with the frame on top the cut is nothing: the words ride under it); until
		     it has drawn in, nothing in them shows (opening line, index) or takes the pointer, a
		     selection or the focus, so what is seen and what can be reached stay the same -->
		<div
			class="side"
			class:up={up > 0}
			{@attach fit}
			inert={drawn < 1}
			style:--in={drawn}
			style:--up="{up}px"
			style:clip-path={drawn < 1 ? 'inset(0 max(0px, calc((1 - var(--in)) * var(--fl) - 56px)) 0 0)' : undefined}
		>
			<div class="say" class:on={said === -1 && drawn >= 1} inert={!(said === -1 && drawn >= 1)}>
				<h2>{t.areas[lang]}</h2>
				<p>{say(t.panelHead, lang)}</p>
			</div>
			{#each topics as topic, k (topic.id)}
				<div class="area" class:on={said === k} class:gone={current > k} inert={said !== k}>
					<h2 lang="en">{topic.name}</h2>
					<p class="about">{say(topic.about, lang, NARROW)}</p>
					<p class="lead">{say(topic.lead, lang)}</p>
					<a class="act" class:spill={spill.act[k]} inert={spill.act[k]} href={site.toArea(topic.slug)}>{e3.moreOn[lang]}</a>
				</div>
			{/each}
			<!-- the index takes the focus (and shows) only once the opening has drawn in: before that the
			     words ride under the picture's edge or are cut at it, and nothing in them can take the focus -->
			<ol class="index" lang="en" aria-label={t.areas[lang]} inert={drawn < 1 || spill.index}>
				{#each topics as topic, k (topic.id)}
					<li class:on={current === k}>
						<button type="button" onclick={() => go(k)} aria-current={current === k ? 'step' : undefined}>
							<span>{topic.name}</span>
							<i style:--held={current === k ? held : current > k ? 1 : 0}></i>
						</button>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</section>

<section class="latest pad">
	<h2 class="hg">{e3.latest[lang]}</h2>
	<div class="two">
		<div>
			<h3 class="hg">{t.recentPapers[lang]}</h3>
			<ul class="rows">
				{#each papers as w (w.title)}
					{@const href = linkOf(w)}
					<li class="paper hg" lang="en">
						{#if href}
							<a class="title" {href} rel="external">{w.title}</a>
						{:else}
							<span class="title">{w.title}</span>
						{/if}
						<p class="meta">{w.venue.split('.')[0]} · {w.year}</p>
					</li>
				{/each}
			</ul>
			<a class="act hg" href={site.to('publications/')}>{t.allPapers[lang]}</a>
		</div>
		<div>
			<h3 class="hg">{t.latestNews[lang]}</h3>
			<ul class="rows">
				{#each latest as n (n.date + n.title)}
					<li class="news hg">
						<p class="when">{day(n.date, lang, n.until)}</p>
						<p class="title" lang="en">{n.title}</p>
					</li>
				{/each}
			</ul>
			<a class="act hg" href={site.to('news/')}>{t.allNews[lang]}</a>
		</div>
	</div>
	<div class="tools">
		<h3 class="hg">{t.openSource[lang]}</h3>
		<ul lang="en">
			{#each tools as r (r.name)}
				<li class="hg">
					<a href={r.docs ?? repoUrl(r.name)} rel="external">
						<strong>{r.name}</strong>
						<span>{r.about}</span>
					</a>
				</li>
			{/each}
		</ul>
		<a class="act hg" href={site.to('software/')}>{t.allSoftware[lang]}</a>
	</div>
</section>

<style>
	/* ---------- the pinned stage ---------- */
	.scroll {
		position: relative;
		height: calc(var(--end) * 100svh);
		/* where the frame sits once the opening has drawn in */
		--ft: calc(var(--head) + 8px);
		/* from a third of the window to its right and bottom edges, square: about 61 % of a 1440 × 900
		   window (the first version's frame, 42vw to the margin, was 47 %); the narrow and tall windows
		   below set their own */
		--fr: 0px;
		--fb: 0px;
		--fl: 33vw;
		/* where the words begin */
		--wt: var(--ft);
		/* the words' foot, kept off the window's edge when the frame runs to it */
		--sb: max(var(--fb), 28px);
	}
	@media (prefers-reduced-motion: reduce) {
		.scroll {
			height: calc(var(--still) * 100svh);
		}
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.open,
	.frame {
		position: absolute;
	}
	.open {
		inset: 0;
		z-index: 1;
		clip-path: inset(
			calc(var(--q) * var(--ft) + var(--under)) calc(var(--q) * var(--fr) + var(--under)) calc(var(--q) * var(--fb) + var(--under))
				calc(var(--q) * var(--fl) + var(--under)) round 0
		);
	}
	.frame {
		top: var(--ft);
		right: var(--fr);
		bottom: var(--fb);
		left: var(--fl);
		overflow: hidden;
	}
	.open :global(.fill),
	.frame :global(.fill) {
		position: absolute;
		inset: 0;
	}

	/* the opening's words, in the sky */
	.hero {
		position: absolute;
		z-index: 9;
		left: var(--gut);
		top: calc(var(--head) + clamp(24px, 5svh, 72px));
		max-width: min(42rem, 62vw);
		opacity: var(--o);
		transform: translateY(calc((1 - var(--o)) * -28px));
	}
	.hero h1 {
		font-size: var(--t-1);
		line-height: 1.08;
	}
	.hero p {
		margin-top: 18px;
		max-width: 35em;
		text-wrap: balance;
		font-size: 17px;
		line-height: 1.55;
		color: var(--ink-2);
	}

	/* the words beside the frame: one cell holds the opening's words and the five areas' words, one
	   over another, and the index keeps its own row at the foot, so the two can never meet — in a
	   window too short for both, the index goes down rather than over the words */
	.side {
		position: absolute;
		z-index: 9;
		left: var(--gut);
		top: var(--wt);
		/* to the window's edge, so that what stands below the words' foot in a low window is still under the mask below */
		bottom: 0;
		padding-bottom: var(--sb);
		width: calc(var(--fl) - var(--gut) - 56px);
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto minmax(0, 1fr) auto;
		opacity: clamp(0, calc((var(--in) - 0.7) * 4), 1);
		/* how far below its place an incoming area's words start their rise (read by the fit check) */
		--rise: 22px;
	}
	/* when the stage goes up with the page the words fade before they reach the head line, over the 44px
	   under it, as the page's other words do (e3.css .hg); the fade opens with the first 44px of the way,
	   so nothing changes at the moment the stage lets go */
	.side.up {
		--hl: calc(var(--head) + var(--up) - var(--wt));
		--fade: linear-gradient(
			to bottom,
			transparent var(--hl),
			rgb(0 0 0 / 0.38) calc(var(--hl) + min(var(--up), 44px) * 0.364),
			#000 calc(var(--hl) + min(var(--up), 44px))
		);
		mask-image: var(--fade);
		/* the ring of a focused item stands 5px out at the sides of the column: the mask leaves it whole */
		mask-clip: no-clip;
	}
	@supports (mask-border-source: none) {
		.side.up {
			mask-image: none;
			mask-border: var(--fade) 0 fill / 0 / 0 8px;
		}
	}
	/* in a very low window the words rise a shorter way, so a link that fits still fits on its way in */
	@media (max-height: 360px) {
		.side {
			--rise: 8px;
		}
	}
	/* for readers who ask for less motion the words do not rise at all */
	@media (prefers-reduced-motion: reduce) {
		.side {
			--rise: 0px;
		}
	}
	.say,
	.area {
		grid-area: 1 / 1;
		align-self: start;
		min-width: 0;
		padding-top: clamp(12px, 6svh, 64px);
		opacity: 0;
		transform: translateY(var(--rise));
		/* the words that leave are gone in 0.18 s (`GONE` in the script waits for them) */
		transition:
			opacity 0.18s linear,
			transform 0.6s var(--ease);
		pointer-events: none;
	}
	.area.gone {
		transform: translateY(-22px);
	}
	/* the incoming words start to show the moment they can be reached */
	.say.on,
	.area.on {
		opacity: 1;
		transform: none;
		pointer-events: auto;
		transition:
			opacity 0.5s var(--ease),
			transform 0.6s var(--ease);
	}
	/* nor do they fade: this also ends a fade that is running when the setting changes */
	@media (prefers-reduced-motion: reduce) {
		.side .say,
		.side .area {
			transition: none;
		}
	}
	.say h2,
	.area h2 {
		font-size: var(--t-1);
		line-height: 1.06;
		max-width: 11em;
	}
	.say p {
		text-wrap: balance;
		margin-top: 18px;
		max-width: 22em;
		font-size: 18px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	.area .about {
		text-wrap: balance;
		margin-top: 16px;
		font-size: 18px;
		line-height: 1.45;
		color: var(--ink);
		max-width: 24em;
	}
	.area .lead {
		margin-top: 12px;
		max-width: 30em;
		font-size: 16px;
		line-height: 1.6;
		color: var(--ink-3);
	}
	.area .act {
		margin-top: 14px;
	}
	/* past the words' box in a window too low for it: not shown, not reachable */
	.area .act.spill {
		visibility: hidden;
	}
	.index {
		grid-area: 3 / 1;
		/* above the words: while an area's words rise into place they may pass over the index for a
		   moment, and the index keeps its buttons */
		position: relative;
		z-index: 1;
		display: grid;
		border-top: 1px solid var(--line);
		transition: opacity 0.3s var(--ease);
	}
	/* while it cannot take the focus it is not shown either: it comes in when it can, and goes at
	   once when it cannot */
	.index[inert] {
		opacity: 0;
		transition: none;
	}
	/* the words go the same way when the picture draws back out (scrolling up): the panel stops
	   taking the focus and what it showed goes at once, not over the fade, so nothing stays on screen
	   that the pointer, the focus or a screen reader cannot reach */
	.side[inert] .say,
	.side[inert] .area {
		transition: none;
	}
	.index button {
		position: relative;
		display: block;
		width: 100%;
		padding: 9px 0 10px;
		border: 0;
		border-bottom: 1px solid var(--line);
		background: none;
		text-align: left;
		font-size: 14.5px;
		font-weight: 500;
		color: var(--ink-3);
		cursor: pointer;
		transition: color 0.3s var(--ease);
	}
	.index button:hover,
	.index li.on button {
		color: var(--ink);
	}
	/* how far into the area the reader is */
	.index i {
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 1px;
		background: var(--ink);
		transform: scaleX(var(--held));
		transform-origin: 0 50%;
	}

	/* ---------- the newest ---------- */
	.latest {
		padding-top: clamp(96px, 11vw, 168px);
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	.latest > h2 {
		font-size: var(--t-1);
		line-height: 1.1;
		max-width: 16em;
	}
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
		gap: clamp(40px, 6vw, 112px);
		margin-top: clamp(48px, 5vw, 80px);
	}
	h3 {
		padding-bottom: 14px;
		font-size: 15px;
		font-weight: 500;
		letter-spacing: 0;
		color: var(--ink-3);
		border-bottom: 1px solid var(--line-2);
	}
	.rows {
		margin-bottom: 12px;
	}
	.rows li {
		padding: 18px 0 19px;
		border-bottom: 1px solid var(--line);
	}
	.paper .title {
		display: block;
		font-size: 17px;
		line-height: 1.4;
		font-weight: 600;
		letter-spacing: -0.008em;
		max-width: 38em;
	}
	/* a title that opens says so when its row is pointed at, as in the other lists of papers (see WorkRow) */
	a.title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		text-decoration-color: transparent;
		transition: text-decoration-color 0.18s var(--ease);
	}
	@media (hover: hover) {
		.paper:hover a.title {
			text-decoration-color: color-mix(in srgb, var(--ink) 38%, transparent);
		}
		.paper a.title:hover {
			text-decoration-color: currentColor;
		}
	}
	.paper a.title:active,
	.paper a.title:focus-visible {
		text-decoration-color: currentColor;
	}
	.meta {
		margin-top: 6px;
		font-size: 14px;
		color: var(--ink-3);
	}
	.news {
		display: grid;
		grid-template-columns: 7.6em minmax(0, 1fr);
		gap: 18px;
	}
	/* a Korean date is longer ('2026. 10. 29.–30.') */
	:global(.e3[lang='ko']) .news {
		grid-template-columns: 8.2em minmax(0, 1fr);
	}
	.when {
		font-family: var(--mono);
		font-size: 12.5px;
		line-height: 1.9;
		color: var(--ink-3);
	}
	.news .title {
		font-size: 16px;
		line-height: 1.5;
		font-weight: 600;
	}
	.tools {
		margin-top: clamp(64px, 7vw, 112px);
	}
	.tools ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
		column-gap: clamp(32px, 4vw, 64px);
		margin-bottom: 12px;
	}
	.tools li a {
		display: grid;
		grid-template-columns: minmax(8.5em, auto) minmax(0, 1fr);
		gap: 18px;
		padding: 16px 0 17px;
		border-bottom: 1px solid var(--line);
	}
	.tools strong {
		font-size: 16px;
		font-weight: 600;
	}
	.tools span {
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-3);
	}
	.tools li a:hover strong {
		text-decoration: underline;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
	}

	/* ---------- a window wider than tall but short: the longer paragraph goes, the words come up ---------- */
	@media (min-aspect-ratio: 1001/1000) and (max-height: 760px) {
		.say,
		.area {
			padding-top: clamp(8px, 3svh, 24px);
		}
		.area .lead {
			display: none;
		}
		.index button {
			padding: 7px 0 8px;
		}
		/* the words leave upward only as far as their own margin, so they never reach the header */
		.area.gone {
			transform: translateY(-8px);
		}
	}
	/* a narrow window held on its side (a phone turned): the words keep a wider column */
	@media (max-width: 900px) and (min-aspect-ratio: 7/5) {
		.scroll {
			--fl: 47vw;
		}
	}
	/* and the narrowest of these: the column is too narrow for the sentence under the name */
	@media (max-width: 639px) and (min-aspect-ratio: 7/5) {
		.say p,
		.area .about {
			display: none;
		}
	}
	/* a phone on its side: the opening's words take the width, a little smaller, so they stay in the
	   sky (as they do when the frame is on top) */
	@media (max-width: 900px) and (max-height: 560px) {
		.hero {
			top: calc(var(--head) + 12px);
			max-width: none;
			right: var(--gut);
		}
		.hero p {
			font-size: 15.5px;
		}
	}
	/* the shortest windows (a small phone on its side, under the browser's bars): the name and the
	   way in, without the sentence under the name; the frame and the opening's words keep less margin
	   (the frame-on-top blocks below set their own) */
	@media (max-height: 340px) {
		.scroll {
			--fb: 16px;
		}
		.hero {
			top: calc(var(--head) + 8px);
		}
		.hero p {
			margin-top: 10px;
			font-size: 15.5px;
		}
		.say p,
		.area .about {
			display: none;
		}
	}
	/* too low for the opening's sentence to stay in the sky (in a narrower window the roofs stand
	   higher): the title alone */
	@media (max-height: 300px), (max-height: 400px) and (max-width: 820px) {
		.hero p {
			display: none;
		}
	}

	/* ---------- a window taller than wide, or narrow and not much wider than tall, or too narrow for a
	   column of words beside the frame: the frame on top, the words under it ---------- */
	@media (max-aspect-ratio: 1/1), (max-width: 900px) and (max-aspect-ratio: 7/5), (max-width: 559px) {
		.scroll {
			--ft: calc(var(--head) + 2px);
			/* from edge to edge, as it runs to the window's edges beside the words */
			--fr: 0px;
			/* the words under the frame keep at least room for a name, its sentence, a link and the index */
			--fb: max(33svh, 240px);
			--fl: 0px;
			--wt: calc(100svh - var(--fb) + 20px);
		}
		.hero {
			top: calc(var(--head) + 12px);
			max-width: none;
			right: var(--gut);
		}
		.hero p {
			font-size: 15.5px;
		}
		.side {
			padding-bottom: 20px;
			width: auto;
			right: var(--gut);
			/* while the opening draws in to the frame the words ride just under its bottom edge, so
			   they never show over the picture */
			transform: translateY(calc((1 - var(--in)) * var(--fb)));
		}
		.say,
		.area {
			padding-top: 0;
		}
		/* the frame is right above the words: the words that leave fade where they are, rather than
		   rising into the frame */
		.area.gone {
			transform: none;
		}
		/* at exactly 7 : 5 the frame-beside rules above match too: the sentence under the name comes
		   back here, and the low frame-on-top rules below decide again */
		.say p,
		.area .about {
			display: block;
		}
	}
	/* the frame on top in a low window: the sentence under the name goes, so the frame can keep more */
	@media (max-aspect-ratio: 1/1) and (max-height: 440px), (max-width: 900px) and (max-aspect-ratio: 7/5) and (max-height: 440px), (max-width: 559px) and (max-height: 440px) {
		.scroll {
			--fb: max(37svh, 176px);
		}
		.say p,
		.area .about {
			display: none;
		}
	}
	/* the shorter words: under the frame, or beside it in a window too short for the list */
	@media (max-aspect-ratio: 1/1), (max-width: 900px) and (max-aspect-ratio: 7/5), (max-width: 559px), (max-height: 560px) {
		.say h2,
		.area h2 {
			font-size: 28px;
			max-width: none;
		}
		.say p,
		.area .about {
			margin-top: 10px;
			font-size: 16px;
		}
		.area .lead {
			display: none;
		}
		/* the five areas as five short lines along the foot */
		.index {
			grid-template-columns: repeat(5, minmax(0, 1fr));
			gap: 6px;
			border-top: 0;
		}
		.index button {
			height: 28px;
			padding: 0;
			border-bottom: 2px solid var(--line);
		}
		.index span {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.index i {
			bottom: -2px;
			height: 2px;
		}
		.area .act {
			margin-top: 6px;
		}
	}
	/* the frame on top in a window with room beside a name (a foldable opened, a tablet upright): the name
	   on the left, its sentence and the link on the right, the areas' names under the index's lines. The
	   words' box is as tall as they are and no taller, so the picture has the rest of the window */
	@media (min-width: 680px) and (min-height: 441px) and (max-aspect-ratio: 1/1), (min-width: 680px) and (max-width: 900px) and (min-height: 441px) and (max-aspect-ratio: 7/5) {
		.scroll {
			--fb: 230px;
			--wt: calc(100svh - var(--fb) + 26px);
		}
		.side {
			padding-bottom: 22px;
		}
		.say,
		.area {
			display: grid;
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			column-gap: clamp(24px, 4.2vw, 52px);
			align-content: start;
		}
		.say h2,
		.area h2 {
			grid-row: 1 / span 3;
			font-size: clamp(30px, 3.9vw, 46px);
			line-height: 1.08;
			/* with the text alone made larger a long word breaks rather than reach the column beside it */
			overflow-wrap: break-word;
		}
		.say p,
		.area .about {
			grid-column: 2;
			margin-top: 4px;
			font-size: 17px;
		}
		.area .act {
			grid-column: 2;
			justify-self: start;
			margin-top: 2px;
		}
		.index {
			gap: clamp(10px, 1.6vw, 18px);
		}
		.index button {
			/* a name of one line stands with the first line of the others */
			display: grid;
			align-content: start;
			height: auto;
			min-height: 44px;
			padding: 9px 0 0;
			border-top: 2px solid var(--line);
			border-bottom: 0;
			font-size: 13px;
			line-height: 1.3;
		}
		.index span {
			position: static;
			display: block;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
			white-space: normal;
			text-wrap: balance;
			overflow-wrap: break-word;
		}
		.index i {
			top: -2px;
			bottom: auto;
		}
	}
	/* wider still: two lines for a name here and in the index, and one for the sentence, however little wider: a second one
	   would bring the link down to the index */
	@media (min-width: 860px) and (min-height: 441px) and (max-aspect-ratio: 1/1), (min-width: 860px) and (max-width: 900px) and (min-height: 441px) and (max-aspect-ratio: 7/5) {
		.scroll {
			--fb: 206px;
		}
		.say,
		.area {
			grid-template-columns: minmax(0, 1fr) minmax(443px, 1.12fr);
			column-gap: clamp(28px, 10vw - 58px, min(4.2vw, 52px));
		}
		.area .about {
			max-width: none;
		}
	}
	/* and tall enough for the paragraph too: a foldable opened is not, and its picture has that room instead */
	@media (min-width: 680px) and (min-height: 901px) and (max-aspect-ratio: 1/1), (min-width: 680px) and (max-width: 900px) and (min-height: 901px) and (max-aspect-ratio: 7/5) {
		.scroll {
			--fb: 324px;
		}
		.area .lead {
			display: block;
			grid-column: 2;
			margin-top: 8px;
			font-size: 15.5px;
			line-height: 1.55;
		}
	}
	@media (min-width: 860px) and (min-height: 901px) and (max-aspect-ratio: 1/1), (min-width: 860px) and (max-width: 900px) and (min-height: 901px) and (max-aspect-ratio: 7/5) {
		.scroll {
			--fb: 292px;
		}
	}
	/* the frame on top in the lowest windows: the frame keeps close to half the room under the header,
	   the words keep enough for the name and the way in, and the name is a little smaller; however low
	   the window, the words never take more than 65 % of that room, so the frame never closes up */
	@media (max-aspect-ratio: 1/1) and (max-height: 360px), (max-width: 900px) and (max-aspect-ratio: 7/5) and (max-height: 360px), (max-width: 559px) and (max-height: 360px) {
		.scroll {
			--fb: min(max(108px, min(176px, calc((100svh - var(--ft)) * 0.55))), calc((100svh - var(--ft)) * 0.65));
			--wt: calc(100svh - var(--fb) + 8px);
		}
		.side {
			padding-bottom: 8px;
		}
		.say h2,
		.area h2 {
			font-size: 22px;
		}
		.area .act {
			margin-top: 4px;
		}
	}
	/* any window this low: the name a little smaller beside the frame too */
	@media (max-height: 300px) {
		.say h2,
		.area h2 {
			font-size: 22px;
		}
		.area .act {
			margin-top: 4px;
		}
	}
	/* and lower still: no room for the index under the name; the scroll itself walks the areas */
	@media (max-aspect-ratio: 1/1) and (max-height: 330px), (max-width: 900px) and (max-aspect-ratio: 7/5) and (max-height: 330px), (max-width: 559px) and (max-height: 330px) {
		.index {
			display: none;
		}
	}
	@media (max-aspect-ratio: 1/1), (max-width: 900px) {
		.two {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 640px) {
		.news,
		:global(.e3[lang='ko']) .news {
			grid-template-columns: 1fr;
			gap: 2px;
		}
		.tools li a {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
</style>
