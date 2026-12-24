<script lang="ts">
	// The landing. A film of six frames is pinned to the window and scrolled through: the opening,
	// then one frame for each research area. A frame arrives as the bare photograph, wiped up over
	// the one before; then the area's quantity is laid on the things in it and the area is named.
	// Below the film the page is paper: what the lab is, its newest papers, its news. It ends where
	// the film began, with the five frames side by side as doors.
	import { onMount, tick, untrack } from 'svelte';
	import { t } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { news, repos, repoUrl } from '#lib/site/facts.js';
	import { readingLine } from '#lib/site/reading-line.js';
	import { topics, type Topic } from '#lib/site/topics.js';
	import { works } from '#lib/site/works.js';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';
	import { altOf, photoAltOf } from '../film/alts.js';
	import Doors from '../Doors.svelte';
	import FilmScene from '../film/FilmScene.svelte';
	import Placed from '../film/Placed.svelte';
	import Readout from '../film/Readout.svelte';
	import Year from '../film/Year.svelte';
	import { byScroll } from '../film/story.js';
	import { aloneOf, highOf, inkOf, shadeOf } from '../film/index.js';
	import type { Reading, SceneId } from '../film/types.js';
	import Held from '../Held.svelte';
	import { nameParts, openTitleKo } from '../lines.js';
	import { carry, thinned, underHead } from '../motion.js';
	import { holds, isOff, isShort, keepsOwn, lies, panelOf, standOf } from '../panel.svelte.js';
	import WorkRow from '../WorkRow.svelte';
	import { EARLY_LONG, FILM, LONG, READ, STEP, WIPE, scriptOf } from './film-script.js';

	const site = getSite();
	/** a scene's colour, which a candidate of the address (`?open=` …) may change: read again when the address does */
	const inkFor = (id: Parameters<typeof inkOf>[0]) => {
		void site.search;
		return inkOf(id);
	};
	const shadeFor = (id: SceneId) => {
		void site.search;
		return shadeOf(id);
	};
	/** whether an area's words stand in its frame's sky (Scene.high) */
	const highFor = (id: SceneId) => {
		void site.search;
		return highOf(id);
	};
	/** whether it says all it has to say on its picture, with no panel (Scene.alone) */
	const aloneFor = (id: SceneId) => {
		void site.search;
		return aloneOf(id);
	};
	const lang = $derived(site.lang);
	/** How the panel stands (?panel=, panel.svelte.ts): on the words' line as made, or off it. */
	const way = $derived(panelOf(site.search));
	/** The opening's version (?open=): a new one is a new picture, so b and f place its panel afresh. */
	const version = $derived(new URLSearchParams(site.search).get('open') ?? '');

	const frames: { id: SceneId; topic?: Topic }[] = [{ id: 'open' }, ...topics.map((topic) => ({ id: topic.id, topic }))];
	let calm = $state(false);
	// The film's timing, in screens scrolled (film-script.ts): what the address asks for (`?by=scroll`: the stories go with
	// the scroll, and the film is that much longer), read from the address itself once the page runs. With motion reduced
	// there is no story, and nothing is longer.
	let query = $state(untrack(() => site.search));
	const by = $derived(byScroll(query) && !calm);
	const script = $derived(scriptOf(by ? query : ''));
	const LEN = $derived(script.len);
	const startOf = (k: number) => script.at[k] ?? script.len;
	/** Where a reader is brought to a frame: its words are there, and its story, if the scroll tells it, begins. */
	const landOf = (k: number) => startOf(k) + (script.long[k] ? READ + 0.02 : WIPE + 0.3);

	let track: HTMLElement | undefined = $state();
	let stage: HTMLElement | undefined = $state();
	let p = $state(0);
	/** A phone held upright: the words stand on the slate under the frame, not on the frame. */
	let upright = $state(false);
	let inFilm = $state(true);
	let readings = $state<(Reading | null)[]>(frames.map(() => null));

	const unit = (x: number) => Math.min(1, Math.max(0, x));
	const ease = (x: number) => x * x * (3 - 2 * x);
	const last = frames.length - 1;

	const at = $derived(
		frames.map((_, k) => {
			if (calm) return { wipe: 1, read: 1, words: 1, clear: true, seen: true, near: true, zoom: 1, tell: undefined };
			const s = startOf(k);
			const next = startOf(k + 1);
			const wipe = k === 0 ? 1 : unit((p - s) / WIPE);
			const covered = k === last ? 0 : unit((p - next) / WIPE);
			const come = k === 0 ? 1 : unit((p - s - 0.36) / 0.14);
			const go = k === last ? 1 : 1 - unit((p - next + 0.04) / 0.12);
			const long = script.long[k];
			const read = k === 0 ? 1 : ease(unit((p - s - 0.3) / 0.24));
			const words = come * go;
			return {
				wipe,
				// (where the page may stop on any part of the way, a reading and the words are there or not, and take a moment
				// of their own to come and go)
				read: by ? +(read > 0.15) : read,
				/** how far the scroll has told its story, where it does */
				tell: long ? unit((p - Math.max(s, 0) - (k ? READ : 0)) / long) : undefined,
				// On the frame the words wait for the frame to be whole and leave before the next one
				// rises. On an upright phone they are part of what rises, so the slate is never empty.
				words: upright ? 1 : by ? +(words > 0.5 && p < next - 0.02) : words,
				clear: wipe === 1 && covered === 0,
				seen: inFilm && wipe > 0 && covered < 1,
				near: inFilm && p > s - 1 && (k === last || p < next + WIPE + 0.3),
				zoom: 1 + 0.035 * unit((p - Math.max(s, 0)) / ((long ? next - Math.max(s, 0) : STEP) + WIPE))
			};
		})
	);

	// Where the reader stands: a frame of the film, or so far past its end. It is kept for the moment
	// the preference for motion changes the film's shape under them.
	let place: { frame: number } | { past: number } = { frame: 0 };
	const locate = () => {
		if (!track || !stage) return;
		const into = scrollY - track.offsetTop;
		const middle = into + innerHeight / 2;
		if (middle >= track.offsetHeight) place = { past: into - track.offsetHeight };
		else if (calm) place = { frame: Math.max(0, Math.floor(middle / (track.offsetHeight / frames.length))) };
		else {
			// The last frame that has risen past the middle of its wipe.
			let k = last;
			while (k > 0 && p < startOf(k) + WIPE / 2) k--;
			place = { frame: k };
		}
	};
	const returnTo = (was: typeof place) => {
		if (!track || !stage) return;
		const into =
			'past' in was
				? track.offsetHeight + was.past
				: calm
					? was.frame * (track.offsetHeight / frames.length)
					: was.frame === 0
						? 0
						: landOf(was.frame) * stage.offsetHeight;
		scrollTo({ top: track.offsetTop + into, behavior: 'instant' });
	};

	onMount(() => {
		const still = matchMedia('(prefers-reduced-motion: reduce)');
		calm = still.matches;
		const onCalm = async () => {
			const was = place;
			calm = still.matches;
			await tick();
			returnTo(was);
			long = 0;
			set();
		};
		still.addEventListener('change', onCalm);
		const phone = matchMedia('(max-width: 900px) and (orientation: portrait)');
		upright = phone.matches;
		const onPhone = () => (upright = phone.matches);
		phone.addEventListener('change', onPhone);
		let raf = 0;
		/** How wide the page is laid out (not `innerWidth`: Safari's gets smaller while a reader zooms in with two fingers). */
		const wideNow = () => document.documentElement.clientWidth;
		// The film when last measured: how wide the page was; px of scrolling the film takes and how much of that is done
		// (0–1); how much of its last frame has then gone up (0–1); and, once it is all gone, how far past it the page stands
		// and the line the reader is at there.
		let wide = wideNow();
		let long = 0;
		let done = 0;
		let gone = 0;
		let past = 0;
		const line = track && readingLine(track);
		const set = () => {
			raf = 0;
			if (!track || !stage) return;
			const all = track.offsetHeight;
			const now = calm ? all : LEN * stage.offsetHeight;
			let top = track.getBoundingClientRect().top;
			// In a window of another shape (a phone folded, opened or turned, a side of the window dragged) the film takes more
			// scrolling or less and the words below it break anew: the reader stays where they were in it, or at the line they
			// were at below it, and not half-way into another frame.
			const longer = Math.abs(now - long) > 0.5;
			if (long && now && top < 0 && still.matches === calm && (longer || wideNow() !== wide)) {
				if (!line?.back() && longer) scrollBy({ top: top + done * now + gone * (all - now) + past, behavior: 'instant' });
				top = track.getBoundingClientRect().top;
			}
			wide = wideNow();
			long = now;
			done = unit(-top / Math.max(now, 1));
			gone = calm ? (-top >= all ? 1 : 0) : unit((-top - now) / Math.max(all - now, 1));
			past = Math.max(0, -top - all);
			if (gone < 1) line?.drop();
			else line?.keep();
			p = Math.min(LEN, Math.max(0, -top / Math.max(stage.offsetHeight, 1)));
			// Not while the page already has the new shape and the film does not know it yet.
			if (still.matches === calm) locate();
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(set);
		};
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		query = location.search;
		set();
		// (the film is as long as the script says from here on: the head's own line has done its part)
		void tick().then(() => {
			document.getElementById(LONG)?.remove();
			set();
		});
		// Another script asked for on the same page: the reader stays in the frame they are in.
		const other = $effect.root(() => {
			$effect(() => {
				const now = site.search;
				untrack(() => {
					if (now !== location.search || now === query) return;
					const [was, had] = [place, script];
					query = now;
					// (two scripts may be as long and have their frames begin in other places)
					if (script.at.every((at, k) => at === had.at[k]) && script.len === had.len) return;
					void tick().then(() => {
						returnTo(was);
						long = 0;
						set();
					});
				});
			});
		});
		const io = new IntersectionObserver(([e]) => (inFilm = e.isIntersecting), { rootMargin: '40% 0px 40% 0px' });
		if (track) io.observe(track);
		return () => {
			other();
			still.removeEventListener('change', onCalm);
			phone.removeEventListener('change', onPhone);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
			io.disconnect();
			if (raf) cancelAnimationFrame(raf);
		};
	});

	/** Keyboard focus on a frame that is not on screen brings the film to it. */
	const bring = (k: number) => {
		if (calm || !track || !stage || at[k].clear) return;
		scrollTo({ top: track.offsetTop + landOf(k) * stage.offsetHeight, behavior: 'instant' });
	};

	// Below the film.
	const papers = works.filter((w) => w.type === 'journal').slice(0, 4);
	const latest = news.slice(0, 5);
	const tools = repos.filter((r) => r.docs);
