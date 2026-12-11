<script lang="ts">
	// The foot of a profile: the members before and after this one in the list, each a small picture
	// with the name and the position. At the ends of the list there is one way; with no other member,
	// none, and nothing is drawn.
	import { people, type Person } from '#lib/site/people.js';
	import { getSite } from '../context.js';
	import { say } from './copy.js';
	import { photoOf } from './photos.js';
	import { neighbours } from './roster.js';
	import { tie } from './words.js';

	let { person, here }: { person: Person; here: string } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const ways = $derived(neighbours(people, person.slug));
</script>

{#if ways.length}
	<nav class="wrap others" aria-label={say.between[lang]}>
		{#each ways as w (w.side)}
			{@const wph = photoOf(w.who)}
			{@const [oHead, oEnd] = tie(w.who.role)}
			<a class="other {w.side}" href={site.to(`${here}${w.who.slug}/`)}>
				<span class="mini">{#if wph}<img {...wph} sizes="(max-width: 900px) 56px, 72px" alt="" loading="lazy" decoding="async" />{/if}</span>
				<span class="text">
					<span class="label">{say[w.side][lang]}</span>
					<span class="oname" lang="en">{w.who.name}</span>
					<span class="orole" lang="en">{oHead}<span class="nw">{oEnd}</span></span>
				</span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	.others {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 24px clamp(24px, 4vw, 64px);
		padding-bottom: clamp(48px, 6vw, 88px);
		overflow-wrap: break-word;
	}
	.other {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr);
		align-items: end;
		gap: 20px;
		padding-top: 24px;
		border-top: 1px dotted var(--rule);
	}
	.other.after {
		grid-column: 2;
	}
	.mini {
		display: block;
		width: 72px;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background:
			linear-gradient(180deg, rgb(235 230 220 / 0.05), rgb(235 230 220 / 0) 72%),
			#0e1722;
		box-shadow: inset 0 0 0 1px rgb(235 230 220 / 0.08);
		transition: background-color 0.3s var(--ease);
	}
	.mini img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 32%;
	}
	.text {
		display: grid;
		gap: 4px;
	}
	.oname {
		font-family: var(--display);
		font-size: clamp(19px, 1.5vw, 22px);
		line-height: 1.2;
		letter-spacing: -0.012em;
		transition: color 0.2s;
	}
	.orole {
		font-size: 14.5px;
		color: var(--ink-3);
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	@media (hover: hover) {
		.other:hover .oname {
			color: var(--amber);
		}
		.other:hover .mini {
			background-color: #131e2b;
		}
	}
	@media (max-width: 900px) {
		.others {
			grid-template-columns: 1fr;
		}
		.other.after {
			grid-column: 1;
		}
		.other {
			grid-template-columns: 56px minmax(0, 1fr);
			gap: 16px;
		}
		.mini {
			width: 56px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.mini,
		.oname {
			transition: none;
		}
	}
</style>
