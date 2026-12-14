<script lang="ts">
	// The foot of a profile: the members before and after this one in the list, each a small picture
	// with the name and the position. At the ends of the list there is one way; with no other member,
	// none, and nothing is drawn.
	import { people, type Person } from '#lib/site/people.js';
	import { say } from '#lib/people-kit/copy.js';
	import { neighbours } from '#lib/people-kit/roster.js';
	import { tie } from '#lib/people-kit/words.js';
	import { getSite } from '../context.js';
	import { frame } from './frame/frame.js';
	import { photoOf } from './photos.js';

	let { person, here }: { person: Person; here: string } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const ways = $derived(neighbours(people, person.slug));
</script>

{#if ways.length}
	<nav class="pad others" aria-label={say.between[lang]}>
		{#each ways as w (w.side)}
			{@const wph = photoOf(w.who)}
			{@const [oHead, oEnd] = tie(w.who.role)}
			<a class="other {w.side}" href={site.to(`${here}${w.who.slug}/`)}>
				<span class="mini" data-frame="next" {@attach frame}>{#if wph}<img {...wph} sizes="(max-width: 900px) 43px, 55px" alt="" loading="lazy" decoding="async" />{/if}</span>
				<span class="text">
					<span class="label hg">{say[w.side][lang]}</span>
					<span class="oname hg" lang="en">{w.who.name}</span>
					<span class="orole hg" lang="en">{oHead}<span class="nw">{oEnd}</span></span>
				</span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	/* the words fade as they cross the head line (`exit-crossing`, as on the rest of the profile): in a very low window
	   the site's `exit` range would begin only when a block's foot came into it */
	@supports (animation-timeline: view()) {
		.others :global(.hg) {
			animation-range: exit-crossing 0% exit-crossing calc(100% + 44px);
		}
	}
	.others {
		/* the site's third ink (#6a707a) reads 4.48 : 1 on the paper, under the 4.5 small text needs; on this page it is
		   taken one step darker, the same grey (4.97 : 1) */
		--ink-3: #636973;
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
		border-top: 1px solid var(--line-2);
		/* reached going back up the page, it stops below the head line and the 44px over which its words fade */
		scroll-margin-top: calc(var(--head) + 52px);
	}
	.other.after {
		grid-column: 2;
	}
	/* the small picture's frame (#lib/people-kit/frame/frame.css draws it) */
	.mini {
		display: block;
		width: 72px;
		aspect-ratio: 4 / 5;
	}
	.text {
		display: grid;
		gap: 4px;
	}
	.label {
		font-size: 14px;
		line-height: 1.3;
		font-weight: 500;
		color: var(--ink-3);
	}
	.oname {
		justify-self: start;
		font-size: clamp(19px, 1.5vw, 22px);
		line-height: 1.2;
		font-weight: 400;
		letter-spacing: -0.012em;
	}
	.orole {
		font-size: 14.5px;
		color: var(--ink-3);
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	/* as the site's names of a link: a line under the name while it is pointed at or reached */
	.other:focus-visible .oname {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	@media (hover: hover) {
		.other:hover .oname {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.2em;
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
</style>
