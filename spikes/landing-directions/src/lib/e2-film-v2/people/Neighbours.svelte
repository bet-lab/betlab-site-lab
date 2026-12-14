<script lang="ts">
	// The foot of a profile: the members before and after this one in the list, each a small picture
	// with the name and the position. At the ends of the list there is one way; with no other member,
	// none, and nothing is drawn.
	import { people, type Person } from '#lib/site/people.js';
	import { say } from '#lib/people-kit/copy.js';
	import { neighbours } from '#lib/people-kit/roster.js';
	import { tie } from '#lib/people-kit/words.js';
	import { getSite } from '../context.js';
	import { thinned } from '../motion.js';
	import { frame } from './frame/frame.js';
	import { photoOf } from './photos.js';

	let { person, here }: { person: Person; here: string } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const ways = $derived(neighbours(people, person.slug));
</script>

{#if ways.length}
	<!-- it thins under the head line as the profile above it does (it stands beside that block, not in it); the fade is
	     on a block as wide as the window, so the links' focus rings at the edges of the column keep their room -->
	<div class="foot" {@attach thinned}>
		<nav class="wrap others" aria-label={say.between[lang]}>
			{#each ways as w (w.side)}
				{@const wph = photoOf(w.who)}
				{@const [oHead, oEnd] = tie(w.who.role)}
				<a class="other {w.side}" href={site.to(`${here}${w.who.slug}/`)}>
					<span class="mini" data-frame="next" {@attach frame}>{#if wph}<img {...wph} sizes="(max-width: 900px) 43px, 55px" alt="" loading="lazy" decoding="async" />{/if}</span>
					<span class="text">
						<span class="label">{say[w.side][lang]}</span>
						<span class="oname" lang="en">{w.who.name}</span>
						<span class="orole" lang="en">{oHead}<span class="nw">{oEnd}</span></span>
					</span>
				</a>
			{/each}
		</nav>
	</div>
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
		border-top: 1px solid var(--line);
		/* reached going back up the page, it stops below the head line and its fade, with room for its ring */
		scroll-margin-top: calc(var(--head) + 40px);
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
		font-weight: 480;
		color: var(--ink-2);
	}
	/* the name, with the film's faint line under it that takes the accent */
	.oname {
		justify-self: start;
		font-size: clamp(19px, 1.5vw, 22px);
		line-height: 1.2;
		font-weight: 470;
		font-stretch: 90%;
		letter-spacing: -0.008em;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in oklch, currentColor 26%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	.orole {
		font-size: 14.5px;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	.other:focus-visible .oname {
		text-decoration-color: var(--accent);
	}
	@media (hover: hover) {
		.other:hover .oname {
			text-decoration-color: var(--accent);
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
		.oname {
			transition: none;
		}
	}
</style>
