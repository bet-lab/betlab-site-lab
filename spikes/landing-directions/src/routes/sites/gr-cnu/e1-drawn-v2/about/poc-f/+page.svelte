<script lang="ts">
	// 사업단 소개 as a short film. Shots of the work fill the screen one after another, each held while its
	// lines pass over it: the old public building at dusk (what the programme is and aims at), the same wall
	// seen through a thermal camera (why it was set up), the hands fitting insulation and a new window (the
	// three ways it teaches), the studio at night (who teaches), the laser cutter (where it is taught). Cut in
	// between, sheets of the tracing paper and the dusk ground carry what is drawn: the old buildings' chart,
	// the person it raises, the faculty's index, the ribbon of what has been built up, the rooms as credits.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { ABOUT, PRIVATE } from '#lib/gr-cnu/e1-drawn-v2/about/facts.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Chapters from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/Chapters.svelte';
	import Faculty from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/Faculty.svelte';
	import Ribbon from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/Ribbon.svelte';
	import Scene from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/Scene.svelte';
	import Stats from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/Stats.svelte';
	import { CHAPTERS, CHAPTER_NAV, PLACE, WAY_LIST, bind } from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/copy.js';
	import { placeFigures } from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/figures.js';
	import { CLIPS } from '#lib/gr-cnu/e1-drawn-v2/poc/about-f/media.js';
	import '#lib/gr-cnu/e1-drawn-v2/poc/about-f/film.css';

	const P = PRIVATE;
	/** the chapters this checkout can show: the faculty and the ribbon need the plan's file */
	const chapters = CHAPTERS.filter((c) => P || (c.id !== 'f-faculty' && c.id !== 'f-record'));

	/** what goes with each of the three ways, from the plan, in the order the page names them */
	const withs = P
		? [
				{ head: WAY_LIST.education, items: P.strategies.education.openCourses, note: P.strategies.education.allFaculty },
				{ head: WAY_LIST.industry, items: P.strategies.industry.partners, note: P.strategies.industry.note },
				{ head: WAY_LIST.global, items: P.strategies.global.universities, note: P.strategies.global.cadence }
			]
		: [];
	const ways = ABOUT.strategies.items;
	const place = P ? placeFigures(P.facilities, PLACE) : null;
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT.lead} />
</svelte:head>

