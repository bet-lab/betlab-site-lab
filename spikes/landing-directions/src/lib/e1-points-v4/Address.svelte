<script lang="ts">
	// How to reach the lab: its mail, its telephone, where it is. It stands beside the two ways to write (or after
	// them, in a narrow window) and on the page where one of them is chosen.
	import { t } from '#lib/site/copy.js';
	import { contact } from '#lib/site/facts.js';
	import Mail from '#lib/site/Mail.svelte';
	import { getSite } from './context.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<dl class="reach">
	<div id="e1v4-mail">
		<dt>{t.email[lang]}</dt>
		<dd><Mail class="link" /></dd>
	</div>
	<div>
		<dt>{t.phone[lang]}</dt>
		<dd><a class="link" href="tel:{contact.phone}">{contact.phone}</a></dd>
	</div>
	<div>
		<dt>{t.visit[lang]}</dt>
		<!-- lines break only between the parts of a name or an address, never inside one -->
		<dd lang="en">
			{#each contact.placeParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}<br />
			{#each contact.addressParts as part, i (part)}{i ? ' ' : ''}<span class="unit">{part}</span>{/each}
		</dd>
	</div>
</dl>

<style>
	.reach div {
		padding: 13px 0;
		border-top: 1px dotted var(--rule);
	}
	#e1v4-mail {
		scroll-margin-top: calc(var(--head) + 16px);
	}
	.reach dt {
		font-size: 13.5px;
		color: var(--ink-3);
	}
	.reach dd {
		margin-top: 3px;
		font-size: 15.5px;
		line-height: 1.5;
	}
	.unit {
		white-space: nowrap;
	}
	@media (max-width: 900px) {
		/* the list it follows there closes with a rule: a second one under the gap would frame an empty row */
		.reach div:first-child {
			padding-top: 0;
			border-top: 0;
		}
		/* high enough for a finger, the row as it was; the keyboard's ring goes round the words, clear of the name
		   over them */
		.reach :global(.link) {
			--reach: 0px;
			display: inline-block;
			margin: -11px;
			padding: 11px;
			outline-offset: -8px;
		}
	}
</style>
