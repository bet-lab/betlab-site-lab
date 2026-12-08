<script lang="ts">
	// Who the lab is: its own statement first (this page is also where the site says what the lab
	// is), then the group leader with education and teaching, then the members by group.
	import { getSite } from '../context.js';
	import { t } from '../copy.js';
	import { lab, leader, members } from '../facts.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">People</h1>
	<div class="statement" lang="en">
		{#each lab.statement as p (p)}
			<p>{p}</p>
		{/each}
	</div>
</section>

<section class="wrap leader">
	<h2 class="h-sec">{t.leaderHead[lang]}</h2>
	<div class="card">
		<div class="who" lang="en">
			<h3>{leader.name}</h3>
			<p>{leader.title}</p>
			<p>{leader.affiliation}</p>
			<p class="links">
				<a class="link" href="mailto:{leader.email}">{leader.email}</a>
				<a class="link" href={site.to('publications/')}>Publications</a>
			</p>
		</div>
		<div class="cols">
			<div>
				<h4>{t.education[lang]}</h4>
				<dl lang="en">
					{#each leader.education as [year, what] (year)}
						<div>
							<dt>{year}</dt>
							<dd>{what}</dd>
						</div>
					{/each}
				</dl>
			</div>
			<div>
				<h4>{t.teaching[lang]}</h4>
				<p class="sub">{t.undergraduate[lang]}</p>
				<ul lang="en">
					{#each leader.teaching.undergraduate as c (c)}
						<li>{c}</li>
					{/each}
				</ul>
				<p class="sub">{t.graduate[lang]}</p>
				<ul lang="en">
					{#each leader.teaching.graduate as c (c)}
						<li>{c}</li>
					{/each}
				</ul>
			</div>
		</div>
	</div>
</section>

{#each members as group (group.group)}
	<section class="wrap group">
		<h2 class="h-sec">{t.groups[group.group][lang]}</h2>
		<ul class="rows" lang="en">
			{#each group.people as m (m.name)}
				<li>
					<h3>{m.name}</h3>
					<p>{m.role}</p>
					<p class="interest">{m.interest ?? ''}</p>
				</li>
			{/each}
		</ul>
	</section>
{/each}

<style>
	.statement {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px 56px;
		margin-top: 36px;
		max-width: 1080px;
	}
	.statement p {
		font-size: clamp(18px, 1.5vw, 21px);
		line-height: 1.5;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.statement p:first-child {
		color: var(--ink);
	}
	.leader {
		margin-top: clamp(40px, 4.4vw, 64px);
	}
	.card {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.6fr);
		gap: 56px;
		margin-top: 28px;
		padding-top: 28px;
		border-top: 1px solid var(--ink);
	}
	.who h3 {
		font-size: 34px;
		font-weight: 560;
		letter-spacing: -0.024em;
		line-height: 1.1;
		margin-bottom: 12px;
	}
	.who p {
		color: var(--ink-2);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 20px;
		margin-top: 18px;
		font-size: 15.5px;
		font-weight: 520;
	}
	.links a {
		color: var(--ink);
	}
	.cols {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 48px;
	}
	h4 {
		margin: 0 0 14px;
		font-size: 20px;
		font-weight: 560;
		letter-spacing: -0.012em;
	}
	dl > div {
		display: grid;
		grid-template-columns: 56px minmax(0, 1fr);
		gap: 12px;
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
	dt {
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.sub {
		padding: 10px 0 6px;
		border-top: 1px solid var(--line);
		font-size: 14.5px;
		color: var(--ink-3);
	}
	.cols ul {
		padding-bottom: 14px;
	}
	.cols li {
		padding: 3px 0;
	}
	.group {
		margin-top: clamp(72px, 7.6vw, 112px);
	}
	.group .rows {
		margin-top: 28px;
	}
	.group li {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 0.8fr) minmax(0, 0.8fr);
		align-items: baseline;
		gap: 8px 56px;
		padding: 22px 0;
	}
	.group h3 {
		font-size: 22px;
		font-weight: 560;
		letter-spacing: -0.014em;
	}
	.group p {
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		.statement,
		.card,
		.cols,
		.group li {
			grid-template-columns: 1fr;
		}
		.card {
			gap: 36px;
		}
	}
</style>