</script>

<svelte:head>
	<title>{t.siteTitle[lang]}</title>
	{@html EARLY_LONG}
</svelte:head>

<section class="film {FILM}" class:by data-film bind:this={track} style:--len={LEN + 1}>
	<div class="stage" bind:this={stage}>
		{#each frames as f, k (f.id)}
			{@const a = at[k]}
			{@const r = readings[k]}
			<!-- how this frame's panel stands: the way, except in an opening that draws its own small panel -->
			{@const stand = standOf(way, k === 0 && keepsOwn(version, r))}
			{@const off = isOff(stand)}
			<!-- On the frame the next one wipes up over it. On an upright phone, where words stand under
			     the frame, the next frame and its words rise as one sheet, so no line of words is cut. -->
			<article
				class="scene"
				class:first={k === 0}
				class:told={!!r}
				class:high={k > 0 && highFor(f.id)}
				class:alone={k > 0 && aloneFor(f.id)}
				class:banded={stand === 'c' && !!r?.rows.length}
				style:clip-path={!upright && k && a.wipe < 1 ? `inset(${((1 - a.wipe) * 100).toFixed(2)}% 0 0 0)` : undefined}
				style:translate={upright && k && a.wipe < 1 ? `0 ${((1 - a.wipe) * 100).toFixed(2)}%` : undefined}
			>
				<div class="pic" style:scale={a.zoom.toFixed(4)}>
					<FilmScene
						scene={f.id}
						read={a.read}
						tell={a.tell}
						live={a.seen}
						near={a.near}
						eager={k === 0}
						alt={altOf(f.id, site.search)[lang]}
						stillAlt={altOf(f.id, site.search, true)[lang]}
						photoAlt={photoAltOf(f.id, site.search)?.[lang]}
						bare
						driven={!calm}
						bind:reading={readings[k]}
					/>
				</div>
				<div class="shade" style:opacity={shadeFor(f.id)}></div>
				{#if k === 0 && stand === 'c' && r && r.rows.length && !upright}
					<!-- ?panel=c: the opening keeps the point its zoom grows from (its scenes place their marks
					     by it), so a slate that does not fade with the panel lies over the picture's foot -->
					<div class="slate"></div>
				{/if}
				{#if r?.chart.kind === 'year'}
					<!-- ?prob=a: its hill stands in the frame's own sky (under the words where the frame stands over them) -->
					<Year stage={r.chart.stage} zoom={a.zoom} fade={a.words} moves={calm} {upright} />
				{/if}
				<div
					class="wrap low"
					class:stand={r?.chart.kind === 'profile' || r?.chart.kind === 'wall'}
					class:hang={r?.chart.kind === 'skins' || ((way === 'a' || way === 'd' || way === 'h' || stand === 'g' || way === 'g') && r?.chart.kind === 'scale')}
				>
					<div class="words" style:opacity={a.words.toFixed(3)} style:pointer-events={a.words < 0.5 || !a.seen ? 'none' : undefined}>
						{#if f.topic}
							<h2 class="t-page" lang="en" {@attach underHead}><Held parts={nameParts(f.topic)} /></h2>
							<p class="about" {@attach underHead}><Held text={f.topic.about[lang]} loose /></p>
							<a
								class="go"
								href={site.to(`research/${f.topic.slug}/`)}
								aria-label="{say.openArea[lang]}: {f.topic.name}"
								onfocus={() => bring(k)}
								onclick={(e) => carry(e, e.currentTarget.closest('.scene')?.querySelector<HTMLElement>('.pic'))}
								{@attach underHead}>{say.openArea[lang]}</a
							>
						{:else}
							<h1 class="t-page" {@attach underHead}>{#if lang === 'ko'}<Held parts={openTitleKo} />{:else}{say.openTitle[lang]}{/if}</h1>
							<p class="about" {@attach underHead}>{say.about[lang]}</p>
						{/if}
					</div>
					{#if r?.chart.kind === 'year' && upright}<Year stage={r.chart.stage} moves={calm} ground />{/if}
					{#if r && r.rows.length && !(off && !upright)}
						<!-- (a folded panel's button, reached by the keyboard, brings its frame on as the link does) -->
						<!-- (a press on a folded panel not yet in sight, from a key with the focus left on it, brings its
						     frame on rather than opening it unseen) -->
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
						<div
							class="panel"
							style:opacity={a.words.toFixed(3)}
							style:pointer-events={way === 'e' && (a.words < 0.5 || !a.seen) ? 'none' : undefined}
							onfocusin={(e) => (e.target as HTMLElement).matches(':focus-visible') && bring(k)}
							onclickcapture={way === 'e'
								? (e) => {
										if (a.words < 0.5 || !a.seen) {
											e.stopPropagation();
											bring(k);
										}
									}
								: undefined}
						>
							<div {@attach way === 'e' ? thinned : underHead}><Readout reading={r} ink={inkFor(f.id)} fold={way === 'e'} short={isShort(stand)} /></div>
						</div>
					{:else if r && r.rows.length}
						<!-- the panel's room on the words' line is kept, so the words break as they did (a room, not a
						     panel: what looks the panel up by that name finds the one that stands) -->
						<div class="room" aria-hidden="true"></div>
					{/if}
				</div>
				<!-- ?panel=c: the panel on a band under the frame; i (and r, on a window not wide): in one line on the
				     picture's foot; b, f: on the frame, where it covers least -->
				{#if r && r.rows.length && off && !upright}
					{#if stand === 'c' || stand === 'i'}
						<!-- c, i: no panel stands at the frame's top right. What looks the page's panel up there by its
						     name (the opening's rings and notes, open-j4) finds this, an empty box past the frame's right
						     edge, and keeps clear of nothing on the frame, rather than of the panel a wide frame is
						     otherwise taken to have. Outside .panel, so what keeps clear of the strip finds the strip. -->
						<div class="readout nowhere" aria-hidden="true"></div>
					{/if}
					{#if stand === 'c'}
						<div class="panel band" style:opacity={a.words.toFixed(3)} {@attach holds}>
							<div class="wrap" {@attach underHead}><Readout reading={r} ink={inkFor(f.id)} strip /></div>
						</div>
					{:else if stand === 'i'}
						<div class="panel line" style:opacity={a.words.toFixed(3)} {@attach lies}>
							<div class="wrap" {@attach underHead}><Readout reading={r} ink={inkFor(f.id)} strip short /></div>
						</div>
					{:else}
						{#key `${way} ${f.id} ${k === 0 ? version : ''}`}
							<Placed scene={f.id} reading={r} ink={inkFor(f.id)} how={way === 'f' ? 'corner' : 'pointer'} high={k === 0 || highFor(f.id)} fade={a.words} />
						{/key}
					{/if}
				{/if}
			</article>
		{/each}
	</div>
</section>

<div class="paper" {@attach thinned}>
	<section class="wrap lab">
		<p class="say">{t.heroLead[lang]}</p>
		<p class="ways">
			<a class="link" href={site.to('research/')}>{say.startFrom[lang]}</a>
			<a class="link" href={site.to('people/')}>{say.seePeople[lang]}</a>
		</p>
	</section>

	<!-- The newest papers: their heading stands to the left of the rows, as the lab's line stands
	     over the page. No count and no chart of how many: the papers speak for themselves. -->
	<section class="wrap papers">
		<div class="sec-head side">
			<h2 class="t-sec">{t.recentPapers[lang]}</h2>
			<a class="link" href={site.to('publications/')}>{t.allPapers[lang]}</a>
		</div>
		<ul class="rows">
			{#each papers as w (w.title)}
				<WorkRow work={w} />
			{/each}
		</ul>
	</section>

	<div class="wrap two">
		<section>
			<div class="sec-head">
				<h2 class="t-sec">{t.latestNews[lang]}</h2>
				<a class="link" href={site.to('news/')}>{t.allNews[lang]}</a>
			</div>
			<ul class="rows">
				{#each latest as n (n.date + n.title)}
					<li class="item">
						<p class="when">{day(n.date, lang, n.until)}</p>
						<p class="title" lang="en"><Held text={n.title} /></p>
					</li>
				{/each}
			</ul>
		</section>
		<section>
			<div class="sec-head">
				<h2 class="t-sec">{t.openSource[lang]}</h2>
				<a class="link" href={site.to('software/')}>{t.allSoftware[lang]}</a>
			</div>
			<ul class="rows" lang="en">
				{#each tools as r (r.name)}
					<li class="tool">
						<a href={r.docs ?? repoUrl(r.name)} rel="external">
							<strong>{r.name}</strong>
							<span>{r.about}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	</div>
</div>

<section class="end last" data-film="slate">
	<div class="wrap">
		<div class="end-head" {@attach thinned}>
			<h2 class="t-sec">{t.areas[lang]}</h2>
			<p>{say.areasLead[lang]}</p>
		</div>
		<Doors items={topics} />
	</div>
</section>

<style>
	.film {
		position: relative;
		height: calc(var(--len) * 100svh);
		background: var(--film);
	}
	/* ?by=scroll: a frame's words, its panel and what stands with them come and go in a moment, wherever the page stops. */
	.by .words,
	.by .panel,
	.by :global(.placed),
	.by :global(.year) {
		transition: opacity 0.26s var(--ease);
	}
	.by :global(.placed .lead path) {
		transition: stroke-dashoffset 0.4s var(--ease);
	}
	.by :global(.placed .lead .end) {
		transition: opacity 0.2s 0.2s var(--ease);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.scene {
		position: absolute;
		inset: 0;
		background: var(--film);
		color: #fff;
	}
	.pic {
		position: absolute;
		inset: 0;
		transform-origin: 50% 62%;
	}
	/* The film's own grading: the frame darkens toward its foot, where the words stand, and a
	   little at its head. */
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to top, rgb(11 15 19 / 0.86), rgb(11 15 19 / 0.56) 24%, rgb(11 15 19 / 0) 56%),
			linear-gradient(to bottom, rgb(11 15 19 / 0.66), rgb(11 15 19 / 0.52) 9%, rgb(11 15 19 / 0) 25%);
	}
	.low {
		position: absolute;
		left: 0;
		right: 0;
		bottom: clamp(28px, 6.2vh, 60px);
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 40px;
	}
	.words {
		display: grid;
		gap: 12px;
		max-width: 640px;
	}
	/* The opening's words stand in its sky; the roof below them is left clear. */
	.first .low {
		bottom: auto;
		top: clamp(100px, 15.5vh, 176px);
	}
	/* A standing section (and the section through the wall, drawn as tall) makes the panel taller than the
	   words: both hang from the top, so the words keep to the sky and do not slide down onto the roof. */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		/* The title stands at one height whatever the panel beside it holds. */
		.first .words {
			align-self: flex-start;
		}
		.first .low.stand {
			align-items: flex-start;
		}
		/* ?panel= (panel.svelte.ts): the seven-point scale (the office, ?open=j…) is also taller than the words.
		   Where it stays open on their line (a, d), both hang from the top as well, so the words keep to the
		   sky and do not sink with it onto the bright windows. */
		.first .low.hang {
			align-items: flex-start;
		}
		/* The opening's words stand on the picture wherever its brightest part lies: the office's windows
		   (?open=j…), the low sky of a phone on its side. A soft shade pooled behind them (no edge to it) and
		   a shadow under each letter and line, as a's panel has, keep them read there. */
		:global(:root[data-e2-panel]) .first .words {
			position: relative;
			isolation: isolate;
		}
		:global(:root[data-e2-panel]) .first .words::before {
			content: '';
			position: absolute;
			z-index: -1;
			inset: -56px -88px -52px -64px;
			pointer-events: none;
			background: radial-gradient(closest-side, rgb(11 15 19 / 0.45), rgb(11 15 19 / 0.3) 60%, rgb(11 15 19 / 0));
		}
		:global(:root[data-e2-panel]) .first .words :is(.t-page, .about) {
			text-shadow:
				0 1px 2px rgb(0 0 0 / 0.45),
				0 0 16px rgb(8 11 14 / 0.6),
				0 0 40px rgb(8 11 14 / 0.4);
		}
		/* (r: the pool half as dark and half again as wide, so it does not show as a cloud in a clear sky) */
		:global(:root[data-e2-panel='r']) .first .words::before {
			inset: -96px -150px -92px -120px;
			background: radial-gradient(closest-side, rgb(11 15 19 / 0.28), rgb(11 15 19 / 0.2) 45%, rgb(11 15 19 / 0.07) 76%, rgb(11 15 19 / 0));
		}
		/* (an opening that keeps its own small panel stands under r as it was made, its words too) */
		:global(:root[data-e2-panel='r'][data-e2-open='own']) .first .words::before {
			content: none;
		}
		:global(:root[data-e2-panel='r'][data-e2-open='own']) .first .words :is(.t-page, .about) {
			text-shadow: none;
		}
	}
	.first .words {
		gap: 16px;
		max-width: 760px;
	}
	.first .about {
		max-width: 37em;
		color: rgb(255 255 255 / 0.95);
	}
	.first .shade {
		background:
			linear-gradient(to bottom, rgb(11 15 19 / 0.68), rgb(11 15 19 / 0.5) 28%, rgb(11 15 19 / 0) 60%),
			linear-gradient(to top, rgb(11 15 19 / 0.4), rgb(11 15 19 / 0) 22%);
	}
	.words .t-page {
		font-size: clamp(34px, 4vw, 54px);
	}
	.about {
		font-size: clamp(17px, 1.4vw, 19.5px);
		line-height: 1.45;
		color: rgb(255 255 255 / 0.86);
		max-width: 31em;
		text-wrap: pretty;
	}
	.go {
		justify-self: start;
		margin-top: 6px;
		padding: 4px 0;
		font-size: 16px;
		font-weight: 480;
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.26em;
		text-decoration-color: rgb(255 255 255 / 0.5);
		transition: text-decoration-color 0.18s var(--ease);
	}
	.go:hover,
	.go:focus-visible {
		text-decoration-color: #fff;
	}
	.panel,
	.room {
		flex: none;
	}
	.room {
		width: 320px;
	}

	.paper {
		padding: clamp(84px, 10vw, 148px) 0 clamp(96px, 10vw, 150px);
	}
	.lab {
		display: grid;
		gap: 28px;
	}
	.say {
		font-size: clamp(25px, 3vw, 42px);
		line-height: 1.2;
		font-weight: 440;
		font-stretch: 92%;
		letter-spacing: -0.016em;
		max-width: 23em;
		text-wrap: balance;
	}
	.paper:lang(ko) .say {
		font-stretch: 100%;
		line-height: 1.36;
		letter-spacing: -0.022em;
		max-width: 21em;
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 32px;
		font-size: 17px;
	}
	.papers {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr);
		gap: 72px;
		margin-top: clamp(84px, 9vw, 132px);
		align-items: start;
	}
	/* The heading of the papers stands beside them: the title, and under it the way to all of them. */
	.sec-head.side {
		display: grid;
		justify-items: start;
		gap: 10px;
		padding-top: 14px;
		border-top: 1px solid var(--ink);
	}
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		gap: 72px;
		margin-top: clamp(84px, 9vw, 132px);
	}
	.item {
		display: grid;
		grid-template-columns: 11.5em minmax(0, 1fr);
		gap: 20px;
		padding: 15px 0 16px;
	}
	.when {
		font-size: 14.5px;
		line-height: 1.7;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.title {
		font-size: 17px;
		line-height: 1.4;
	}
	.tool a {
		display: grid;
		gap: 2px;
		padding: 15px 0 16px;
	}
	.tool strong {
		font-size: 17px;
		font-weight: 480;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in oklch, currentColor 26%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	.tool a:hover strong,
	.tool a:focus-visible strong {
		text-decoration-color: var(--accent);
	}
	.tool span {
		font-size: 14.5px;
		line-height: 1.45;
		color: var(--ink-2);
	}

	/* The last screen, back on the film's slate: the five doors (`.last` sizes it to the window). */
	.end {
		background: var(--film);
		color: #fff;
	}
	.end-head {
		flex: none;
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px 40px;
		flex-wrap: wrap;
		margin-bottom: 22px;
	}
	.end-head p {
		font-size: 16px;
		color: var(--on-film-2);
	}
	@media (max-width: 900px) {
		.end-head {
			margin-bottom: 16px;
		}
	}
	@media (max-width: 599px) {
		.end-head p {
			display: none;
		}
	}

	/* A phone held upright: the frame above, its words and reading on the slate below. */
	@media (max-width: 900px) and (orientation: portrait) {
		/* The words and reading take the height they need; in a short window the frame gives way. */
		.scene {
			display: flex;
			flex-direction: column;
		}
		.pic {
			position: relative;
			inset: auto;
			flex: 0 1 52svh;
			min-height: 0;
		}
		.shade,
		.first .shade {
			inset: 0 0 auto 0;
			height: 52svh;
			background: linear-gradient(to bottom, rgb(11 15 19 / 0.68), rgb(11 15 19 / 0.5) 12%, rgb(11 15 19 / 0) 32%);
		}
		/* (the opening says less than a research area does: its frame takes the height its words leave) */
		.first .pic {
			flex: 1 1 60svh;
		}
		.first .shade {
			height: 60svh;
		}
		.low,
		.first .low {
			position: relative;
			inset: auto;
			flex: none;
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: 16px;
			padding: 20px 0 16px;
		}
		.words {
			gap: 8px;
		}
		.words .t-page {
			font-size: clamp(27px, 7.6vw, 34px);
		}
		.about {
			font-size: 16px;
		}
		.go {
			margin-top: 2px;
		}
	}
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 720px) {
		.panel :global(svg) {
			display: none;
		}
		.panel :global(dl) {
			margin-top: 0;
		}
	}
	/* A standing section is some 55-70 px taller than the other charts (it grows with the width), and the frame
	   gives that height up: in a window under 840 px, or one wide for its height (the frame is then cropped at the
	   top as well), it would push the tower's top in under the header, so there it gives way sooner. */
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 839px),
		(max-width: 900px) and (orientation: portrait) and (min-aspect-ratio: 47/100) {
		.stand .panel :global(svg) {
			display: none;
		}
		.stand .panel :global(dl) {
			margin-top: 0;
		}
	}
	@media (max-width: 900px) {
		.papers,
		.two {
			grid-template-columns: 1fr;
			gap: 56px;
		}
		.item {
			grid-template-columns: 1fr;
			gap: 2px;
		}
		.when {
			line-height: 1.5;
		}
	}
	/* A short, wide window (a phone on its side): the words stay over the frame, smaller. */
	@media (max-height: 520px) and (orientation: landscape) {
		.words .t-page {
			font-size: 30px;
		}
		.words {
			gap: 6px;
			max-width: 440px;
		}
		.about {
			font-size: 15.5px;
		}
		.panel :global(svg),
		.scene :global(.placed .readout svg) {
			display: none;
		}
		.panel :global(dl),
		.scene :global(.placed .readout dl) {
			margin-top: 0;
		}
	}

	/* The looks (?tone=): the shade stands only where words stand on the frame — a pool round the words
	   in their corner (the head line carries its own band, e2.css) — so the rest of the photograph keeps
	   its own blacks rather than a grey film over them. */
	:global(:root[data-e2-tone] .e2v3) .scene .shade {
		background:
			radial-gradient(ellipse 60% 64% at 0% 100%, rgb(11 15 19 / 0.82), rgb(11 15 19 / 0.52) 44%, rgb(11 15 19 / 0) 100%);
	}
	:global(:root[data-e2-tone] .e2v3) .scene.first .shade {
		background:
			radial-gradient(ellipse 70% 66% at 0% 0%, rgb(11 15 19 / 0.82), rgb(11 15 19 / 0.58) 50%, rgb(11 15 19 / 0) 100%);
	}
	@media (max-width: 900px) and (orientation: portrait) {
		:global(:root[data-e2-tone] .e2v3) .scene .shade,
		:global(:root[data-e2-tone] .e2v3) .scene.first .shade {
			background: none;
		}
	}

	/* An area whose words stand in its frame's sky (Scene.high): they hang under the head line as the opening's do, the
	   panel keeps the corner at the foot, and the shade goes with the words, so what the frame shows on the ground is
	   left clear. On a window held upright the words stand under the frame, as every area's do. */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		.scene.high .low {
			top: clamp(100px, 15.5vh, 176px);
			align-items: stretch;
			pointer-events: none;
		}
		.high .low > * {
			pointer-events: auto;
		}
		.high .words {
			align-self: flex-start;
		}
		.high .about {
			color: rgb(255 255 255 / 0.94);
		}
		.high .panel:not(.band, .line) {
			align-self: flex-end;
		}
		.scene.high .shade,
		:global(:root[data-e2-tone] .e2v3) .scene.high .shade {
			background:
				radial-gradient(ellipse 80% 58% at 6% 16%, rgb(11 15 19 / 0.52), rgb(11 15 19 / 0.45) 42%, rgb(11 15 19 / 0.18) 76%, rgb(11 15 19 / 0)),
				radial-gradient(ellipse 44% 46% at 100% 100%, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.52) 46%, rgb(11 15 19 / 0)),
				linear-gradient(to bottom, rgb(11 15 19 / 0.5), rgb(11 15 19 / 0.34) 12%, rgb(11 15 19 / 0) 44%);
		}
	}

	/* (how much of the shade it keeps, the scene's own number, film/scenes/renew-dusk.ts, from the first paint) */
	.scene.high .shade {
		opacity: 0.62 !important;
	}
	/* (a phone on its side: the words stay clear of what is written over the roof, which begins at six tenths of the
	   photograph; on the smallest the area's name is set smaller for it) */
	@media (max-height: 520px) and (orientation: landscape) {
		.high .words .t-page {
			font-size: min(30px, 4.4vw);
		}
		.high .about {
			max-width: calc(60vw - var(--gut) - 16px);
		}
	}

	/* (held upright and wide, it takes the height its words and its low panel leave) */
	@media (min-width: 600px) and (max-width: 900px) and (orientation: portrait) {
		.high .pic {
			flex-grow: 1;
		}
	}

	/* ?panel=c: the frame gives up a band at its foot to the panel, which lies along it on the film's slate. */
	.slate {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: var(--strip, 0px);
		background: var(--film);
	}
	.band {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: var(--strip);
		border-top: 1px solid rgb(255 255 255 / 0.1);
	}
	.band > .wrap {
		height: 100%;
	}
	/* c, i: the empty box a lookup of the panel by name finds, past the frame's right edge by more than the 12px
	   the opening keeps round a panel, so what it keeps clear of starts off the frame */
	.nowhere {
		position: absolute;
		top: 0;
		left: calc(100% + 48px);
		width: 0;
		height: 0;
		pointer-events: none;
	}
	/* ?panel=i: the panel lies in one line on the picture's foot, on a shade that fades up into it; a research
	   area's name, which stands at the foot as well, rises above it. */
	.line {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 40px 0 clamp(14px, 2.4vh, 24px);
		pointer-events: none;
		background: linear-gradient(to top, rgb(11 15 19 / 0.5), rgb(11 15 19 / 0.3) 55%, rgb(11 15 19 / 0));
	}
	.line > .wrap {
		pointer-events: auto;
	}
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root[data-e2-panel='i']) .scene:not(.first) .low {
			bottom: calc(var(--lying, 96px) - 8px);
		}
	}
	/* ?panel=r, on a window that is not wide: the same line. The words above it have the frame's width to
	   themselves (no room is kept for a panel beside them), the research areas' own shade already lies under
	   it, and the opening, whose foot is often its brightest part, takes a dark there and only there. */
	@media (max-width: 1199.98px) {
		:global(:root[data-e2-panel='r']) .room {
			display: none;
		}
		:global(:root[data-e2-panel='r']) .line {
			padding-top: 18px;
			background: none;
		}
		:global(:root[data-e2-panel='r']) .first .line {
			padding-top: 72px;
			background: linear-gradient(to top, rgb(11 15 19 / 0.78), rgb(11 15 19 / 0.6) 44%, rgb(11 15 19 / 0.24) 74%, rgb(11 15 19 / 0));
		}
	}
	@media (max-width: 1199.98px) and (min-width: 900.02px), (max-width: 1199.98px) and (orientation: landscape) {
		/* (until the line's own height is read: its shade, its hairline and a chart, and the space under it) */
		:global(:root[data-e2-panel='r']) .scene:not(.first) .low {
			bottom: calc(var(--lying, calc(51px + clamp(14px, 2.4vh, 24px))) + 10px);
		}
		/* (a line with no chart in it is as high as one with a chart, so the areas' names stand at one height) */
		:global(:root[data-e2-panel='r'] .scene:not(.first) .line .strip.short) {
			min-height: 33px;
		}
		/* the opening's words, on the frame's whole width, stand a little higher, clear of what rises into its sky */
		:global(:root[data-e2-panel='r']:not([data-e2-open='own'])) .first .low {
			top: clamp(100px, 11.6vh, 140px);
		}
		/* (and run wider, so their last line ends short of the roof's corner under it) */
		:global(:root[data-e2-panel='r']:not([data-e2-open='own'])) .first .about {
			max-width: 43em;
		}
	}
	/* r on a tablet or an unfolded phone held upright: its panel says less, so the frame takes what that leaves.
	   (On a narrow phone it does not: a taller frame there shows less of the photograph's width, and cuts the
	   person at the desk.) */
	@media (min-width: 600px) and (max-width: 900px) and (orientation: portrait) {
		:global(:root[data-e2-panel='r']) .pic {
			flex-grow: 1;
		}
	}
	/* An opening asked for by name may have a panel, known once it runs. On a phone, where the panel takes a third
	   of the height, its frame keeps the height it starts from until then, rather than grow and give most of it back. */
	@media (max-width: 599px) and (orientation: portrait) {
		:global(:root[data-e2-open]:not([data-e2-open='tower'])) .scene.first:not(.told) .pic {
			flex-grow: 0;
		}
	}
	/* The tower's panel (?open=g10) is as high in both seasons and both languages, so its room is kept from the first
	   paint, and neither the frame nor the words move when it comes: under the words on a window held upright (its chart,
	   --plot high, and what stands over and under it), beside them on every other. */
	:global(:root[data-e2-open='tower']) .scene.first:not(.told) .low::after {
		content: '';
		flex: none;
		width: 320px;
	}
	:global(:root[data-e2-open='tower'][data-e2-panel='a']) .scene.first:not(.told) .low::after {
		width: 300px;
	}
	:global(:root[data-e2-open='tower'][data-e2-panel='r']) .scene.first:not(.told) .low::after {
		width: 268px;
	}
	:global(:root[data-e2-open='tower']:is([data-e2-panel='g'], [data-e2-panel='h'])) .scene.first:not(.told) .low::after {
		width: 240px;
	}
	/* On a window that lies on its side and is not wide the tower starts near the middle of the frame: the words keep to
	   the sky beside it. (r, whose panel leaves them the frame's width, has its own rules above.) */
	@media (max-width: 1199.98px) and (min-height: 521px) and (orientation: landscape) {
		:global(:root[data-e2-open='tower']:not([data-e2-panel='r'])) .first .words {
			max-width: calc(50vw - 32px);
		}
	}
	/* The tower's panel lies on the open sky, where a pool of shade as small as the panel shows as a cloud: wider here, and
	   so even that it has no middle. */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root[data-e2-open='tower']:is([data-e2-panel='g'], [data-e2-panel='r'])) .first .panel :global(.readout::before) {
			inset: -150px -210px -150px;
			background: radial-gradient(closest-side, rgb(11 15 19 / 0.36), rgb(11 15 19 / 0.335) 30%, rgb(11 15 19 / 0.24) 52%, rgb(11 15 19 / 0.11) 74%, rgb(11 15 19 / 0.03) 90%, rgb(11 15 19 / 0));
		}
	}
	/* (r: they have the frame's width, so the tower stands a little lower instead, its corner clear of their last line; the
	   photograph's own first colours stand over its top edge until the canvas draws the sky on: FilmScene's --fall. The
	   nearer to square a window is, the larger the tower in it, and the more lines of them on a small one: lower still.) */
	@media (max-width: 1199.98px) and (min-height: 521px) and (orientation: landscape), (min-width: 1200px) and (max-aspect-ratio: 31/20) and (orientation: landscape) {
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .scene.first .pic :global(.frame) {
			--fall: 32px;
		}
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .scene.first .pic :global(.frame > img) {
			translate: 0 var(--fall);
			-webkit-mask-image: linear-gradient(transparent, #000 64px);
			mask-image: linear-gradient(transparent, #000 64px);
		}
	}
	@media (min-width: 1200px) and (max-aspect-ratio: 31/20) and (orientation: landscape) {
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .scene.first .pic :global(.frame) {
			--fall: 48px;
		}
	}
	@media (max-width: 749.98px) and (min-height: 521px) and (orientation: landscape) {
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .scene.first .pic :global(.frame) {
			--fall: 120px;
		}
	}
	/* (r, on a window low or wide enough that the roof's corner still reaches their last line: they keep to the sky beside
	   the tower after all, where there is room for more of them under one another. On a small window nearer square the
	   tower's shoulder would meet them there, and they run on over it.) */
	@media (min-height: 521px) and (max-height: 720px) and (min-width: 750px) and (max-width: 1199.98px) and (orientation: landscape), (min-width: 1120px) and (max-width: 1199.98px) and (min-height: 521px) and (orientation: landscape) {
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .first .words {
			max-width: calc(50vw - 32px);
		}
	}
	/* (lower still, the end of its last line would touch the roof's corner: three lines rather than two) */
	@media (min-width: 1120px) and (max-width: 1199.98px) and (min-height: 521px) and (max-height: 579.98px) {
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .first .words {
			max-width: calc(50vw - 56px);
		}
	}
	/* (the same on a wide window as low as that, or nearer square) */
	@media (min-width: 1200px) and (min-height: 521px) and (max-height: 720px), (min-width: 1200px) and (max-aspect-ratio: 31/20) and (orientation: landscape) {
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .first .words {
			max-width: min(760px, calc(50vw - var(--gut)));
		}
	}
	/* (no room beside the words where the panel lies under them or in a band: .room's own rules) */
	@media (max-width: 1199.98px) and (min-width: 900.02px), (max-width: 1199.98px) and (orientation: landscape) {
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .scene.first:not(.told) .low::after {
			content: none;
		}
	}
	@media (max-width: 900px) and (orientation: landscape), (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-open='tower']:is([data-e2-panel='c'], [data-e2-panel='i'])) .scene.first:not(.told) .low::after {
			content: none;
		}
	}
	@media (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-open='tower']) .scene.first {
			--plot: 52px;
			/* (?panel=c: what its band holds, until it is measured) */
			--need: 88px;
		}
	}
	@media (max-width: 900px) and (orientation: portrait) {
		:global(:root[data-e2-open='tower']) .scene.first {
			--plot: 74px;
			--rest: 76px;
		}
		:global(:root[data-e2-open='tower']:is([data-e2-panel='g'], [data-e2-panel='h'], [data-e2-panel='i'], [data-e2-panel='r'])) .scene.first {
			--rest: 70px;
		}
		:global(:root[data-e2-open='tower'][data-e2-panel='a']) .scene.first {
			--rest: 64px;
		}
		:global(:root[data-e2-open='tower'][data-e2-panel='r']) .scene.first {
			--rest: 56px;
		}
		:global(:root[data-e2-open='tower']) .scene.first:not(.told) .low::after {
			content: '';
			width: auto;
			height: calc(var(--rest) + var(--plot));
		}
		:global(:root[data-e2-open='tower'][data-e2-panel='e']) .scene.first:not(.told) .low::after {
			height: 67px;
		}
	}
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 720px) {
		:global(:root[data-e2-open='tower']) .scene.first {
			--plot: 56px;
		}
	}
	/* (how much of the shade its picture keeps — the scene's own number, film/scenes/open-g10.ts — from the first paint) */
	:global(:root[data-e2-open='tower']) .scene.first .shade {
		opacity: 0.82 !important;
	}
	/* on a phone on its side the line stands lower on the picture, where its foot is often bright */
	@media (max-height: 520px) and (orientation: landscape) {
		.line {
			padding: 28px 0 10px;
			background: linear-gradient(to top, rgb(11 15 19 / 0.62), rgb(11 15 19 / 0.4) 55%, rgb(11 15 19 / 0));
		}
	}
	@media (max-width: 1199.98px) and (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-panel='r']) .scene:not(.first) .low {
			bottom: calc(var(--lying, 61px) + 10px);
		}
	}
	/* (the tower, ?open=g10, starts at the middle of the frame: the words keep to the sky beside it, unless that would
	   break them down onto the line at the frame's foot) */
	@media (min-width: 640px) and (max-width: 1199.98px) and (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-panel='r'][data-e2-open='tower']) .first .words {
			max-width: calc(50vw - 32px);
		}
	}

	/* Only a frame with a reading gives up the band. The research frames always have one, and give it up
	   from the first paint, as the tower's opening does (?open=g10); the opening has one in some of its other
	   versions only, known once the page runs. (A research frame that is told on its picture alone, ?prob=a, gives up
	   nothing.) */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root[data-e2-panel='c']) .scene:not(.first, .alone),
		:global(:root[data-e2-panel='c'][data-e2-open='tower']) .scene.first,
		.scene.first.banded {
			--strip: max(clamp(104px, 13.5vh, 124px), var(--need, 0px));
		}
		:global(:root[data-e2-panel='c']) .scene:not(.first, .alone) :is(.pic, .shade),
		:global(:root[data-e2-panel='c'][data-e2-open='tower']) .scene.first :is(.pic, .shade),
		.scene.first.banded :is(.pic, .shade) {
			bottom: var(--strip);
		}
		/* the slow zoom grows from the picture's foot, so it never reaches down into the band */
		:global(:root[data-e2-panel='c']) .scene:not(.first, .alone) .pic {
			transform-origin: 50% 100%;
		}
		:global(:root[data-e2-panel='c']) .scene:not(.first, .alone) .low {
			bottom: calc(var(--strip) + clamp(28px, 6.2vh, 60px));
		}
	}
	/* On a phone on its side the chart is put away and the band is as tall as what it holds, no less than 72 px. */
	@media (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-panel='c']) .scene:not(.first, .alone),
		:global(:root[data-e2-panel='c'][data-e2-open='tower']) .scene.first,
		.scene.first.banded {
			--strip: max(72px, var(--need, 0px));
		}
	}
	/* Where the window is narrow or short, the band can grow tall, so the words take the width the panel
	   left rather than run long down a narrow column into it. */
	@media (max-width: 900px), (max-height: 520px) and (orientation: landscape) {
		:global(:root:is([data-e2-panel='c'], [data-e2-panel='i'])) .room {
			display: none;
		}
	}

	/* With motion reduced the film is not pinned: its frames follow one another down the page, each
	   with its reading already laid on. */
	@media (prefers-reduced-motion: reduce) {
		.film {
			height: auto;
		}
		.stage {
			position: static;
			height: auto;
			/* (sideways nothing leaves the window: the shade behind the opening's words reaches past them) */
			overflow: clip visible;
		}
		.scene {
			position: relative;
			inset: auto;
			height: 100svh;
			clip-path: none !important;
		}
		.words,
		.panel {
			opacity: 1 !important;
			pointer-events: auto !important;
		}
		/* (the line's shade reaches up under the words' foot: only its words take the pointer) */
		.panel.line {
			pointer-events: none !important;
		}
		.pic {
			scale: 1 !important;
		}
	}
</style>