<div class="film">
	<div class="tabsband"><div class="body tabs"><PartTabs /></div></div>

	<!-- 1. the old public building at dusk: what the programme is, what it aims at -->
	<Scene clip={CLIPS.street} id="f-vision" labelledby="f-title" eager fade={false} band="short">
		<div class="beat open">
			<div class="sub">
				<h1 class="kicker" id="f-title">{ABOUT.title.d.join(' ')}</h1>
				<p class="label">{ABOUT.vision.head}</p>
				<p class="vision"><Lines lines={ABOUT.vision.title} /></p>
				<p class="lead">{bind(ABOUT.lead)}</p>
			</div>
		</div>
		<div class="beat hold" aria-hidden="true"></div>
	</Scene>

	<!-- 2. the same wall through a thermal camera: why -->
	<Scene clip={CLIPS.thermal} id="f-why" labelledby="f-why-h" strong>
		{#each ABOUT.why.lines as w, i (w.key)}
			<div class="beat">
				<div class="sub">
					{#if i === 0}<h2 class="shead" id="f-why-h">{ABOUT.why.head}</h2>{/if}
					<p class="key">{w.key}</p>
					<p class="say">{bind(w.line)}</p>
				</div>
			</div>
		{/each}
	</Scene>

	<!-- the cut: how old the region's homes are, and what follows -->
	<section class="paper" aria-labelledby={P ? 'f-stats-h' : undefined} aria-label={P ? undefined : ABOUT.why.head}>
		<div class="cut-in">
			{#if P}<Stats stats={P.stats} id="f-stats-h" />{/if}
			<p class="then"><Lines lines={ABOUT.why.then} /></p>
		</div>
	</section>

	<!-- the title card: the person it raises -->
	<section class="card-title" id="f-person" aria-labelledby="f-person-h">
		<h2 class="label" id="f-person-h">{ABOUT.vision.personHead}</h2>
		<p class="person">{bind(ABOUT.vision.person)}</p>
	</section>

	<!-- 3. the hands at work on a wall: the three ways it teaches -->
	<Scene clip={CLIPS.hands} id="f-ways" labelledby="f-ways-h" side="r" strong>
		{#each ways as w, i (w.key)}
			<div class="beat">
				<div class="sub">
					{#if i === 0}<h2 class="shead" id="f-ways-h">{ABOUT.strategies.head}</h2>{/if}
					<p class="step num"><b>{i + 1}</b> / {ways.length}</p>
					<p class="key">{w.key}</p>
					<h3 class="whead">{bind(w.head)}</h3>
					<p class="body-line">{bind(w.line)}</p>
					{#if withs[i]}
						<div class="with">
							<h4>{withs[i].head}</h4>
							<ul>
								{#each withs[i].items as it (it)}<li>{it}</li>{/each}
							</ul>
							<p>{bind(withs[i].note)}</p>
						</div>
					{/if}
				</div>
			</div>
		{/each}
	</Scene>

	<!-- 4. the studio at night, then the faculty -->
	{#if P}
		<Scene clip={CLIPS.studio} id="f-faculty" labelledby="f-faculty-h">
			<div class="beat">
				<div class="sub">
					<h2 class="key" id="f-faculty-h">{ABOUT.facultyHead}</h2>
					<p class="body-line">{bind(ABOUT.facultyLead)}</p>
				</div>
			</div>
		</Scene>
		<div class="navy">
			<div class="navy-in">
				<Faculty faculty={P.faculty} director={P.director} />
			</div>
		</div>

		<!-- the ribbon of what has been built up -->
		<section class="paper" id="f-record" aria-labelledby="f-record-h">
			<div class="record-head">
				<h2 id="f-record-h">{ABOUT.recordHead}</h2>
				<p>{bind(ABOUT.recordLead)}</p>
			</div>
			<Ribbon data={P} />
			<div class="record-foot"></div>
		</section>
	{/if}

	<!-- 5. the laser cutter: where it is taught -->
	<Scene clip={CLIPS.laser} id="f-place" labelledby="f-place-h" side="r" strong>
		<div class="beat">
			<div class="sub">
				<h2 class="key" id="f-place-h">{ABOUT.placeHead}</h2>
				<p class="body-line">{bind(ABOUT.placeLead)}</p>
			</div>
		</div>
		{#if place}
			{#if place.area}
				<div class="beat">
					<div class="sub">
						<div class="figs">
							<p class="fig"><b class="num">{place.area.n}<small>{place.area.unit}</small></b><span>{place.area.label}</span></p>
						</div>
						<p class="fig-words">{place.building}</p>
					</div>
				</div>
			{/if}
			{#if place.studio.length}
				<div class="beat">
					<div class="sub">
						<div class="figs">
							{#each place.studio as f (f.label)}
								<p class="fig"><b class="num">{f.n}<small>{f.unit}</small></b><span>{f.label}</span></p>
							{/each}
						</div>
						<p class="fig-words">{place.studioWords.join(' · ')}</p>
					</div>
				</div>
			{/if}
			{#if place.tools.length}
				<div class="beat">
					<div class="sub">
						<p class="label">{PLACE.tools}</p>
						<div class="figs tools">
							{#each place.tools as t (t.name)}
								<p class="fig"><b class="num">{t.n}<small>{t.unit}</small></b><span>{t.name}</span></p>
							{/each}
						</div>
						{#if P}<p class="fig-words">{P.facilities.shop}</p>{/if}
					</div>
				</div>
			{/if}
		{/if}
	</Scene>

	<!-- the credits: what the rooms hold -->
	{#if P}
		<div class="navy">
			<div class="navy-in credits">
				<div>
					<h3>{PLACE.software}</h3>
					<dl class="roll">
						{#each P.facilities.software as s (s.name)}
							<dt>{s.use}</dt>
							<dd>{s.name}</dd>
						{/each}
					</dl>
				</div>
				<div>
					<h3>{PLACE.rooms}</h3>
					<ul class="rows">
						{#each P.facilities.rooms as r (r)}<li>{r}</li>{/each}
					</ul>
				</div>
				<div>
					<h3>{PLACE.library}</h3>
					<p class="single">{bind(P.facilities.library)}</p>
				</div>
			</div>
		</div>
	{/if}

	<Chapters {chapters} label={CHAPTER_NAV} />
</div>
