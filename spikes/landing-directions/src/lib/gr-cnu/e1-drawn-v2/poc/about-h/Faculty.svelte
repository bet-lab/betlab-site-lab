<script lang="ts">
	// Under the walk, on the same dusk ground: the people who teach, as the landing's strip of scenes is set —
	// a small head over a hairline, then the two majors side by side, a name in its weight and the title small
	// beside it, one hairline between rows. A row opens in place on a click to the research fields and the
	// courses the person teaches, said as words. A row of the majors' names over the lists narrows the lists to
	// one. The page ends on the two pages a reader goes on to, as small underlined words.
	import { PRIVATE, type Member } from '../../about/facts.js';
	import { to } from '../../site.js';
	import { BELOW } from './copy.js';

	const faculty = PRIVATE?.faculty ?? [];
	const role = PRIVATE?.director.role ?? '';
	/** the majors in the order the plan lists its people */
	const majors = [...new Set(faculty.map((m) => m.major))];

	/** the major the lists are narrowed to, or '' for both */
	let only = $state('');
	/** the rows open, by name */
	let open = $state<Record<string, boolean>>({});

	const of = (major: string) => faculty.filter((m) => m.major === major);
	const key = (m: Member) => `${m.major}/${m.name}`;
	const shown = $derived(only ? [only] : majors);
</script>

<section class="faculty" aria-labelledby="faculty-title">
	{#if faculty.length}
		<h2 id="faculty-title" class="head">{BELOW.head}</h2>
		<p class="lead">{BELOW.lead}</p>

		<nav class="majors" aria-label="전공으로 거르기">
			<button type="button" aria-pressed={only === ''} onclick={() => (only = '')}>전체</button>
			{#each majors as m (m)}
				<button type="button" aria-pressed={only === m} onclick={() => (only = m)}>{m}</button>
			{/each}
		</nav>

		<div class="lists" class:one={shown.length === 1}>
			{#each shown as major (major)}
				<div class="major">
					<h3 class="small-head">{major}</h3>
					<ul>
						{#each of(major) as m (key(m))}
							{@const id = `f-${faculty.indexOf(m)}`}
							<li class:open={open[key(m)]}>
								<button
									type="button"
									class="row"
									aria-expanded={!!open[key(m)]}
									aria-controls={id}
									onclick={() => (open[key(m)] = !open[key(m)])}
								>
									<span class="name">{m.name}</span>
									<span class="title">{m.director && role ? `${m.title} · ${role}` : m.title}</span>
								</button>
								<div class="detail" {id} hidden={!open[key(m)]}>
									<p><span class="label">{BELOW.fieldsHead}</span>{m.fields.join(' · ')}</p>
									{#if m.teaches?.length}
										<p><span class="label">{BELOW.teachesHead}</span>{m.teaches.join(' · ')}</p>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	{:else}
		<h2 id="faculty-title" class="sr">{BELOW.head}</h2>
	{/if}

	<nav class="next" aria-label="다음 쪽">
		{#each BELOW.next as n (n.path)}
			<a class="under" href={to(n.path)}>{n.label}</a>
		{/each}
	</nav>
</section>

<style>
	.faculty {
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(64px, 8vw, 112px) var(--pad) clamp(64px, 8vw, 112px);
		color: var(--ink);
	}
	.head {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
	}
	.lead {
		max-width: 36em;
		margin-top: 16px;
		color: var(--ink-2);
		word-break: keep-all;
		text-wrap: pretty;
	}

	/* the majors' names as a row of words, the one chosen underlined in the lamp's orange */
	.majors {
		display: flex;
		flex-wrap: wrap;
		column-gap: clamp(20px, 2.6vw, 36px);
		margin-top: clamp(32px, 4vw, 52px);
	}
	.majors button {
		position: relative;
		min-height: 44px;
		padding: 0;
		background: none;
		border: 0;
		color: var(--ink-3);
		font: inherit;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		cursor: pointer;
	}
	.majors button:hover,
	.majors button[aria-pressed='true'] {
		color: var(--ink);
	}
	.majors button[aria-pressed='true']::after {
		content: '';
		position: absolute;
		inset: auto 0 6px;
		height: 2px;
		background: var(--glow);
	}

	.lists {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: clamp(28px, 4vw, 64px);
		row-gap: 48px;
		margin-top: clamp(20px, 2.4vw, 32px);
	}
	/* one major: its people in two columns across the same width */
	.lists.one {
		grid-template-columns: minmax(0, 1fr);
	}
	.lists.one ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: clamp(28px, 4vw, 64px);
		align-items: start;
	}
	/* the landing's small head over a hairline (다섯 장면 다시 보기) */
	.small-head {
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
		padding-bottom: 14px;
		border-bottom: 1px solid var(--rule);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		border-bottom: 1px solid var(--rule);
	}
	.row {
		display: flex;
		align-items: baseline;
		gap: 14px;
		width: 100%;
		min-height: 56px;
		padding: 16px 0;
		box-sizing: border-box;
		background: none;
		border: 0;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.name {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		white-space: nowrap;
		transition: color 160ms ease;
	}
	.title {
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	.row:hover .name,
	li.open .name {
		color: var(--glow);
	}
	.row:focus-visible {
		outline: 2px solid var(--glow);
		outline-offset: 2px;
	}
	.detail {
		padding: 0 0 18px;
	}
	.detail p {
		max-width: 34em;
		font-size: var(--fs-small);
		line-height: 1.6;
		color: var(--ink-2);
		word-break: keep-all;
		text-wrap: pretty;
	}
	.detail p + p {
		margin-top: 6px;
	}
	.label {
		display: inline-block;
		min-width: 5.2em;
		margin-right: 10px;
		color: var(--ink-3);
		font-weight: var(--fw-ui);
	}

	/* the two pages a reader goes on to: small underlined words after a hairline */
	.next {
		display: flex;
		flex-wrap: wrap;
		gap: 12px clamp(24px, 3vw, 40px);
		margin-top: clamp(56px, 7vw, 96px);
		padding-top: 22px;
		border-top: 1px solid var(--rule);
	}
	.next a {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--ink);
	}
	.next a:hover {
		color: var(--glow);
	}

	@media (max-width: 860px) {
		.lists,
		.lists.one ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 720px) {
		.label {
			display: block;
			margin-bottom: 2px;
		}
	}
</style>
