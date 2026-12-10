<script lang="ts">
	// Who the lab is, in type alone: its own statement first (this page is also where the site says
	// what the lab is), then the group leader with education and teaching, then the members.
	import { t } from '#lib/site/copy.js';
	import { lab, leader, members } from '#lib/site/facts.js';
	import { getSite } from '../context.js';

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

<section class="wrap part leader">
	<h2 class="label">{t.leaderHead[lang]}</h2>
	<div>
		<div class="who" lang="en">
			<h3>{leader.name}</h3>
			<p>{leader.title}</p>
			<p class="at">{leader.affiliation}</p>
			<p class="links">
				<a class="link" href="mailto:{leader.email}">{leader.email}</a>
				<a class="link" href={site.to('publications/')}>Publications</a>
			</p>
		</div>
		<div class="cols">
			<div>
				<h4>{t.education[lang]}</h4>
				<dl class="rows" lang="en">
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
				<ul class="rows" lang="en">
					{#each leader.teaching.undergraduate as c (c)}
						<li>{c}</li>
					{/each}
				</ul>
				<p class="sub">{t.graduate[lang]}</p>
				<ul class="rows" lang="en">
					{#each leader.teaching.graduate as c (c)}
						<li>{c}</li>
					{/each}
				</ul>
			</div>
		</div>
	</div>
</section>

{#each members as group (group.group)}
	<section class="wrap part">
		<h2 class="label">{t.groups[group.group][lang]}</h2>
		<ul class="rows names" lang="en">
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
		gap: 18px;
		max-width: 62ch;
		margin-top: 30px;
		font-size: clamp(19px, 1.65vw, 23px);
		line-height: 1.52;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.statement p:first-child {
		color: var(--ink);
	}
	.part {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr);
		gap: 18px 24px;
		padding-top: 28px;
		margin-top: clamp(48px, 6vw, 88px);
		border-top: 1px dotted var(--rule);
	}
	.part > .label {
		padding-top: 8px;
	}
	.who h3 {
		font-family: var(--display);
		font-size: clamp(34px, 4vw, 56px);
		line-height: 1.02;
		font-weight: 340;
		letter-spacing: -0.028em;
	}
	.who p {
		margin-top: 12px;
		font-size: 18px;
	}
	.who .at {
		margin-top: 2px;
		color: var(--ink-2);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 28px;
		font-size: 16px;
	}
	.who .links {
		margin-top: 18px;
		font-size: 16px;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 40px clamp(32px, 5vw, 88px);
		margin-top: clamp(40px, 5vw, 72px);
	}
	h4 {
		font-family: var(--display);
		font-size: 21px;
		font-weight: 420;
		letter-spacing: -0.012em;
		margin-bottom: 14px;
	}
	.sub {
		margin: 22px 0 8px;
		font-size: 14px;
		color: var(--ink-3);
	}
	.sub:first-of-type {
		margin-top: 0;
	}
	dl div {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 16px;
		padding: 13px 0;
	}
	dt {
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.cols li {
		padding: 11px 0;
	}
	.names li {
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr) minmax(0, 1.3fr);
		gap: 6px 32px;
		align-items: baseline;
		padding: 22px 0;
	}
	.names h3 {
		font-family: var(--display);
		font-size: clamp(24px, 2.3vw, 32px);
		line-height: 1.1;
		font-weight: 360;
		letter-spacing: -0.02em;
	}
	.names p {
		color: var(--ink-2);
	}
	.names .interest {
		color: var(--ink-3);
	}
	@media (max-width: 900px) {
		.part,
		.cols,
		.names li {
			grid-template-columns: 1fr;
		}
		.names li {
			gap: 4px;
		}
	}
</style>
