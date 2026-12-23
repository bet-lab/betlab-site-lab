<script lang="ts">
	// What a note's field says when another text was saved for the same thing while this one was being written (in another
	// window, or by the assistant): that text, and which of the two is to stay. Nothing is saved until one is pressed.
	import { Button } from '#lib/components/ui/button/index.js';
	import { bothOf, clashOf, settleDraft } from '../board/drafts.svelte.js';

	type Props = {
		draftKey: string;
		/** In a dialog of its own (which says what has happened), with no field beside it: the text being written is shown too. */
		alone?: boolean;
		maxlength?: number;
		/** One was pressed, and the buttons are leaving with the question. */
		onsettled?: () => void;
	};
	let { draftKey, alone = false, maxlength = 4000, onsettled }: Props = $props();

	const clash = $derived(clashOf(draftKey));
	function keep(how: 'both' | 'mine' | 'theirs') {
		settleDraft(draftKey, how);
		onsettled?.();
	}
</script>

{#snippet text(label: string, said: string)}
	<div class="grid gap-0.5">
		<p class="text-muted-foreground">{label}</p>
		<p class="max-h-40 overflow-y-auto text-[13px] leading-5 whitespace-pre-wrap [overflow-wrap:anywhere]">{said || '(지운 메모)'}</p>
	</div>
{/snippet}

{#if clash}
	<!-- (it comes under the field, which a phone may show at the foot of its screen: whoever is writing there is to see it) -->
	<div
		class={['grid gap-2 text-xs', !alone && 'rounded-md bg-muted px-2.5 py-2']}
		role={alone ? undefined : 'alert'}
		data-note-clash
		{@attach (box) => {
			if (box.parentElement?.contains(document.activeElement)) box.scrollIntoView({ block: 'nearest' });
		}}
	>
		{#if alone}{@render text('쓰던 글', clash.mine)}
		{:else}<p class="leading-relaxed text-pretty break-keep">그사이 다른 창에서 저장한 글이 있습니다. 쓰던 글은 아직 저장하지 않았습니다.</p>{/if}
		{@render text('저장된 글', clash.theirs)}
		<div class="flex flex-wrap gap-1.5">
			{#if bothOf(clash).length <= maxlength}<Button variant="outline" size="sm" class="h-7 px-2.5 text-xs" onclick={() => keep('both')} data-keep="both">둘 다 남기기</Button>{/if}
			<Button variant="outline" size="sm" class="h-7 px-2.5 text-xs" onclick={() => keep('mine')} data-keep="mine">쓰던 글만</Button>
			<Button variant="outline" size="sm" class="h-7 px-2.5 text-xs" onclick={() => keep('theirs')} data-keep="theirs">저장된 글만</Button>
		</div>
	</div>
{/if}
