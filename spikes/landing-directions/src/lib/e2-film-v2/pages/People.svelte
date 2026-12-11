<script lang="ts">
	// Who the lab is: its own statement first (this page is also where the site says what the lab
	// is), then the group leader with education and teaching, then the members by group.
	import Held from '../Held.svelte';
	import { thinned } from '../motion.js';
	import { t } from '#lib/site/copy.js';
	import { lab, leader, members } from '#lib/site/facts.js';
	import { getSite } from '../context.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<div class="page" {@attach thinned}>
	<header class="wrap page-head">
		<h1 class="t-page" lang="en">People</h1>
		<div class="statement" lang="en">
			{#each lab.statement as p (p)}
				<p>{p}</p>
			{/each}
		</div>
	</header>

	<section class="wrap leader">
		<h2 class="t-sec">{t.leaderHead[lang]}</h2>
		<div class="who" lang="en">
			<h3 class="name">{leader.name}</h3>
			<p>{leader.title}</p>
			<p class="quiet">{leader.affiliation}</p>
			<p class="links">
				<a class="link" href="mailto:{leader.email}">{leader.email}</a>
				<a class="link" href={site.to('publications/')}>Publications</a>
			</p>
		</div>
		<div class="record">
			<div>
				<h4>{t.education[lang]}</h4>
				<dl class="rows" lang="en">
					{#each leader.education as [year, what] (year)}
						<div>
							<dt class="num">{year}</dt>
							<dd>{what}</dd>
						</div>
					{/each}
				</dl>
			</div>
			<div>
				<h4>{t.teaching[lang]}</h4>
				<div class="courses">
					<div>
						<p class="sub">{t.undergraduate[lang]}</p>
						<ul lang="en">
							{#each leader.teaching.undergraduate as c (c)}
								<li><Held text={c} /></li>
							{/each}
						</ul>
					</div>
					<div>
						<p class="sub">{t.graduate[lang]}</p>
						<ul lang="en">
							{#each leader.teaching.graduate as c (c)}
								<li><Held text={c} /></li>
							{/each}
						</ul>
					</div>
				</div>
			</div>
		</div>
	</section>

	{#each members as group (group.group)}
		<section class="wrap sec">
			<div class="sec-head">
				<h2 class="t-sec">{t.groups[group.group][lang]}</h2>
			</div>
			<ul class="rows members" lang="en">
				{#each group.people as m (m.name)}
					<li>
						<h3 class="t-item">{m.name}</h3>
						<p>{m.role}</p>
						<p class="quiet"><Held text={m.interest ?? ''} /></p>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.statement {
		display: grid;
		gap: 0.7em;
		font-size: clamp(19px, 1.7vw, 23px);
		line-height: 1.45;
		max-width: 37em;
		text-wrap: pretty;
	}
	.leader {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 22px 56px;
		padding-top: 28px;
		border-top: 1px solid var(--ink);
	}
	.leader > h2 {
		grid-column: 1 / -1;
		margin-bottom: 14px;
	}
	.name {
		font-size: clamp(26px, 2.6vw, 34px);
		line-height: 1.12;
		font-weight: 470;
		font-stretch: 90%;
		letter-spacing: -0.012em;
		margin-bottom: 8px;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		margin-top: 16px;
		font-size: 15.5px;
	}
	.record {
		display: grid;
		gap: 40px;
	}
	h4 {
		margin: 0 0 10px;
		font-size: 15px;
		font-weight: 480;
		color: var(--ink-2);
	}
	dl div {
		display: grid;
		grid-template-columns: 5em minmax(0, 1fr);
		gap: 16px;
		padding: 11px 0 12px;
	}
	dt {
		color: var(--ink-2);
		padding-top: 2px;
	}
	.courses {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 32px;
		padding-top: 14px;
		border-top: 1px solid var(--line);
	}
	.sub {
		font-size: 14.5px;
		color: var(--ink-2);
		margin-bottom: 6px;
	}
	.courses li {
		padding: 3px 0;
		font-size: 16px;
		line-height: 1.45;
	}
	.members li {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 4fr) minmax(0, 4fr);
		gap: 6px 56px;
		align-items: baseline;
		padding: 18px 0 19px;
	}
	.members p {
		font-size: 16px;
	}
	@media (max-width: 900px) {
		.leader,
		.courses,
		.members li {
			grid-template-columns: 1fr;
		}
		.courses {
			gap: 22px;
		}
	}
</style>
