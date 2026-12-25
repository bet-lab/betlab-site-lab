<script lang="ts">
	// How to reach the lab: the address to write to, the number to call, the place to visit. The page of
	// each way to write and the page where one is chosen both hold it.
	import { getSite } from './context.js';
	import { t } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<dl>
	<div id="e3-mail">
		<dt>{t.email[lang]}</dt>
		<dd><Mail class="hover-u" /></dd>
	</div>
	<div>
		<dt>{t.phone[lang]}</dt>
		<dd><a class="hover-u" href="tel:{contact.phone}">{contact.phone}</a></dd>
	</div>
	<div>
		<dt>{t.visit[lang]}</dt>
		<!-- lines break only between the parts of a name or an address, never inside one -->
		<dd>
			{#if lang === 'en'}
				{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}
			{:else}
				{t.footLine[lang]}
			{/if}<br />
			<span lang="en">{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}</span>
		</dd>
	</div>
</dl>

<style>
	dl {
		border-top: 1px solid var(--line);
	}
	/* the name and the value side by side; where the value's widest part (a name or an address part, which never
	   breaks inside) does not fit beside the name, the value goes under it (901–1136px, the column is narrow there) */
	dl > div {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 12px;
		padding: 12px 0 13px;
		border-bottom: 1px solid var(--line);
		font-size: 14.5px;
		line-height: 1.5;
	}
	/* where the button leads before the page runs (Mail's `before`): the row stands below the head line and the 44px its text fades over */
	#e3-mail {
		scroll-margin-top: calc(var(--head) + 52px);
	}
	dt {
		flex: 0 0 6.2em;
		color: var(--ink-3);
	}
	dd {
		flex: 1 1 0;
		min-width: min-content;
		margin: 0;
		overflow-wrap: anywhere;
	}

	/* without boxes (?box=): one fine line over the three, room between them, the name over its value */
	:global(:root[data-e3-box]) dl {
		display: grid;
		gap: 16px;
		padding-top: calc(var(--over, 1) * 22px);
		border-top: calc(var(--over, 1) * 1px) solid var(--line-2);
	}
	:global(:root[data-e3-box]) dl > div {
		display: block;
		padding: 0;
		border: 0;
		font-size: 15px;
	}
	:global(:root[data-e3-box]) dt {
		font-size: 14px;
	}
	/* a window with the room for it sets the place beside the address and the number */
	@media (min-width: 600px) and (max-width: 900px) {
		:global(:root[data-e3-box]) dl {
			grid-template: auto 1fr / repeat(2, minmax(0, 1fr));
		}
		:global(:root[data-e3-box]) dl > :last-child {
			grid-area: 1 / 2 / span 2;
		}
	}
</style>
